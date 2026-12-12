// Administration dans l'application (sans passer sur le site) + suppression d'un créneau et d'une commune de livraison
// (créneaux et communes ci-dessous = données de test)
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
  const b=await chromium.launch();
  const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:OUT?2:1,serviceWorkers:'block',timezoneId:'Europe/Paris'})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.route(SITE+'/**',r=>{ let f=new URL(r.request().url()).pathname; if(f==='/') f='/index.html'; f=path.join(ROOT,f); r.fulfill({status:fs.existsSync(f)?200:404,contentType:types[path.extname(f)]||'text/plain',body:fs.existsSync(f)?fs.readFileSync(f):''}) });
  await p.route(/fonts/,r=>r.fulfill({status:200,contentType:'text/css',body:''})); await attach(p,{url:SB});
  await p.goto(SITE+'/#app'); await p.waitForTimeout(800); await cookie(p);
  // visite sans compte, compte obligatoire pour commander, plus de bandeau « Version d'essai »
  ok(!/Version d.essai|prix d.exemple/i.test(await p.textContent('#appStage')),'plus de bandeau « Version d\'essai · prix d\'exemple » dans l\'app');
  ok(await p.isVisible('#apView >> text=Découvrir la boutique sans compte'),'écran d\'accueil : bouton « Découvrir la boutique sans compte »');
  await p.click('#apView >> text=Découvrir la boutique sans compte'); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>AP().tab==='shop')&&await p.isVisible('.ap-tabbar')&&await p.isVisible('#apView >> text=Pommes'),'sans compte : la boutique et la barre d\'onglets s\'affichent');
  await p.evaluate(()=>{ S.cart={p:{pomme:500},b:{}}; AP().tab='checkout'; render(true) }); await p.waitForTimeout(300);
  ok(await p.isVisible('#apView >> text=Connectez-vous pour commander')&&!(await p.isVisible('#ap-checkout')),'sans compte : pour commander, il faut se connecter (panier gardé)');
  await p.evaluate(()=>{ S.cart={p:{},b:{}}; save() });
  await p.evaluate(()=>{ AP().tab='pro'; render(true) }); await p.waitForTimeout(300);
  await p.fill('#apView [data-form=staffLogin] [name=email]','admin@test.fr'); await p.fill('#apView [data-form=staffLogin] [name=pw]','test1234'); await p.click('#apView [data-form=staffLogin] [type=submit]'); await p.waitForTimeout(1200);
  await p.click('#apView >> text=Gestion complète (administration)'); await p.waitForTimeout(500);
  ok(await p.evaluate(()=>location.hash)==='#app','« Gestion complète » : on reste dans l\'application (#app)');
  ok(await p.isVisible('#apView >> text=Tableau de bord')&&await p.isVisible('.ap-tabbar'),'le tableau de bord s\'affiche dans l\'application, barre d\'onglets visible');
  ok(await p.evaluate(()=>document.querySelector('#siteMain').hidden),'le site n\'est pas affiché');
  await p.click('#apView [data-act=adminTab][data-id=reglages]'); await p.waitForTimeout(400);
  ok(await p.isVisible('#apView >> text=Créneaux de livraison'),'onglet Réglages ouvert dans l\'application');
  const ow=await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1); ok(ow,'pas de défilement horizontal de la page');
  // supprimer un créneau
  const sb='#apView [data-act=slotDel][data-id="18:00-20:00"]';
  ok(await p.locator(sb).isVisible()&&await p.locator(sb).evaluate(e=>{const r=e.getBoundingClientRect();return r.right<=window.innerWidth&&r.left>=0}),'bouton « Supprimer » du créneau visible à l\'écran sans défiler');
  await p.click(sb); await p.waitForTimeout(300);
  ok(/Confirmer/.test(await p.textContent(sb)),'1er appui : demande de confirmation (rien supprimé)');
  ok((await q(`select jsonb_array_length(data->'settings'->'slots') n from public.shop`))[0].n===2,'serveur : toujours 2 créneaux');
  if(OUT) await p.screenshot({path:OUT+'/admin-app-1-confirmer.png'});
  await p.click(sb); await p.waitForTimeout(900);
  let sl=(await q(`select data->'settings'->'slots' s from public.shop`))[0].s;
  ok(sl.length===1&&sl[0].from==='20:00','2e appui : créneau 18 h – 20 h supprimé en ligne');
  ok(!(await p.isVisible('#apView >> text=18 h – 20 h')),'il disparaît de la liste');
  // supprimer une commune
  const zb='#apView [data-act=zoneDel][data-id="La Crau"]';
  ok(await p.locator(zb).evaluate(e=>{const r=e.getBoundingClientRect();return r.right<=window.innerWidth&&r.left>=0}),'bouton « Supprimer » de la commune visible à l\'écran');
  await p.click(zb); await p.waitForTimeout(300); await p.click(zb); await p.waitForTimeout(900);
  const zs=(await q(`select data->'settings'->'zones' z from public.shop`))[0].z.map(z=>z.name);
  ok(JSON.stringify(zs)===JSON.stringify(['Toulon','Hyères']),'commune La Crau supprimée en ligne, les autres gardées : '+zs.join(', '));
  ok(await p.evaluate(()=>!zonesFor('83260').length),'le code postal 83260 n\'est plus livré');
  if(OUT) await p.screenshot({path:OUT+'/admin-app-2-reglages.png'});
  // tarif de livraison par commune (km et tarif fixe)
  await p.fill('#apView #zk-0','12,5'); await p.press('#apView #zk-0','Tab'); await p.waitForTimeout(900);
  await p.fill('#apView #zf-1','4,50'); await p.press('#apView #zf-1','Tab'); await p.waitForTimeout(900);
  const zz=(await q(`select data->'settings'->'zones' z from public.shop`))[0].z;
  ok(zz[0].km===12.5&&zz[1].fee===450,'km (12,5) et tarif fixe (4,50 €) enregistrés en ligne : '+JSON.stringify(zz.map(z=>[z.name,z.km,z.fee])));
  // tarif unique 3,99 € tapé avec une virgule (clavier français de l'iPhone)
  ok(await p.getAttribute('#apView #st-flat','inputmode')==='decimal'&&await p.getAttribute('#apView #st-flat','type')==='text','case « Tarif unique » : clavier décimal, virgule acceptée');
  ok(!(await p.isVisible('#apView #st-flat')),'mode « Au kilomètre » au départ : case « Tarif unique » cachée');
  await p.click('#apView label.choice:has([value=flat])'); await p.waitForTimeout(200);
  ok(await p.isVisible('#apView #st-flat')&&!(await p.isVisible('#apView #st-base')),'appui sur « Tarif unique » : la case du tarif unique apparaît, les cases au km disparaissent');
  ok(await p.isVisible('#apView #st-dc1'),'les limites par jour restent affichées');
  await p.fill('#apView #st-flat','3,99'); await p.click('#apView [data-form=settings] [type=submit]'); await p.waitForTimeout(1000);
  const st=(await q(`select data->'settings' s from public.shop`))[0].s;
  ok(st.feeMode==='flat'&&st.flatFee===399,'tarif unique 3,99 € enregistré en ligne ('+st.feeMode+', '+st.flatFee+')');
  ok(await p.evaluate(()=>deliveryFee('Toulon',0,false)===399),'une commune sans tarif propre paie 3,99 €');
  // produit au kilo acheté à la pièce : prix au kilo seulement, pas de prix « environ »
  const pt=await p.evaluate(()=>({t:priceTxt(prod('pomme')).replace(/[\u00a0\u202f]/g,' ')}));
  ok(pt.t==='2,80 € / kg','prix affiché : '+pt.t);
  await p.evaluate(()=>{ AP().tab='shop'; render(true) }); await p.waitForTimeout(200);
  const sh=(await p.evaluate(()=>{ const A=AP(); A.sheet='pomme'+PC; A.pick=2; render(true); return document.querySelector('.ap-sheet')?.innerText||'' })).replace(/[\u00a0\u202f]/g,' ');
  ok(/2,80 € \/ kg/.test(sh)&&!/≈/.test(sh),'fiche produit (à la pièce) : 2,80 € / kg, aucun prix « ≈ » : '+sh.replace(/\s+/g,' '));
  await p.evaluate(()=>{ AP().sheet=null; AP().tab='admin'; render(true) }); await p.waitForTimeout(200);
  // retour
  await p.click('#apView >> text=‹ Espace pro'); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>AP().tab==='pro'&&location.hash==='#app'),'« ‹ Espace pro » ramène à l\'Espace pro de l\'app');
  ok(!errs.length,'aucune erreur JavaScript '+errs.join(' | '));
  await b.close(); await pool.end();
  console.log(fails?`${fails} ÉCHEC(S)`:'== Administration dans l\'app : tests passés =='); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1) });
