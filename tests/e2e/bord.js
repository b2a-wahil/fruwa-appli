// Stock par jour, « J'arrive » du livreur, tableau de bord de l'administrateur
const {chromium}=require('playwright'); const fs=require('fs'), path=require('path'), {execSync}=require('child_process');
const {attach,pool,fnCalls}=require('./mini-supabase');
const ROOT=path.resolve(__dirname,'../..'), SITE='https://fruwa.test', SB='https://mecbtfctxyqmcxxaggug.supabase.co', OUT=process.env.OUT;
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
let fails=0; const ok=(c,l)=>{ console.log((c?'OK  ':'ÉCHEC ')+l); if(!c) fails++ };
const q=(sql,v)=>pool.query(sql,v).then(r=>r.rows);
const cookie=async p=>{ const c=p.locator("text=J'ai compris").first(); if(await c.isVisible().catch(()=>false)) await c.click() };
async function page(b,vp){ const p=await (await b.newContext({viewport:vp||{width:1280,height:1000},deviceScaleFactor:OUT?2:1,serviceWorkers:'block',timezoneId:'Europe/Paris'})).newPage(); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(SITE+'/**',r=>{ let f=new URL(r.request().url()).pathname; if(f==='/') f='/index.html'; f=path.join(ROOT,f); r.fulfill({status:fs.existsSync(f)?200:404,contentType:types[path.extname(f)]||'text/plain',body:fs.existsSync(f)?fs.readFileSync(f):''}) });
  await p.route(/fonts/,r=>r.fulfill({status:200,contentType:'text/css',body:''})); await attach(p,{url:SB}); return p }
const staff=async(p,email)=>{ await p.goto(SITE+'/#pro'); await p.waitForTimeout(800); await cookie(p);
  await p.fill('[data-form=staffLogin] [name=email]',email); await p.fill('[data-form=staffLogin] [name=pw]','test1234'); await p.click('[data-form=staffLogin] [type=submit]'); await p.waitForTimeout(1000) };
