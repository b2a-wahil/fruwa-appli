// Créneaux horaires : réglés par l'administrateur, choisis par le client après le jour (site et appli), vérifiés par le serveur
// (les horaires ci-dessous sont des données de test, pas les vrais créneaux de FRUWA)
const {chromium}=require('playwright'); const fs=require('fs'), path=require('path'), {execSync}=require('child_process');
const {attach,pool}=require('./mini-supabase');
const ROOT=path.resolve(__dirname,'../..'), SITE='https://fruwa.test', SB='https://mecbtfctxyqmcxxaggug.supabase.co', OUT=process.env.OUT;
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
let fails=0; const ok=(c,l)=>{ console.log((c?'OK  ':'ÉCHEC ')+l); if(!c) fails++ };
const q=(sql,v)=>pool.query(sql,v).then(r=>r.rows);
const cookie=async p=>{ const c=p.locator("text=J'ai compris").first(); if(await c.isVisible().catch(()=>false)) await c.click() };
async function page(b,vp){ const p=await (await b.newContext({viewport:vp||{width:1280,height:1000},deviceScaleFactor:OUT?2:1,serviceWorkers:'block',timezoneId:'Europe/Paris'})).newPage(); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(SITE+'/**',r=>{ let f=new URL(r.request().url()).pathname; if(f==='/') f='/index.html'; f=path.join(ROOT,f); r.fulfill({status:fs.existsSync(f)?200:404,contentType:types[path.extname(f)]||'text/plain',body:fs.existsSync(f)?fs.readFileSync(f):''}) });
  await p.route(/fonts/,r=>r.fulfill({status:200,contentType:'text/css',body:''})); await attach(p,{url:SB}); return p }
