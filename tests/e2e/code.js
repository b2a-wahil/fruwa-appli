// Code de livraison : le client le voit, le livreur le tape, l'administrateur est prévenu ou débloque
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
  await q(`insert into public.profiles(id,name,phone,data) values ('00000000-0000-0000-0000-0000000000c1','Client Test','06 12 34 56 78','{"addresses":[{"id":"a1","address":"12 rue des Lilas","cp":"83000","city":"Toulon"}]}'),('00000000-0000-0000-0000-0000000000d1','Livreur Test','','{}')`);
  await q(`insert into public.shop(id,data) values (1,$1)`,[JSON.stringify({products:[{id:'fraise',name:'Fraises',cat:'fruits',pk:900,pw:null,unit:'kg',visible:true,order:0}],
    cats:[{id:'fruits',name:'Fruits',order:0,active:true}],settings:{open:true,feeMode:'flat',flatFee:399,capacity:10,cutoff:21}})]);
  const b=await chromium.launch();
  const order=async(pc,g)=>{ await pc.evaluate(g=>{ S.cart={p:{fraise:g},b:{}}; save(); location.hash='#commande'; render(true) },g); await pc.waitForTimeout(800); await cookie(pc);
    await pc.fill('#co-address','12 rue des Lilas'); await pc.click('#checkout [type=submit]'); await pc.waitForTimeout(1500) };

  // --- le client commande et voit son code ---
  const pc=await page(b,{width:390,height:844}); await pc.goto(SITE+'/#compte'); await pc.waitForTimeout(800); await cookie(pc);
  await pc.evaluate(async()=>{ await login({email:'client@test.fr',pw:'test1234'}) });
  await order(pc,1500); await order(pc,1000);
  const ords=await q(`select o.id, d.code from public.orders o join public.delivery_codes d on d.order_id=o.id order by o.id`);
  ok(ords.length===2&&ords.every(x=>/^\d{4}$/.test(x.code)),'2 commandes : chacune a un code à 4 chiffres');
  await pc.evaluate(()=>{ location.hash='#app' }); await pc.waitForTimeout(800);
  await pc.evaluate(async()=>{ await cloudPull(); AP().tab='orders'; render(true) }); await pc.waitForTimeout(600);
  ok((await pc.textContent('.dcode b').catch(()=>''))===ords[1].code,'appli, onglet Commandes : le client voit le code de sa dernière commande');
  if(OUT) await pc.screenshot({path:OUT+'/code-1-client.png'});

  // --- le livreur : sans code, faux code, bon code ---
  const pl=await page(b,{width:390,height:844}); await staff(pl,'livreur@test.fr');
  ok(!(await pl.evaluate(()=>JSON.stringify(S.dcodes||{})+JSON.stringify(S.orders))).includes('"'+ords[0].code+'"'),'le téléphone du livreur ne reçoit jamais le code');
  const open=async(p,rid)=>{ await p.evaluate(()=>{ location.hash='#pro' }); await p.waitForTimeout(300);
    await p.fill('#pro-num',String(1000+rid)); await p.click('[data-form=findOrder] [type=submit]'); await p.waitForTimeout(500) };
  await open(pl,ords[0].id); await pl.click('[data-act=proStart]'); await pl.waitForTimeout(800);
  ok(await pl.isVisible('#pro-dcode')&&!(await pl.$('[data-act=unlock]')),'formulaire de livraison : champ « Code de livraison », pas de bouton de déblocage pour le livreur');
  let nCalls=0; pl.on('request',r=>{ if(/rpc\/check_delivery_code/.test(r.url())) nCalls++ });
  pl.on('requestfinished',r=>{ if(/rpc\/check_delivery_code/.test(r.url())) nCalls-- });
  const submit=async c=>{ await pl.fill('#pro-dcode',c); await pl.check('#pro-handed'); await pl.click('[data-form=collect] [type=submit]'); await pl.waitForTimeout(300);
    for(let i=0;i<50&&nCalls>0;i++) await pl.waitForTimeout(100); await pl.waitForTimeout(400);
    return (await pl.textContent('[data-form=collect] [data-err]').catch(()=>''))||'' };
  let e=await submit(''); ok(/4 chiffres/.test(e),'sans code : « '+e+' »');
  const wrong=ords[0].code==='0000'?'1111':'0000';
  e=await submit(wrong); ok(/Code incorrect\. Encore 4 essais/.test(e),'faux code : « '+e+' »');
  if(OUT) await pl.locator('[data-form=collect]').screenshot({path:OUT+'/code-2-livreur-faux.png'});
  ok((await q(`select status from public.orders where id=$1`,[ords[0].id]))[0].status==='En livraison','faux code : la commande reste « En livraison »');
  fnCalls.length=0; await submit(ords[0].code);
  let r=(await q(`select status,data->>'payment' p,data->'codeOk'->>'by' by from public.orders where id=$1`,[ords[0].id]))[0];
  ok(r.status==='Livrée'&&r.p==='Confirmé'&&r.by==='code','bon code : commande livrée et encaissée');
  ok(fnCalls.some(x=>x&&x.action==='code'&&x.order_id===ords[0].id),'notification « code validé » demandée pour l\'administrateur');

  // --- 5 faux codes : bloqué, l'administrateur débloque ---
  await open(pl,ords[1].id); await pl.click('[data-act=proStart]'); await pl.waitForTimeout(800);
  const w2=ords[1].code==='0000'?'1111':'0000';
  const tries=[]; for(let i=0;i<5;i++){ e=await submit(w2); tries.push(e.replace(/\D/g,'')||'bloquée') }
  ok((await q(`select tries from public.delivery_codes where order_id=$1`,[ords[1].id]))[0].tries===5,'5 faux codes d\'affilée : 5 essais comptés par le serveur ('+tries.join(', ')+')');
  ok(/bloquée/.test(e),'5 faux codes : « '+e+' »');
  e=await submit(ords[1].code); ok(/bloquée/.test(e),'ensuite, même le bon code est refusé');
  const pa=await page(b); await staff(pa,'admin@test.fr');
  await pa.evaluate(()=>{ location.hash='#admin'; S.adminTab='commandes'; render(true) }); await pa.waitForTimeout(600);
  ok(await pa.isVisible(`[data-act=unlock][data-id="F-${1000+ords[1].id}"]`),'Admin › Commandes : bouton « Débloquer sans code »');
  ok(/✓ code validé/.test(await pa.textContent('main')),'Admin › Commandes : « ✓ code validé » sur la commande livrée');
  await pa.click(`[data-act=unlock][data-id="F-${1000+ords[1].id}"]`); await pa.waitForTimeout(1200);
  ok((await q(`select data->'codeOk'->>'by' by from public.orders where id=$1`,[ords[1].id]))[0].by==='admin','débloquée par l\'administrateur (enregistré en ligne)');
  if(OUT) await pa.locator('tr',{hasText:'F-'+(1000+ords[1].id)}).first().screenshot({path:OUT+'/code-3-admin.png'});
  await pl.reload(); await pl.waitForTimeout(1500); await open(pl,ords[1].id);
  ok(/débloquée par l'administration/.test(await pl.textContent('[data-form=collect]')),'le livreur voit « Commande débloquée par l\'administration »');
  await pl.check('#pro-handed'); await pl.click('[data-form=collect] [type=submit]'); await pl.waitForTimeout(1200);
  ok((await q(`select status from public.orders where id=$1`,[ords[1].id]))[0].status==='Livrée','après déblocage : livrée sans code');
  ok(![pa,pc,pl].some(x=>x.errs.length),'aucune erreur JavaScript '+[pa,pc,pl].flatMap(x=>x.errs).join(' | '));
  await b.close(); await pool.end(); console.log(fails?fails+' ÉCHEC(S)':'Code de livraison : tous les tests sont passés'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1) });
