// Écran d'attente avant l'ouverture (settings.openAt) : site + appli, accès Espace pro, ouverture depuis Réglages
const {chromium}=require('playwright'); const fs=require('fs'), path=require('path'), {execSync}=require('child_process');
const {attach,pool}=require('./mini-supabase');
const ROOT=path.resolve(__dirname,'../..'), SITE='https://fruwa.test', SB='https://mecbtfctxyqmcxxaggug.supabase.co', OUT=process.env.OUT;
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
let fails=0; const ok=(c,l)=>{ console.log((c?'OK  ':'ÉCHEC ')+l); if(!c) fails++ };
const q=(sql,v)=>pool.query(sql,v).then(r=>r.rows);
const future=new Date(Date.now()+3*864e5+5*36e5).toISOString();
(async()=>{
  execSync(path.join(ROOT,'tests/run-sql.sh'),{stdio:'ignore'});
  await q(`insert into auth.users values ('00000000-0000-0000-0000-0000000000e1','admin@test.fr')`);
  await q(`insert into public.staff values ('00000000-0000-0000-0000-0000000000e1','admin')`);
  await q(`insert into public.shop(id,data) values (1,$1)`,[JSON.stringify({products:[{id:'pomme',name:'Pommes',cat:'fruits',pk:280,pw:180,unit:'kg',visible:true,order:0}],cats:[{id:'fruits',name:'Fruits',order:0,active:true}],
    settings:{open:true,openAt:future,feeMode:'flat',flatFee:399,capacity:10,cutoff:21,zones:[{name:'Toulon',cps:['83000']}]}})]);
  const b=await chromium.launch();
  const page=async(vp)=>{ const p=await (await b.newContext({viewport:vp||{width:390,height:844},deviceScaleFactor:OUT?2:1,serviceWorkers:'block',timezoneId:'Europe/Paris'})).newPage();
    p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message));
    await p.route(SITE+'/**',r=>{ let f=new URL(r.request().url()).pathname; if(f==='/') f='/index.html'; f=path.join(ROOT,f); r.fulfill({status:fs.existsSync(f)?200:404,contentType:types[path.extname(f)]||'text/plain',body:fs.existsSync(f)?fs.readFileSync(f):''}) });
    await p.route(/fonts/,r=>r.fulfill({status:200,contentType:'text/css',body:''})); await attach(p,{url:SB,prelaunch:true}); return p };
  // visiteur du site
  const p=await page(); await p.goto(SITE+'/#produits'); await p.waitForTimeout(1200);
  const txt=(await p.textContent('body')).replace(/\s+/g,' ');
  ok(await p.evaluate(()=>document.body.classList.contains('prelaunch')),'site : écran d\'attente affiché avant la date');
  ok(/Ouverture/.test(txt)&&/La prise de commande ouvre le/.test(txt),'site : texte « La prise de commande ouvre le … »');
  ok(!(await p.isVisible('#siteMain'))&&!(await p.isVisible('#siteHeader')),'site : boutique et menu cachés');
  const cd=await p.textContent('#gateCd'); ok(/03\s*JOURS/.test(cd.replace(/\s+/g,' ')),'compte à rebours : 3 jours ('+cd.replace(/\s+/g,' ').trim()+')');
  ok(!/€/.test(txt),'aucun prix sur l\'écran d\'attente');
  if(OUT){ await p.waitForTimeout(3000); await p.screenshot({path:path.join(OUT,'ouverture-site.png'),fullPage:true}) }
  await p.goto(SITE+'/#panier'); await p.waitForTimeout(400); ok(await p.evaluate(()=>document.body.classList.contains('prelaunch')),'site : panier aussi bloqué');
  await p.goto(SITE+'/#cgv'); await p.waitForTimeout(400); ok(!(await p.evaluate(()=>document.body.classList.contains('prelaunch'))),'site : pages légales toujours lisibles');
  // appli
  const a=await page(); await a.goto(SITE+'/#app'); await a.waitForTimeout(1200);
  ok(await a.evaluate(()=>document.body.classList.contains('prelaunch')),'appli : écran d\'attente affiché');
  if(OUT) await a.waitForTimeout(3000), await a.screenshot({path:path.join(OUT,'ouverture-appli.png'),fullPage:true});
  await a.click('[data-act=gatePro]'); await a.waitForTimeout(400);
  ok(await a.isVisible('#apView [data-form=staffLogin]'),'appli : « Espace pro » ouvre la connexion de l\'équipe');
  await a.fill('#apView [data-form=staffLogin] [name=email]','admin@test.fr'); await a.fill('#apView [data-form=staffLogin] [name=pw]','test1234'); await a.click('#apView [data-form=staffLogin] [type=submit]'); await a.waitForTimeout(900);
  await a.evaluate(()=>{ AP().tab='shop'; render(true) }); await a.waitForTimeout(300);
  ok(!(await a.evaluate(()=>document.body.classList.contains('prelaunch'))),'administrateur connecté : voit l\'appli normale');
  await a.evaluate(()=>{ AP().tab='admin'; render(true) }); await a.waitForTimeout(400);
  await a.click('#apView [data-act=adminTab][data-id=reglages]').catch(()=>{}); await a.waitForTimeout(400);
  const rg=(await a.textContent('#apView')).replace(/\s+/g,' ');
  ok(/Ouverture du site/.test(rg)&&/Écran d'attente affiché/.test(rg),'Réglages : panneau « Ouverture du site » (attente affichée)');
  if(OUT) await a.locator('#apView .panel',{hasText:'Ouverture du site'}).screenshot({path:path.join(OUT,'ouverture-reglages.png')});
  await a.click('#apView [data-act=openNow]'); await a.waitForTimeout(900);
  const saved=(await q('select data->\'settings\'->>\'openAt\' v from public.shop where id=1'))[0].v;
  ok(saved&&Date.parse(saved)<=Date.now(),'« Ouvrir maintenant » : date enregistrée dans la base ('+saved+')');
  await p.goto(SITE+'/#produits'); await p.reload(); await p.waitForTimeout(1200);
  ok(!(await p.evaluate(()=>document.body.classList.contains('prelaunch')))&&await p.isVisible('#siteMain'),'après ouverture : le visiteur voit la boutique');
  // remettre une date à venir depuis Réglages
  await a.fill('#oa-dt',(()=>{ const d=new Date(Date.now()+2*864e5), z=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}T09:30` })());
  await a.click('#apView [data-act=openAtSave]'); await a.waitForTimeout(900);
  const s2=(await q('select data->\'settings\'->>\'openAt\' v from public.shop where id=1'))[0].v;
  ok(s2&&Date.parse(s2)>Date.now(),'« Enregistrer la date » : nouvelle date à venir enregistrée ('+s2+')');
  await p.reload(); await p.waitForTimeout(1200); ok(await p.evaluate(()=>document.body.classList.contains('prelaunch')),'date à venir : l\'écran d\'attente revient pour le visiteur');
  ok(!p.errs.length&&!a.errs.length,'aucune erreur JavaScript'+(p.errs.concat(a.errs).length?' : '+p.errs.concat(a.errs).join(' / '):''));
  await b.close(); await pool.end();
  console.log(fails?`${fails} échec(s)`:'Écran d\'attente : tous les tests sont passés'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1) });
