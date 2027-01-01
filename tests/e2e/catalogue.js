// Nouveau catalogue FRUWA (39 produits dessinés, sans prix) installé depuis Admin → Produits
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
  await p.click('#apView >> text=Découvrir la boutique sans compte'); await p.waitForTimeout(300);
  await p.evaluate(()=>{ AP().tab='pro'; render(true) }); await p.waitForTimeout(300);
  await p.fill('#apView [data-form=staffLogin] [name=email]','admin@test.fr'); await p.fill('#apView [data-form=staffLogin] [name=pw]','test1234'); await p.click('#apView [data-form=staffLogin] [type=submit]'); await p.waitForTimeout(900);
  await p.click('#apView >> text=Gestion complète (administration)'); await p.waitForTimeout(500);
  await p.click('#apView [data-act=adminTab][data-id=produits]'); await p.waitForTimeout(400);
  const btn='#apView [data-act=catnew]';
  ok(await p.isVisible(btn),'Admin → Produits : bouton « Installer le nouveau catalogue »');
  await p.click(btn); await p.waitForTimeout(300);
  ok(/Confirmer/.test(await p.textContent(btn)),'1er appui : demande de confirmation, rien n\'est encore changé');
  ok((await q('select data from public.shop where id=1'))[0].data.products.length===1,'avant confirmation : la base en ligne n\'a pas changé');
  await p.click(btn); await p.waitForTimeout(900);
  const d=(await q('select data from public.shop where id=1'))[0].data;
  ok(d.products.length===await p.evaluate(()=>NOUVEAU_CATALOGUE.length),'après confirmation : tout le catalogue est enregistré en ligne ('+d.products.length+')');
  ok(!d.products.some(x=>x.id==='pomme'),'les anciens produits sont supprimés');
  ok(d.products.every(x=>!(x.pk>0)&&!(x.pp>0)),'aucun prix inventé : tous les prix sont vides');
  ok(['pomme-golden','datte-paquet','ail','concombre-long'].every(id=>d.products.some(x=>x.id===id)),'on retrouve Pomme Golden, Dattes en paquet, Ail, Concombre long');
  ok(await p.evaluate(()=>visibleProducts().length)===0,'sans prix, aucun produit n\'est montré aux clients');
  // un prix saisi rend le produit visible
  await p.evaluate(()=>{ const x=prod('pomme-golden'); x.pk=290; }); ok(await p.evaluate(()=>visibleProducts().map(x=>x.id).join())==='pomme-golden','dès qu\'un prix est saisi, le produit apparaît dans la boutique');
  ok(await p.evaluate(()=>/<svg/.test(shape(prod('datte-branche')))&&/1 kg/.test(shape(prod('datte-paquet')))),'les dessins s\'affichent (dattes en branche, paquet 1 kg)');
  // catalogue déjà installé : un produit ajouté plus tard à la liste s'ajoute sans toucher aux autres ni aux prix
  await p.evaluate(async()=>{ S.products=S.products.filter(x=>x.id!=='poireau'); prod('pomme-golden').pk=290; await cloudShopPush('products'); render(true) });
  await p.waitForTimeout(300);
  ok(await p.isVisible('#apView [data-act=catadd]')&&!(await p.isVisible('#apView [data-act=catnew]')),'catalogue déjà installé : bouton « Ajouter » (plus de bouton qui supprime tout)');
  await p.click('#apView [data-act=catadd]'); await p.waitForTimeout(900);
  const d2=(await q('select data from public.shop where id=1'))[0].data;
  ok(d2.products.length===d.products.length&&d2.products.some(x=>x.id==='poireau'),'le produit manquant (Poireau) est ajouté');
  ok(d2.products.find(x=>x.id==='pomme-golden').pk===290,'le prix déjà saisi (Pomme Golden) est gardé');
  ok(!(await p.isVisible('#apView [data-act=catadd]')),'tout est installé : le bouton disparaît');
  // prix provisoires
  await p.click('#apView [data-act=tmpPrices]'); await p.waitForTimeout(900);
  const d3=(await q('select data from public.shop where id=1'))[0].data, tp=d3.products.filter(x=>x.tmp);
  ok(d3.products.every(x=>x.pk>0||x.pp>0)&&tp.length===d3.products.length-1,'prix provisoires : tous les produits ont un prix ('+tp.length+' provisoires, Pomme Golden gardée)');
  ok(d3.products.find(x=>x.id==='pomme-golden').pk===290&&d3.products.find(x=>x.id==='poireau').pk===200&&d3.products.find(x=>x.id==='ail').pp===100,'2,00 €/kg au kilo, 1,00 € à la pièce, vrai prix gardé');
  ok(await p.evaluate(()=>visibleProducts().length===S.products.filter(x=>catActive(x.cat)).length&&visibleProducts().length>20),'tous les produits (catégories actives) sont visibles par les clients');
  ok(await p.isVisible('#apView >> text=prix provisoire')&&!(await p.isVisible('#apView [data-act=tmpPrices]')),'« prix provisoire » affiché, le bouton disparaît');
  await p.fill('#pk-poireau','3,50'); await p.press('#pk-poireau','Tab'); await p.waitForTimeout(900);
  const pr=(await q('select data from public.shop where id=1'))[0].data.products.find(x=>x.id==='poireau');
  ok(pr.pk===350&&!pr.tmp,'vrai prix saisi : le produit n\'est plus « provisoire »');
  ok(!errs.length,'aucune erreur JavaScript '+errs.join(' | '));
  await b.close(); await pool.end(); console.log(fails?`== ${fails} ÉCHEC(S) ==`:'== Nouveau catalogue : tests passés =='); process.exit(fails?1:0);
})();