(async()=>{
  execSync(path.join(ROOT,'tests/run-sql.sh'),{stdio:'ignore'});
  await q(`insert into auth.users values ('00000000-0000-0000-0000-0000000000c1','client@test.fr'),('00000000-0000-0000-0000-0000000000d1','livreur@test.fr'),('00000000-0000-0000-0000-0000000000e1','admin@test.fr')`);
  await q(`insert into public.staff values ('00000000-0000-0000-0000-0000000000d1','livreur'),('00000000-0000-0000-0000-0000000000e1','admin')`);
  await q(`insert into public.profiles(id,name,phone,data) values ('00000000-0000-0000-0000-0000000000c1','Client Test','06 12 34 56 78','{"addresses":[{"id":"a1","address":"12 rue des Lilas","cp":"83000","city":"Toulon"}]}')`);
  await q(`insert into public.shop(id,data) values (1,$1)`,[JSON.stringify({products:[
    {id:'fraise',name:'Fraises',cat:'fruits',pk:900,pw:null,unit:'kg',visible:true,order:0},
    {id:'ananas',name:'Ananas',cat:'fruits',pk:null,pp:290,pw:1200,unit:'piece',visible:true,order:1}],
    cats:[{id:'fruits',name:'Fruits',order:0,active:true}],settings:{open:true,feeMode:'flat',flatFee:399,capacity:10,cutoff:21}})]);
  const b=await chromium.launch();

  // --- 1. l'administrateur limite les fraises à 2 kg par jour ---
  const pa=await page(b); await staff(pa,'admin@test.fr');
  await pa.evaluate(()=>{ location.hash='#admin'; S.adminTab='produits'; render(true) }); await pa.waitForTimeout(400);
  ok(await pa.isVisible('text=Max par jour de livraison'),'Admin › Produits : colonne « Max par jour de livraison »');
  await pa.fill('#dm-fraise','2'); await pa.press('#dm-fraise','Tab'); await pa.waitForTimeout(800);
  await pa.fill('#dm-ananas','3'); await pa.press('#dm-ananas','Tab'); await pa.waitForTimeout(800);
  const prods=(await q(`select data->'products' p from public.shop where id=1`))[0].p;
  ok(prods.find(x=>x.id==='fraise').dayMax===2000&&prods.find(x=>x.id==='ananas').dayMax===3,'enregistré en ligne : fraises 2 kg (2000 g), ananas 3 pièces');
  if(OUT) await pa.locator('tr',{hasText:'Fraises'}).first().screenshot({path:OUT+'/bord-1-stock-admin.png'});

  // --- le client commande ---
  const pc=await page(b); await pc.goto(SITE+'/#compte'); await pc.waitForTimeout(800); await cookie(pc);
  await pc.evaluate(async()=>{ await login({email:'client@test.fr',pw:'test1234'}); S.cart={p:{fraise:1500},b:{}}; save(); location.hash='#commande' }); await pc.waitForTimeout(800); await cookie(pc);
  const day=await pc.$eval('#checkout [name=date]:checked',e=>e.value);
  await pc.fill('#co-address','12 rue des Lilas'); await pc.click('#checkout [type=submit]'); await pc.waitForTimeout(1500);
  ok(await pc.evaluate(()=>location.hash)==='#confirmation','1,5 kg de fraises : commande acceptée');
  // 1 kg de plus pour le même jour : refusé (le serveur fait la même vérification, voir suppression-tests.sql)
  await pc.evaluate(()=>{ S.cart={p:{fraise:1000},b:{}}; save(); location.hash='#commande'; render(true) }); await pc.waitForTimeout(800);
  await pc.check(`#checkout [name=date][value="${day}"]`); await pc.click('#checkout [type=submit]'); await pc.waitForTimeout(1500);
  const msg=await pc.evaluate(()=>document.body.innerText);
  ok(/Fraises : il ne reste que 500 g pour ce jour/.test(msg),'1 kg de plus le même jour : refusé, « il ne reste que 500 g »');
  if(OUT) await pc.screenshot({path:OUT+'/bord-2-stock-client.png'});
  ok((await q(`select count(*)::int n from public.orders`))[0].n===1,'serveur : une seule commande enregistrée');

  // --- 2. le livreur prévient « J'arrive » ---
  const pl=await page(b); await staff(pl,'livreur@test.fr');
  const num=await pl.evaluate(()=>S.orders[0]?.id);
  await pl.evaluate(()=>{ location.hash='#pro' }); await pl.waitForTimeout(300);
  await pl.fill('#pro-num',num.replace('F-','')); await pl.click('[data-form=findOrder] [type=submit]'); await pl.waitForTimeout(500);
  ok(!(await pl.$('[data-act=proArrive]')),'avant le départ : pas de bouton « J\'arrive »');
  await pl.click('[data-act=proStart]'); await pl.waitForTimeout(1000);
  ok(await pl.isVisible('[data-act=proArrive]'),'commande en livraison : bouton « Prévenir le client : J\'arrive » affiché');
  fnCalls.length=0; await pl.click('[data-act=proArrive]'); await pl.waitForTimeout(1000);
  ok(fnCalls.some(x=>x&&x.action==='arrive'),'notification « arrive » demandée au serveur');
  ok(/n'a pas activé les notifications/.test(await pl.evaluate(()=>document.body.innerText))&&await pl.isVisible('text=Client prévenu à'),'sans notifications chez le client : le livreur est averti d\'appeler ; heure de l\'envoi affichée');
  if(OUT) await pl.locator('[data-act=proArrive]').locator('xpath=..').screenshot({path:OUT+'/bord-3-jarrive.png'});
  fnCalls.length=0; await pl.click('[data-act=proArrive]'); await pl.waitForTimeout(500);
  ok(!fnCalls.length,'deuxième clic tout de suite : pas de deuxième notification');

  // --- 3. tableau de bord ---
  await pa.reload(); await pa.waitForTimeout(1500);
  await pa.evaluate(()=>{ location.hash='#admin'; S.adminTab='bord'; render(true) }); await pa.waitForTimeout(500);
  const t=await pa.textContent('main');
  ok(/Tableau de bord/.test(t)&&/Prochaines livraisons/.test(t),'onglet « Tableau de bord »');
  ok(await pa.evaluate(()=>{ const k=[...document.querySelectorAll('.bord-per .panel')][0]; return /Commandes\s*1/.test(k.innerText) }),'aujourd\'hui : 1 commande');
  ok(/Fraises/.test(t)&&/1,5 kg/.test(t)&&/13,50/.test(t),'meilleures ventes : Fraises 1,5 kg, 13,50 €');
  ok(/Stock limité par jour/.test(t)&&/max 2 kg/.test(t),'stock limité : fraises max 2 kg, quantité déjà prise affichée');
  ok(/1 \/ 10/.test(t),'prochaines livraisons : 1 / 10 commandes pour le jour choisi');
  if(OUT) await pa.screenshot({path:OUT+'/bord-4-tableau.png',fullPage:true});
  await pa.click(`[data-act=bordGo][data-id="achats|${day}"]`); await pa.waitForTimeout(400);
  ok(/Liste d'achats ·/.test(await pa.textContent('main'))&&/Fraises/.test(await pa.textContent('main')),'bouton « Liste d\'achats » : ouvre la liste du bon jour');
  ok(![pa,pc,pl].some(x=>x.errs.length),'aucune erreur JavaScript '+[pa,pc,pl].flatMap(x=>x.errs).join(' | '));
  await b.close(); await pool.end(); console.log(fails?fails+' ÉCHEC(S)':'Stock, « J\'arrive » et tableau de bord : tous les tests sont passés'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1) });
