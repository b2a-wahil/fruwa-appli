// Remettre les chiffres du CA à zéro (commandes gardées) et effacer les commandes de test (Réglages)
const {chromium}=require('playwright'); const fs=require('fs'), path=require('path'), {execSync}=require('child_process');
const {attach,pool}=require('./mini-supabase');
const ROOT=path.resolve(__dirname,'../..'), SITE='https://fruwa.test', SB='https://mecbtfctxyqmcxxaggug.supabase.co', OUT=process.env.OUT;
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
let fails=0; const ok=(c,l)=>{ console.log((c?'OK  ':'ÉCHEC ')+l); if(!c) fails++ };
const q=(sql,v)=>pool.query(sql,v).then(r=>r.rows);
const cookie=async p=>{ const c=p.locator("text=J'ai compris").first(); if(await c.isVisible().catch(()=>false)) await c.click() };
(async()=>{
  execSync(path.join(ROOT,'tests/run-sql.sh'),{stdio:'ignore'});
  await q(`insert into auth.users values ('00000000-0000-0000-0000-0000000000e1','admin@test.fr')`);
  await q(`insert into public.staff values ('00000000-0000-0000-0000-0000000000e1','admin')`);
  await q(`insert into public.shop(id,data) values (1,$1)`,[JSON.stringify({products:[{id:'pomme',name:'Pommes',cat:'fruits',pk:280,pw:180,unit:'kg',visible:true,order:0}],cats:[{id:'fruits',name:'Fruits',order:0,active:true}],
    settings:{open:true,feeMode:'km',flatFee:null,capacity:10,cutoff:21,slots:[{from:'18:00',to:'20:00',days:[],cap:null},{from:'20:00',to:'21:00',days:[],cap:null}],
      zones:[{name:'Toulon',cps:['83000']},{name:'La Crau',cps:['83260']},{name:'Hyères',cps:['83400']}]}})]);
  const U='00000000-0000-0000-0000-0000000000c1';
  await q(`insert into auth.users values ($1,'client@test.fr')`,[U]);
  for(let k=0;k<3;k++) await q(`insert into public.orders(user_id,status,data) values ($1,'Livrée',$2)`,[U,JSON.stringify({created:new Date().toISOString(),sub:1000,fee:399,payment:'Confirmé',paidAt:new Date().toISOString(),date:'2027-01-01',city:'Hyères',items:[{id:'pomme',name:'Pommes',unit:'kg',q:1000,c:1000}]})]);
  // un non-administrateur ne peut pas tout effacer
  let refused=false; try{ await q(`select public.admin_reset_orders('EFFACER')`) }catch(e){ refused=/administrateur/.test(e.message) }
  ok(refused&&(await q('select count(*)::int n from public.orders'))[0].n===3,'sans être administrateur : effacement refusé par la base');
  const b=await chromium.launch();
  const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:OUT?2:1,serviceWorkers:'block',timezoneId:'Europe/Paris'})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.route(SITE+'/**',r=>{ let f=new URL(r.request().url()).pathname; if(f==='/') f='/index.html'; f=path.join(ROOT,f); r.fulfill({status:fs.existsSync(f)?200:404,contentType:types[path.extname(f)]||'text/plain',body:fs.existsSync(f)?fs.readFileSync(f):''}) });
  await p.route(/fonts/,r=>r.fulfill({status:200,contentType:'text/css',body:''})); await attach(p,{url:SB});
  await p.goto(SITE+'/#app'); await p.waitForTimeout(800); await cookie(p);
  await p.click('#apView >> text=Découvrir la boutique sans compte'); await p.waitForTimeout(300);
  await p.evaluate(()=>{ AP().tab='pro'; render(true) }); await p.waitForTimeout(300);
  await p.fill('#apView [data-form=staffLogin] [name=email]','admin@test.fr'); await p.fill('#apView [data-form=staffLogin] [name=pw]','test1234'); await p.click('#apView [data-form=staffLogin] [type=submit]'); await p.waitForTimeout(900);
  await p.click('#apView >> text=Gestion complète (administration)'); await p.waitForTimeout(500);
  
  const n0=await p.evaluate(()=>S.orders.length); ok(n0===3,'les 3 commandes de test sont chargées');
  await p.click('#apView [data-act=adminTab][data-id=bord]'); await p.waitForTimeout(300);
  const kpi=async()=>p.evaluate(()=>[...document.querySelectorAll('#apView .bord-per .panel')].map(x=>x.innerText.replace(/\s+/g,' ')).join(' | '));
  const vis=async()=>(await q('select coalesce(sum(web+app),0)::int n from public.visits'))[0].n;
  ok(await vis()===1,'visite comptée (1 appareil = 1 visite)');
  { const p2=await (await b.newContext({serviceWorkers:'block'})).newPage(); await p2.route(SITE+'/**',r=>{ let f=new URL(r.request().url()).pathname; if(f==='/') f='/index.html'; f=path.join(ROOT,f); r.fulfill({status:fs.existsSync(f)?200:404,contentType:types[path.extname(f)]||'text/plain',body:fs.existsSync(f)?fs.readFileSync(f):''}) });
    await p2.route(/fonts/,r=>r.fulfill({status:200,contentType:'text/css',body:''})); await attach(p2,{url:SB});
    await p2.goto(SITE+'/#app'); await p2.waitForTimeout(1200); ok(await vis()===2,'un 2e appareil : 2 visites');
    await p2.reload(); await p2.waitForTimeout(1200); await p2.close() }
  ok(await vis()===2,'rechargée le même jour : pas comptée 2 fois');
  await q(`insert into public.visits(day,web,app) values (current_date-2,5,2)`);
  await p.evaluate(()=>{ S.visits=null; render(true) }); await p.waitForTimeout(800);
  const vt=(await p.textContent('#apView').catch(()=>'')).replace(/\s+/g,' ');
  ok(/Visiteurs Aujourd'hui ?2 ?7 derniers jours ?9 ?30 derniers jours ?9/.test(vt),'tableau de bord : visiteurs affichés ('+(vt.match(/Visiteurs.{0,80}/)||[''])[0]+')');
  let vref=false; try{ await q(`select * from public.admin_visits(30)`) }catch(e){ vref=/administrateur/.test(e.message) }
  ok(vref,'liste des visites : refusée sans être administrateur');
  const before=await kpi(); ok(/Commandes 3/.test(before),'tableau de bord : 3 commandes comptées ('+before.slice(0,90)+')');
  await p.click('#apView [data-act=caReset]'); await p.waitForTimeout(200);
  ok(/Confirmer/.test(await p.textContent('#apView [data-act=caReset]')),'remise à zéro du CA : demande confirmation');
  await p.click('#apView [data-act=caReset]'); await p.waitForTimeout(700);
  const after=await kpi(); ok(/Commandes 0/.test(after)&&/0,00/.test(after),'après : chiffres à 0 ('+after.slice(0,90)+')');
  ok((await q('select count(*)::int n from public.orders'))[0].n===3&&await p.evaluate(()=>S.orders.length)===3,'les commandes sont gardées');
  ok(!!(await q('select data from public.shop where id=1'))[0].data.settings.caFrom,'la date de remise à zéro est enregistrée en ligne');
  await p.click('#apView [data-act=caAll]'); await p.waitForTimeout(700);
  ok(/Commandes 3/.test(await kpi()),'« Revoir depuis le début » : les chiffres reviennent');
  // effacer les commandes de test
  await p.click('#apView [data-act=adminTab][data-id=reglages]'); await p.waitForTimeout(300);
  await p.click('#apView [data-act=resetOrders]'); await p.waitForTimeout(500);
  ok((await q('select count(*)::int n from public.orders'))[0].n===3,'sans taper EFFACER : rien n\'est effacé');
  await p.fill('#rz-ok','effacer'); await p.click('#apView [data-act=resetOrders]'); await p.waitForTimeout(1200);
  ok((await q('select count(*)::int n from public.orders'))[0].n===0&&await p.evaluate(()=>S.orders.length)===0,'avec EFFACER : toutes les commandes sont effacées');
  await q(`insert into public.orders(user_id,status,data) values ($1,'En attente','{}')`,[U]);
  ok((await q('select max(id)::int m from public.orders'))[0].m===1,'la numérotation repart de F-1001');
  ok((await q('select count(*)::int n from auth.users'))[0].n===2,'les comptes clients sont gardés');
  // annonce sur l'accueil
  await p.fill('#an-txt','Lancement lundi 11 janvier : premières livraisons !'); await p.click('#apView [data-act=announceSave]'); await p.waitForTimeout(700);
  ok((await q('select data from public.shop where id=1'))[0].data.settings.announce==='Lancement lundi 11 janvier : premières livraisons !','annonce enregistrée en ligne');
  await p.evaluate(()=>{ S.staffSession=null; AP().tab='home'; render(true) }); await p.waitForTimeout(300);
  ok(/Lancement lundi 11 janvier/.test(await p.textContent('#apView .ap-announce').catch(()=>'')),'annonce affichée en haut de l\'accueil');
  ok(!errs.length,'aucune erreur JavaScript '+errs.join(' | '));
  await b.close(); await pool.end(); console.log(fails?`== ${fails} ÉCHEC(S) ==`:'== Remise à zéro : tests passés =='); process.exit(fails?1:0);
})();
