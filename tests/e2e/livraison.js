// À la livraison : retirer un produit, réduction créée par l'administrateur (étudiant)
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
  await q(`insert into public.shop(id,data) values (1,$1)`,[JSON.stringify({products:[{id:'fraise',name:'Fraises',cat:'fruits',pk:900,pw:null,unit:'kg',visible:true,order:0},{id:'poire',name:'Poires',cat:'fruits',pk:320,pw:null,unit:'kg',visible:true,order:1}],
    cats:[{id:'fruits',name:'Fruits',order:0,active:true}],settings:{open:true,feeMode:'flat',flatFee:399,capacity:10,cutoff:21}})]);
  const b=await chromium.launch();

  // --- l'administrateur crée la réduction « Étudiant » (10 %) ---
  const pa=await page(b); await staff(pa,'admin@test.fr');
  await pa.evaluate(()=>{ location.hash='#admin'; S.adminTab='reglages'; render(true) }); await pa.waitForTimeout(500);
  if(!(await pa.isVisible('#dd-name'))){ const tabs=await pa.$$eval('[data-act=adminTab]',x=>x.map(e=>e.dataset.id)); console.log('onglets',tabs) }
  await pa.fill('#dd-name','Étudiant'); await pa.fill('#dd-pct','10'); await pa.click('[data-form=addDD] [type=submit]'); await pa.waitForTimeout(1200);
  const dd=(await q(`select data->'settings'->'deliveryDiscounts' d from public.shop where id=1`))[0].d;
  ok(Array.isArray(dd)&&dd[0].name==='Étudiant'&&dd[0].pct===10,'Admin › Réglages : réduction « Étudiant −10 % » enregistrée en ligne');
  if(OUT) await pa.locator('.panel',{hasText:'Réductions à la livraison'}).screenshot({path:OUT+'/liv-1-admin.png'});

  // --- le client commande 1 kg de fraises (9 €) + 1 kg de poires (3,20 €) ---
  const pc=await page(b); await pc.goto(SITE+'/#compte'); await pc.waitForTimeout(800); await cookie(pc);
  await pc.evaluate(async()=>{ await login({email:'client@test.fr',pw:'test1234'}); S.cart={p:{fraise:1000,poire:1000},b:{}}; save(); location.hash='#commande' }); await pc.waitForTimeout(1000); await cookie(pc);
  await pc.fill('#co-address','12 rue des Lilas'); await pc.click('#checkout [type=submit]'); await pc.waitForTimeout(1500);
  const [o]=await q(`select o.id, d.code from public.orders o join public.delivery_codes d on d.order_id=o.id`);
  ok(!!o,'commande enregistrée (12,20 €)');

  // --- le livreur ---
  const pl=await page(b,{width:390,height:844}); await staff(pl,'livreur@test.fr');
  await pl.evaluate(()=>{ location.hash='#pro' }); await pl.waitForTimeout(300);
  await pl.fill('#pro-num',String(1000+o.id)); await pl.click('[data-form=findOrder] [type=submit]'); await pl.waitForTimeout(600);
  await pl.click('[data-act=proStart]'); await pl.waitForTimeout(800);
  const due=async()=>(await pl.textContent('#pro-due')).trim();
  ok(/16,19/.test(await due()),'à encaisser au départ : 12,20 € + 3,99 € = '+await due());
  await pl.selectOption('#rmw-0','Abîmé'); await pl.click('[data-act=itemRm][data-id="0"]'); await pl.waitForTimeout(1200);
  let r=(await q(`select (data->>'sub')::int sub, data->'items'->0->>'rm' rm from public.orders where id=$1`,[o.id]))[0];
  ok(r.sub===320&&r.rm==='Abîmé','fraises retirées (abîmées) : enregistré en ligne, produits 3,20 €');
  ok(/7,19/.test(await due()),'à encaisser : 3,20 € + 3,99 € = '+await due());
  await pl.selectOption('#pro-dd',{label:'Étudiant (−10 %)'}); await pl.click('[data-act=ddApply]'); await pl.waitForTimeout(1200);
  r=(await q(`select (data->>'ddDisc')::int d from public.orders where id=$1`,[o.id]))[0];
  ok(r.d===32,'réduction Étudiant : −0,32 € enregistré en ligne');
  ok(/6,87/.test(await due()),'à encaisser : 3,20 € − 0,32 € + 3,99 € = '+await due());
  if(OUT) await pl.locator('[data-form=collect]').screenshot({path:OUT+'/liv-2-livreur.png'});
  await pl.fill('#pro-dcode',o.code); await pl.check('#pro-handed'); await pl.click('[data-form=collect] [type=submit]'); await pl.waitForTimeout(1500);
  r=(await q(`select status,data->>'payment' p,(data->'collected'->>'amount')::int a from public.orders where id=$1`,[o.id]))[0];
  ok(r.status==='Livrée'&&r.p==='Confirmé'&&r.a===687,'livrée et encaissée : 6,87 €');
  ok((await q(`select public._fw_balance('00000000-0000-0000-0000-0000000000c1') n`))[0].n===3,'Fruwies du client : 3 (2,88 € de produits payés)');
  await pa.reload(); await pa.waitForTimeout(1500); await pa.evaluate(()=>{ location.hash='#admin'; S.adminTab='commandes'; render(true) }); await pa.waitForTimeout(500);
  ok(/Étudiant −0,32/.test(await pa.textContent('main')),'Admin › Commandes : « Étudiant −0,32 € » dans les réductions');
  ok(![pa,pc,pl].some(x=>x.errs.length),'aucune erreur JavaScript '+[pa,pc,pl].flatMap(x=>x.errs).join(' | '));
  await b.close(); await pool.end(); console.log(fails?fails+' ÉCHEC(S)':'Retrait de produit et réduction à la livraison : tous les tests sont passés'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1) });
