// Modification de commande par le client (jusqu'à minuit la veille, sans annulation), site et appli, vérifiée par le serveur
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
(async()=>{
  execSync(path.join(ROOT,'tests/run-sql.sh'),{stdio:'ignore'});
  await q(`insert into auth.users values ('00000000-0000-0000-0000-0000000000c1','client@test.fr'),('00000000-0000-0000-0000-0000000000e1','admin@test.fr')`);
  await q(`insert into public.staff values ('00000000-0000-0000-0000-0000000000e1','admin')`);
  await q(`insert into public.profiles(id,name,phone,data) values ('00000000-0000-0000-0000-0000000000c1','Client Test','06 12 34 56 78','{"addresses":[{"id":"a1","address":"12 rue des Lilas","cp":"83000","city":"Toulon"}]}')`);
  await q(`insert into public.shop(id,data) values (1,$1)`,[JSON.stringify({products:[
    {id:'pomme',name:'Pommes',cat:'fruits',pk:280,pw:180,unit:'kg',visible:true,order:0},
    {id:'ananas',name:'Ananas',cat:'fruits',pk:null,pp:290,pw:1200,unit:'piece',visible:true,order:1}],
    cats:[{id:'fruits',name:'Fruits',order:0,active:true}],settings:{open:true,feeMode:'flat',flatFee:399,capacity:10,cutoff:21}})]);
  const b=await chromium.launch();

  // --- commande de départ ---
  const p=await page(b); await p.goto(SITE+'/#compte'); await p.waitForTimeout(800); await cookie(p);
  await p.evaluate(async()=>{ await login({email:'client@test.fr',pw:'test1234'}); S.cart={p:{pomme:1000},b:{}}; save(); location.hash='#commande' }); await p.waitForTimeout(800); await cookie(p);
  const days=await p.$$eval('#checkout [name=date]',els=>els.map(e=>e.value));
  await p.fill('#co-address','12 rue des Lilas'); await p.click('#checkout [type=submit]'); await p.waitForTimeout(1500);
  const row0=(await q(`select id, data from public.orders`))[0];
  ok(!!row0&&row0.data.date===days[0],'commande passée : 1 kg de pommes, livraison '+days[0]);

  // --- le client voit « Modifier » et jusqu'à quand ---
  await p.evaluate(()=>{ location.hash='#compte' }); await p.waitForTimeout(800);
  ok(await p.isVisible('[data-act=editOrder]')&&/Modifiable jusqu'à/.test(await p.textContent('main')),'Mon compte : bouton « Modifier ma commande » et heure limite affichés');
  ok(!(await p.$('text=Annuler ma commande')),'aucun bouton pour annuler');
  if(OUT) await p.locator('.panel',{hasText:'Suivi de ma commande'}).screenshot({path:OUT+'/modif-1-compte.png'});
  await p.click('[data-act=editOrder] >> nth=0'); await p.waitForTimeout(800);
  ok(await p.evaluate(()=>location.hash)==='#panier'&&/Vous modifiez la commande/.test(await p.textContent('main')),'le panier se remplit avec la commande, bandeau « Vous modifiez la commande »');
  ok(await p.evaluate(()=>S.cart.p.pomme===1000),'les produits de la commande sont dans le panier');
  if(OUT) await p.locator('.edit-note').screenshot({path:OUT+'/modif-2-bandeau.png'});
  // on ajoute un ananas, on change de jour et d'adresse, paiement carte
  await p.evaluate(()=>{ S.cart.p.ananas=1; save(); location.hash='#commande' }); await p.waitForTimeout(800);
  ok(/Modifier la commande F-/.test(await p.textContent('h1'))&&/Enregistrer les modifications/.test(await p.textContent('#checkout [type=submit]')),'page de validation : « Modifier la commande » et « Enregistrer les modifications »');
  ok(await p.$eval(`#checkout [name=date][value="${days[0]}"]`,e=>e.checked)&&await p.$eval('#co-address',e=>e.value)==='12 rue des Lilas','jour et adresse d\'origine déjà remplis');
  await p.check(`#checkout [name=date][value="${days[1]}"]`); await p.fill('#co-address','3 avenue des Pins'); await p.check('#checkout [name=pay][value="Carte (terminal)"]');
  fnCalls.length=0; await p.click('#checkout [type=submit]'); await p.waitForTimeout(1500);
  ok(await p.evaluate(()=>location.hash)==='#confirmation'&&/Commande modifiée/.test(await p.textContent('main')),'confirmation : « Commande modifiée »');
  if(OUT) await p.locator('main .panel').first().screenshot({path:OUT+'/modif-3-confirmation.png'});
  const rows=await q(`select id, status, data from public.orders`);
  ok(rows.length===1&&rows[0].id===row0.id&&rows[0].data.date===days[1]&&rows[0].data.address==='3 avenue des Pins'&&rows[0].data.pay==='Carte (terminal)'&&rows[0].data.sub===570&&rows[0].data.modified,'serveur : même commande, nouveau jour, adresse, paiement, prix recalculé (2,80 € + 2,90 €)');
  ok(fnCalls.some(x=>x&&x.action==='modified'),'l\'équipe est prévenue de la modification');
  ok(await p.evaluate(()=>S.orders.filter(o=>o.status!=='Annulée').length)===1,'côté client : toujours une seule commande');

  // --- abandon d'une modification : rien ne change ---
  await p.evaluate(()=>{ location.hash='#compte' }); await p.waitForTimeout(600);
  await p.click('[data-act=editOrder] >> nth=0'); await p.waitForTimeout(600);
  await p.evaluate(()=>{ S.cart.p.pomme=5000; save(); render(true) }); await p.click('[data-act=editStop]'); await p.waitForTimeout(600);
  ok(await p.evaluate(()=>!S.editing&&!Object.keys(S.cart.p).length)&&(await q(`select data->>'sub' s from public.orders`))[0].s==='570','« Ne pas modifier » : panier vidé, commande inchangée');

  // --- refus du serveur : la commande reste intacte ---
  await q(`update public.shop set data=jsonb_set(data,'{products,0,out}','true') where id=1`);
  await p.click('[data-act=editOrder] >> nth=0'); await p.waitForTimeout(600);
  await p.evaluate(()=>{ S.products.find(x=>x.id==='pomme').out=false; S.cart.p.pomme=1000; save(); location.hash='#commande' }); await p.waitForTimeout(800);
  await p.click('#checkout [type=submit]'); await p.waitForTimeout(1500);
  ok(/épuisé/.test(await p.textContent('#co-err')),'serveur refuse (produit épuisé entre-temps) : message affiché « '+(await p.textContent('#co-err'))+' »');
  ok((await q(`select data->>'sub' s, status from public.orders`))[0].s==='570'&&await p.evaluate(()=>S.orders.find(o=>o.rid)?.sub===570&&!!S.editing),'après le refus : commande intacte en ligne et sur le téléphone, modification toujours en cours');
  await p.click('[data-act=editStop]'); await p.waitForTimeout(400);
  await q(`update public.shop set data=jsonb_set(data,'{products,0,out}','false') where id=1`);

  // --- appli ---
  const m=await page(b,{width:390,height:844}); await m.goto(SITE+'/#app'); await m.waitForTimeout(800); await cookie(m);
  await m.evaluate(async()=>{ await login({email:'client@test.fr',pw:'test1234'}); AP().tab='orders'; render(true) }); await m.waitForTimeout(1500); await cookie(m);
  ok(await m.isVisible('[data-act=editOrder]'),'appli, onglet Commandes : bouton « Modifier ma commande »');
  if(OUT) await m.screenshot({path:OUT+'/modif-4-appli.png'});
  await m.click('[data-act=editOrder] >> nth=0'); await m.waitForTimeout(600);
  ok(/Modifier ma commande/.test(await m.textContent('body')),'appli : panier en mode modification');
  await m.evaluate(()=>{ const k=Object.keys(S.cart.p).find(x=>x.startsWith('ananas')); S.cart.p[k]=2; save(); AP().tab='checkout'; render(true) }); await m.waitForTimeout(600);
  ok(await m.$eval(`#ap-checkout [name=date][value="${days[1]}"]`,e=>e.checked)&&await m.$eval('#ap-checkout [name=pay][value="Carte (terminal)"]',e=>e.checked),'appli : jour et paiement d\'origine présélectionnés');
  await m.click('#ap-checkout [type=submit]'); await m.waitForTimeout(1500);
  const r2=(await q(`select id, data from public.orders`));
  ok(r2.length===1&&r2[0].data.sub===860,'appli : modification enregistrée (2,80 € + 2 × 2,90 €)');

  // --- trop tard : plus de bouton ---
  await q(`update public.orders set data=jsonb_set(data,'{date}',to_jsonb((now() at time zone 'Europe/Paris')::date::text))`);
  await m.reload(); await m.waitForTimeout(1500); await m.evaluate(()=>{ AP().tab='orders'; render(true) }); await m.waitForTimeout(400);
  ok(!(await m.$('[data-act=editOrder]')),'jour de livraison commencé : plus de bouton « Modifier »');

  // --- admin ---
  const pa=await page(b); await pa.goto(SITE+'/#pro'); await pa.waitForTimeout(800); await cookie(pa);
  await pa.fill('[data-form=staffLogin] [name=email]','admin@test.fr'); await pa.fill('[data-form=staffLogin] [name=pw]','test1234'); await pa.click('[data-form=staffLogin] [type=submit]'); await pa.waitForTimeout(1200);
  await pa.evaluate(()=>{ location.hash='#admin'; S.adminTab='commandes'; render(true) }); await pa.waitForTimeout(500);
  ok(/modifiée/.test(await pa.textContent('main')),'Admin › Commandes : étiquette « ✏️ modifiée »');
  ok(![p,m,pa].some(x=>x.errs.length),'aucune erreur JavaScript '+[p,m,pa].flatMap(x=>x.errs).join(' | '));
  await b.close(); await pool.end(); console.log(fails?fails+' ÉCHEC(S)':'Modification de commande : tous les tests sont passés'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1) });
