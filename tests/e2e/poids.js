// Produit au kilo pris à la pièce : « prix estimé » bien indiqué jusqu'au ticket de fin ; rien pour un produit pris au poids
const {chromium}=require('playwright'); const fs=require('fs'), path=require('path'), {execSync}=require('child_process');
const {attach,pool}=require('./mini-supabase');
const ROOT=path.resolve(__dirname,'../..'), SITE='https://fruwa.test', SB='https://mecbtfctxyqmcxxaggug.supabase.co', OUT=process.env.OUT;
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
let fails=0; const ok=(c,l)=>{ console.log((c?'OK  ':'ÉCHEC ')+l); if(!c) fails++ };
const q=(sql,v)=>pool.query(sql,v).then(r=>r.rows);
const cookie=async p=>{ const c=p.locator("text=J'ai compris").first(); if(await c.isVisible().catch(()=>false)) await c.click() };
async function page(b,vp){ const p=await (await b.newContext({viewport:vp,deviceScaleFactor:OUT?2:1,serviceWorkers:'block',timezoneId:'Europe/Paris'})).newPage(); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(SITE+'/**',r=>{ let f=new URL(r.request().url()).pathname; if(f==='/') f='/index.html'; f=path.join(ROOT,f); r.fulfill({status:fs.existsSync(f)?200:404,contentType:types[path.extname(f)]||'text/plain',body:fs.existsSync(f)?fs.readFileSync(f):''}) });
  await p.route(/fonts/,r=>r.fulfill({status:200,contentType:'text/css',body:''})); await attach(p,{url:SB}); return p }
(async()=>{
  execSync(path.join(ROOT,'tests/run-sql.sh'),{stdio:'ignore'});
  await q(`insert into auth.users values ('00000000-0000-0000-0000-0000000000c1','client@test.fr')`);
  await q(`insert into public.profiles(id,name,phone,data) values ('00000000-0000-0000-0000-0000000000c1','Client Test','06 12 34 56 78','{"addresses":[{"id":"a1","address":"12 rue des Lilas","cp":"83000","city":"Toulon"}]}')`);
  await q(`insert into public.shop(id,data) values (1,$1)`,[JSON.stringify({products:[
    {id:'melon',name:'Melon',cat:'fruits',pk:400,pp:null,pw:1000,unit:'kg',visible:true,color:'#E9B949',shape:'round',order:0},
    {id:'pomme',name:'Pommes',cat:'fruits',pk:280,pp:null,pw:null,unit:'kg',visible:true,color:'#C9372C',shape:'round',order:1}],
    cats:[{id:'fruits',name:'Fruits',order:0,active:true}],settings:{open:true,feeMode:'flat',flatFee:399,capacity:10,cutoff:21}})]);
  const b=await chromium.launch();
  const p=await page(b,{width:1280,height:1000}); await p.goto(SITE+'/#compte'); await p.waitForTimeout(800); await cookie(p);
  await p.evaluate(async()=>{ await login({email:'client@test.fr',pw:'test1234'}) });

  // Seulement au poids : pas de mention
  await p.evaluate(()=>{ S.cart={p:{pomme:1500},b:{}}; save(); location.hash='#commande' }); await p.waitForTimeout(600);
  ok(!(await p.$('#checkout .est-note')),'pommes prises au poids : pas de mention « prix estimé » (le surplus reste offert)');

  // Melon pris à la pièce
  await p.evaluate(()=>{ S.cart={p:{pomme:1500,'melon@pc':2},b:{}}; save(); render(true) }); await p.waitForTimeout(600); await cookie(p);
  const note=await p.textContent('#checkout .est-note').catch(()=>'');
  ok(/Prix estimé/.test(note)&&/Melon est pesé à la livraison/.test(note)&&/poids réel/.test(note),'récapitulatif : « '+note.trim()+' »');
  ok(/estimé/.test(await p.textContent('#checkout .total'))&&/≈/.test(await p.textContent('#checkout .total')),'le total est marqué « estimé » avec ≈');
  if(OUT) await p.locator('#checkout .panel').nth(1).screenshot({path:OUT+'/poids-1-recap.png'});
  await p.fill('#co-address','12 rue des Lilas');
  await p.click('#checkout [type=submit]'); await p.waitForTimeout(1500);
  ok(await p.evaluate(()=>location.hash)==='#confirmation','commande validée');
  const conf=await p.textContent('main');
  ok(/Prix estimé/.test(conf)&&/Melon est pesé/.test(conf)&&/≈/.test(conf),'ticket de fin (confirmation) : mention et total ≈ affichés');
  if(OUT) await p.locator('main .panel').first().screenshot({path:OUT+'/poids-2-ticket.png'});
  ok((await p.$$eval('.mail .est-note',e=>e.length))===1,'e-mail de confirmation : mention présente');
  if(OUT){ await p.click('details summary'); await p.waitForTimeout(300); await p.locator('.mail').screenshot({path:OUT+'/poids-3-email.png'}) }
  // Appli : onglet Commandes
  await p.evaluate(()=>{ location.hash='#app'; AP().tab='orders'; render(true) }); await p.waitForTimeout(500);
  ok(/Prix estimé/.test(await p.textContent('body')),'appli, onglet Commandes : mention présente');
  if(OUT){ const m=await page(b,{width:390,height:844}); await m.goto(SITE+'/#app'); await m.waitForTimeout(800); await cookie(m);
    await m.evaluate(async()=>{ await login({email:'client@test.fr',pw:'test1234'}); S.cart={p:{pomme:1500,'melon@pc':2},b:{}}; save(); AP().tab='checkout'; render(true) }); await m.waitForTimeout(1200); await cookie(m);
    await m.locator('.ap-sum').scrollIntoViewIfNeeded(); await m.locator('.ap-sum').screenshot({path:OUT+'/poids-1b-appli-recap.png'});
    await m.evaluate(()=>{ AP().tab='orders'; render(true) }); await m.waitForTimeout(500); await m.screenshot({path:OUT+'/poids-4-appli-commandes.png'}) }
  // Après la pesée : la mention disparaît (le prix est réel)
  const shown=await p.evaluate(()=>{ const o=S.orders.find(x=>x.rid); o.items.forEach(it=>{ if(it.est) it.wr=2100 }); return estOrder(o).length });
  ok(shown===0,'après la pesée par le livreur, plus de mention : le prix est le prix réel');
  ok(!p.errs.length,'aucune erreur JavaScript '+p.errs.join(' | '));
  await b.close(); await pool.end(); console.log(fails?fails+' ÉCHEC(S)':'Prix au poids réel : tous les tests sont passés'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1) });