const radios=(p,f)=>p.$$eval(f+' [name=slot]',els=>els.map(e=>({v:e.value,c:e.checked,d:e.disabled})));
(async()=>{
  execSync(path.join(ROOT,'tests/run-sql.sh'),{stdio:'ignore'});
  await q(`insert into auth.users values ('00000000-0000-0000-0000-0000000000c1','client@test.fr'),('00000000-0000-0000-0000-0000000000e1','admin@test.fr')`);
  await q(`insert into public.staff values ('00000000-0000-0000-0000-0000000000e1','admin')`);
  await q(`insert into public.profiles(id,name,phone,data) values ('00000000-0000-0000-0000-0000000000c1','Client Test','06 12 34 56 78','{"addresses":[{"id":"a1","address":"12 rue des Lilas","cp":"83000","city":"Toulon"}]}')`);
  await q(`insert into public.shop(id,data) values (1,$1)`,[JSON.stringify({products:[{id:'pomme',name:'Pommes',cat:'fruits',pk:280,pw:180,unit:'kg',visible:true,order:0}],cats:[{id:'fruits',name:'Fruits',order:0,active:true}],settings:{open:true,feeMode:'flat',flatFee:399,capacity:10,cutoff:21}})]);
  const b=await chromium.launch();

  // --- l'administrateur crée ses créneaux ---
  const pa=await page(b); await pa.goto(SITE+'/#pro'); await pa.waitForTimeout(800); await cookie(pa);
  await pa.fill('[data-form=staffLogin] [name=email]','admin@test.fr'); await pa.fill('[data-form=staffLogin] [name=pw]','test1234'); await pa.click('[data-form=staffLogin] [type=submit]'); await pa.waitForTimeout(1000);
  const days=await pa.evaluate(()=>{ const ds=deliveryDates(); return {d1:iso(ds[0]),w1:ds[0].getDay(),d2:iso(ds[1])} });
  await pa.evaluate(()=>{ location.hash='#admin'; S.adminTab='reglages'; render(true) }); await pa.waitForTimeout(400);
  ok(await pa.isVisible('text=Créneaux de livraison')&&await pa.isVisible('text=Aucun créneau'),'Admin › Réglages : panneau « Créneaux de livraison », vide au départ');
  const F='[data-form=addSlot]';
  await pa.fill('#sl-from','20:00'); await pa.fill('#sl-to','18:00'); await pa.click(F+' [type=submit]'); await pa.waitForTimeout(300);
  ok(/après l'heure de début/.test(await pa.textContent(F+' [data-err]')),'heure de fin avant le début : refusé avec un message');
  await pa.fill('#sl-from','18:00'); await pa.fill('#sl-to','20:00'); await pa.fill('#sl-cap','1');
  await pa.check(`${F} [name=sd][value="${days.w1}"]`); await pa.click(F+' [type=submit]'); await pa.waitForTimeout(800);
  await pa.fill('#sl-from','20:00'); await pa.fill('#sl-to','21:30'); await pa.click(F+' [type=submit]'); await pa.waitForTimeout(800);
  await pa.fill('#sl-from','18:00'); await pa.fill('#sl-to','20:00'); await pa.click(F+' [type=submit]'); await pa.waitForTimeout(300);
  ok(/existe déjà/.test(await pa.textContent(F+' [data-err]')),'créneau en double : refusé');
  const st=(await q(`select data->'settings'->'slots' s from public.shop where id=1`))[0].s;
  ok(JSON.stringify(st.map(x=>({from:x.from,to:x.to,days:x.days,cap:x.cap})))===JSON.stringify([{from:'18:00',to:'20:00',days:[days.w1],cap:1},{from:'20:00',to:'21:30',days:[],cap:null}]),'enregistré en ligne : '+JSON.stringify(st));
  ok(await pa.isVisible('text=18 h – 20 h')&&await pa.isVisible('text=20 h – 21 h 30')&&await pa.isVisible('text=Tous les jours'),'liste des créneaux affichée (horaires, jours, max)');
  if(OUT) await pa.locator('.panel',{hasText:'Créneaux de livraison'}).screenshot({path:OUT+'/creneaux-1-admin.png'});

  // --- le client choisit son créneau (site) ---
  const pc=await page(b); await pc.goto(SITE+'/#compte'); await pc.waitForTimeout(800); await cookie(pc);
  await pc.evaluate(async()=>{ await login({email:'client@test.fr',pw:'test1234'}); S.cart={p:{pomme:1000},b:{}}; save(); location.hash='#commande' }); await pc.waitForTimeout(800); await cookie(pc);
  let r=await radios(pc,'#checkout');
  ok(r.length===2&&r[0].v==='18:00-20:00'&&r[0].c,`site, ${days.d1} : les 2 créneaux proposés, le premier coché`);
  const pos=await pc.evaluate(()=>{ const f=document.querySelector('#checkout'), d=f.querySelector('[name=date]'), s=f.querySelector('[name=slot]'), btn=f.querySelector('[type=submit]'); return !!(d.compareDocumentPosition(s)&4)&&!!(s.compareDocumentPosition(btn)&4) });
  ok(pos,'le créneau se choisit après le jour, avant « Valider la commande »');
  if(OUT) await pc.locator('#checkout .co-day').screenshot({path:OUT+'/creneaux-2-site-jour1.png'});
  await pc.check(`#checkout [name=date][value="${days.d2}"]`); await pc.waitForTimeout(300);
  r=await radios(pc,'#checkout');
  ok(r.length===1&&r[0].v==='20:00-21:30'&&r[0].c,`site, ${days.d2} : seulement le créneau « tous les jours » (l'autre est réservé à un autre jour)`);
  await pc.check(`#checkout [name=date][value="${days.d1}"]`); await pc.waitForTimeout(300);
  await pc.check('#checkout [name=slot][value="18:00-20:00"]');
  await pc.fill('#co-address','12 rue des Lilas'); await pc.click('#checkout [type=submit]'); await pc.waitForTimeout(1500);
  ok(await pc.evaluate(()=>location.hash)==='#confirmation','commande validée');
  ok(/18 h – 20 h/.test(await pc.textContent('main')),'confirmation : le créneau est indiqué');
  if(OUT) await pc.locator('main .panel').first().screenshot({path:OUT+'/creneaux-3-confirmation.png'});
  const row=(await q(`select data->>'slot' slot, data->>'date' d from public.orders order by id desc limit 1`))[0];
  ok(row.slot==='18:00-20:00'&&row.d===days.d1,'serveur : créneau enregistré dans la commande');
  // créneau plein (max 1)
  await pc.evaluate(()=>{ S.cart={p:{pomme:1000},b:{}}; save(); location.hash='#commande'; render(true) }); await pc.waitForTimeout(800);
  r=await radios(pc,'#checkout');
  ok(r[0].v==='18:00-20:00'&&r[0].d&&!r[0].c&&r[1].c,'créneau plein : grisé « Complet », le suivant est coché');
  const forced=await pc.evaluate(async d=>{ const ci=await cloudInsert({items:[{id:'pomme',unit:'kg',q:1000}],baskets:[],date:d,slot:'18:00-20:00',address:'1 rue',city:'Toulon',cp:'83000',phone:'0612345678',pay:'Espèces',repl:'',notes:'',source:'site'}); return ci },days.d1);
  ok(forced&&(forced.rejected||forced.err)&&/complet/i.test(JSON.stringify(forced)),'serveur : créneau plein refusé même si on force ('+JSON.stringify(forced).slice(0,90)+')');

  // --- appli ---
  const m=await page(b,{width:390,height:844}); await m.goto(SITE+'/#app'); await m.waitForTimeout(800); await cookie(m);
  await m.evaluate(async()=>{ await login({email:'client@test.fr',pw:'test1234'}); S.cart={p:{pomme:1000},b:{}}; save(); AP().tab='checkout'; render(true) }); await m.waitForTimeout(1200); await cookie(m);
  r=await radios(m,'#ap-checkout');
  ok(r.length===2&&r[0].d&&r[1].c,'appli : créneaux proposés après le jour, le plein grisé');
  if(OUT){ await m.locator('#ap-checkout .slot-box').scrollIntoViewIfNeeded(); await m.locator('#ap-checkout .slot-box').locator('xpath=..').screenshot({path:OUT+'/creneaux-4-appli.png'}) }
  await m.check(`#ap-checkout [name=date][value="${days.d2}"]`); await m.waitForTimeout(300);
  ok((await radios(m,'#ap-checkout')).length===1,'appli : changer de jour met à jour les créneaux');

  // --- l'administrateur voit le créneau ---
  await pa.reload(); await pa.waitForTimeout(1200);
  await pa.evaluate(()=>{ location.hash='#admin'; S.adminTab='commandes'; render(true) }); await pa.waitForTimeout(500);
  ok(/18 h – 20 h/.test(await pa.textContent('main')),'Admin › Commandes : le créneau est affiché');
  ok(![pa,pc,m].some(x=>x.errs.length),'aucune erreur JavaScript '+[pa,pc,m].flatMap(x=>x.errs).join(' | '));
  await b.close(); await pool.end(); console.log(fails?fails+' ÉCHEC(S)':'Créneaux : tous les tests sont passés'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1) });
