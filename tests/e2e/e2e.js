// Test de bout en bout : la vraie appli (fichiers du dépôt) + faux Supabase branché sur la base locale avec les règles 01 à 08.
const {chromium}=require('playwright');
const fs=require('fs'), path=require('path'), {execSync}=require('child_process');
const {attach,pool}=require('./mini-supabase');
const ROOT=path.resolve(__dirname,'../..'), SITE='https://fruwa.test', SB='https://mecbtfctxyqmcxxaggug.supabase.co';
const XSS='<img src=x data-xss=1 onerror="window.__xss=1">';
let fails=0; const ok=(c,l)=>{ console.log((c?'OK  ':'ÉCHEC ')+l); if(!c) fails++ };
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
async function newPage(browser,log){
  const ctx=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block',timezoneId:'Europe/Paris'});
  const page=await ctx.newPage(); page.csp=[]; page.errs=[];
  page.on('console',m=>{ const t=m.text(); if(/Content Security Policy|Refused to/i.test(t)) page.csp.push(t) });
  page.on('pageerror',e=>page.errs.push(e.message));
  await page.route(SITE+'/**',r=>{ let p=new URL(r.request().url()).pathname; if(p==='/') p='/index.html';
    const f=path.join(ROOT,p); if(!fs.existsSync(f)) return r.fulfill({status:404,body:''});
    r.fulfill({status:200,contentType:types[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)}) });
  await page.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await attach(page,{url:SB,log});
  return page;
}
const q=(sql,v)=>pool.query(sql,v).then(r=>r.rows);
(async()=>{
  execSync(path.join(ROOT,'tests/run-sql.sh'),{stdio:'ignore'});
  await q(`insert into auth.users values ('00000000-0000-0000-0000-0000000000c1','client@test.fr'),('00000000-0000-0000-0000-0000000000d1','livreur@test.fr'),('00000000-0000-0000-0000-0000000000e1','admin@test.fr')`);
  await q(`insert into public.profiles(id,name,phone) values ('00000000-0000-0000-0000-0000000000c1','Client Test','06 12 34 56 78')`);
  await q(`insert into public.staff values ('00000000-0000-0000-0000-0000000000d1','livreur'),('00000000-0000-0000-0000-0000000000e1','admin')`);
  await q(`insert into public.shop(id,data) values (1,$1)`,[JSON.stringify({products:[
      {id:'pomme',name:'Pommes',cat:'fruits',pk:280,pp:null,pw:180,unit:'kg',visible:true,color:'#C9372C',shape:'round',order:0},
      {id:'banane',name:'Bananes',cat:'fruits',pk:220,pp:null,pw:180,unit:'kg',visible:true,color:'#F2C53D',shape:'long',order:1}],
    cats:[{id:'fruits',name:'Fruits',order:0,active:true},{id:'legumes',name:'Légumes',order:1,active:true}],
    promos:[{code:'FRUWAETU83',type:'percent',value:10,active:true,end:'2027-06-30',cumul:false,perClient:0,min:0,note:'étudiants'}],
    settings:{open:true,feeMode:'flat',flatFee:399,capacity:10,cutoff:21}})]);
  const browser=await chromium.launch(); const log=[];

  console.log('== Client : commande avec un prix trafiqué dans le navigateur ==');
  const pc=await newPage(browser,log);
  await pc.goto(SITE+'/#compte'); await pc.waitForTimeout(800);
  await pc.fill('[data-form=login] [name=email]','client@test.fr'); await pc.fill('[data-form=login] [name=pw]','test1234');
  await pc.click('[data-form=login] [type=submit]'); await pc.waitForTimeout(800);
  ok(await pc.evaluate(()=>!!S.session&&CL.user?.email==='client@test.fr'),'connexion du client');
  ok(await pc.evaluate(()=>/^FRUWA-[A-Z0-9]{4}$/.test(me().code)),'code de parrainage attribué par le serveur');
  await pc.evaluate(()=>{ prod('pomme').pk=1; S.cart={p:{pomme:2000},b:{}}; save(); location.hash='#commande' }); await pc.waitForTimeout(400);
  await pc.fill('#co-cp','83000'); await pc.dispatchEvent('#co-cp','input'); await pc.waitForTimeout(200);
  await pc.fill('#co-address','1 rue des Tests');
  await pc.fill('#o-promo','INVENTE'); await pc.click('[data-act=promoApply]'); await pc.waitForTimeout(500);
  ok(/n'existe pas/.test(await pc.textContent('#toast')),'code promo inventé refusé par le serveur');
  await pc.fill('#o-promo','fruwaetu83'); await pc.click('[data-act=promoApply]'); await pc.waitForTimeout(500);
  ok(/appliqué/.test(await pc.textContent('#toast')),'code étudiant vérifié par le serveur et appliqué');
  await pc.fill('#co-cp','83000'); await pc.dispatchEvent('#co-cp','input'); await pc.fill('#co-address','1 rue des Tests');
  await pc.click('#checkout [type=submit]'); await pc.waitForTimeout(1200);
  let rows=await q(`select data from public.orders`);
  ok(rows.length===1,'commande enregistrée en ligne');
  const d=rows[0]?.data||{};
  ok(d.sub===560&&d.promoDisc===56&&d.fee===399&&d.promo==='FRUWAETU83','le serveur a recalculé : 2 kg à 2,80 € = 5,60 €, −10 %, livraison 3,99 € (le prix trafiqué à 0,01 €/kg est ignoré)');
  ok(await pc.evaluate(()=>S.orders.some(o=>o.rid&&o.sub===560)),'l\'appli affiche les montants du serveur');

  console.log('== Client : refus du serveur affiché, rien n\'est enregistré ==');
  await q(`update public.shop set data = jsonb_set(data,'{settings,open}','false') where id=1`);
  await pc.evaluate(()=>{ S.cart={p:{banane:1000},b:{}}; save(); location.hash='#commande' }); await pc.waitForTimeout(400);
  await pc.fill('#co-cp','83000'); await pc.dispatchEvent('#co-cp','input'); await pc.fill('#co-address','1 rue des Tests');
  await pc.click('#checkout [type=submit]'); await pc.waitForTimeout(800);
  ok(/fermées/.test(await pc.textContent('#co-err')),'message du serveur affiché au client : « '+(await pc.textContent('#co-err'))+' »');
  ok((await q(`select count(*)::int n from public.orders`))[0].n===1 && await pc.evaluate(()=>!S.orders.some(o=>o.cloudPending)),'aucune commande fantôme');
  await q(`update public.shop set data = jsonb_set(data,'{settings,open}','true') where id=1`);
  ok(await pc.evaluate(async()=>{ const {error}=await CL.sb.from('orders').insert({data:{sub:1}}); return !!error }),'écriture directe d\'une commande refusée');
  ok(await pc.evaluate(async()=>{ const {data}=await CL.sb.from('promos').select('*'); return Array.isArray(data)&&data.length===0 }),'le client ne peut pas lister les codes promo');
  // le client met du code dans son nom et son adresse (tentative XSS contre l'administrateur)
  await pc.evaluate(x=>{ const a=me(); a.name='Client '+x; a.addresses=[{id:'ad1',address:'2 rue '+x,cp:'83000',city:'Toulon',notes:x}]; save() },XSS); await pc.waitForTimeout(600);
  await pc.evaluate(()=>{ S.cart={p:{banane:1000},b:{}}; S.notes=null; save(); location.hash='#commande' }); await pc.waitForTimeout(400);
  await pc.fill('#co-cp','83000'); await pc.dispatchEvent('#co-cp','input'); await pc.fill('#co-address','3 rue '+XSS);
  if(await pc.$('#co-notes')) await pc.fill('#co-notes',XSS);
  await pc.click('#checkout [type=submit]'); await pc.waitForTimeout(1000);
  ok((await q(`select count(*)::int n from public.orders`))[0].n===2,'2e commande (avec texte piégé) enregistrée');

  console.log('== Administrateur ==');
  const pa=await newPage(browser,log);
  await pa.goto(SITE+'/#pro'); await pa.waitForTimeout(800);
  await pa.fill('[data-form=staffLogin] [name=email]','admin@test.fr'); await pa.fill('[data-form=staffLogin] [name=pw]','test1234');
  await pa.click('[data-form=staffLogin] [type=submit]'); await pa.waitForTimeout(1000);
  ok(await pa.evaluate(()=>CL.role==='admin'&&S.promos.some(p=>p.code==='FRUWAETU83')),'l\'administrateur voit les codes promo (table protégée)');
  ok(await pa.evaluate(()=>{ const o=S.orders.find(x=>x.rid); const old=o.phone; o.phone='06 12 34 56 78'; const h=adCommandes()+ticketHTML(o)+adTournee(); o.phone='"><img src=x onerror=alert(1)>'; const bad=adCommandes(); o.phone=old;
    return (h.match(/href="tel:0612345678"/g)||[]).length>=3 && !bad.includes('<img src=x') }),'l\'administrateur voit le téléphone du client, cliquable pour l\'appeler (commandes, ticket, tournée)');
  await pa.evaluate(async()=>{ const pr={code:'NOEL',type:'amount',value:300,min:0,start:'',end:'',maxUses:0,perClient:1,firstOrder:false,cumul:true,active:true,note:'',created:''}; S.promos.push(pr); await savePromo(pr) });
  await pa.waitForTimeout(500);
  const pm=await q(`select code from public.promos order by code`), shopHasPromos=(await q(`select data ? 'promos' h from public.shop`))[0].h;
  ok(pm.map(x=>x.code).join(',')==='FRUWAETU83,NOEL'&&!shopHasPromos,'nouveau code enregistré dans la table protégée, pas dans la fiche publique');
  const views=['commandes','livraisons','tournee','clients','recettes','avis','achats'];
  let injected=0; for(const v of views){ await pa.evaluate(v=>{ S.adminTab=v; location.hash='#admin'; render(false) },v); await pa.waitForTimeout(250);
    injected+=await pa.evaluate(()=>document.querySelectorAll('img[data-xss]').length) }
  ok(injected===0&&!(await pa.evaluate(()=>window.__xss)),'XSS : le texte piégé du client s\'affiche comme du texte dans toutes les pages admin');

  console.log('== Livreur ==');
  const pl=await newPage(browser,log);
  await pl.goto(SITE+'/#pro'); await pl.waitForTimeout(800);
  await pl.fill('[data-form=staffLogin] [name=email]','livreur@test.fr'); await pl.fill('[data-form=staffLogin] [name=pw]','test1234');
  await pl.click('[data-form=staffLogin] [type=submit]'); await pl.waitForTimeout(1000);
  ok(await pl.evaluate(()=>CL.role==='livreur'&&!isStaffAdmin()),'le livreur est connecté sans accès admin');
  { const num=await pl.evaluate(()=>S.orders.find(x=>x.sub===560)?.id); await pl.evaluate(()=>{ location.hash='#pro' }); await pl.waitForTimeout(300);
    await pl.fill('#pro-num',num.replace('F-','')); await pl.click('[data-form=findOrder] [type=submit]'); await pl.waitForTimeout(400);
    const call=await pl.$('a.btn[href="tel:0612345678"]');
    ok(!!call&&/Appeler/.test(await call.textContent()),'le livreur tape le n° de commande : bouton « '+(call?(await call.textContent()).trim():'?')+' » affiché tout de suite'); }
  await pl.evaluate(()=>{ location.hash='#admin' }); await pl.waitForTimeout(300);
  ok(/administrateur/i.test(await pl.textContent('main'))&&!(await pl.$('[data-act=adminTab]')),'la page admin reste fermée au livreur');
  await pl.evaluate(()=>{ const o=S.orders.find(x=>x.sub===560); setStatus(o,'En livraison'); save() }); await pl.waitForTimeout(600);
  ok((await q(`select status from public.orders where (data->>'sub')::int=560`))[0].status==='En livraison','le livreur passe la commande « En livraison »');
  { const [{code}]=await q(`select code from public.delivery_codes where order_id=(select id from public.orders where (data->>'sub')::int=560)`);
    ok((await pl.evaluate(async c=>(await checkCode(S.orders.find(x=>x.sub===560),c)).ok,code)),'le livreur tape le code de livraison du client'); }
  await pl.evaluate(()=>{ const o=S.orders.find(x=>x.sub===560); o.collected={method:'Espèces',amount:903,at:new Date().toISOString(),by:'Livreur'}; setPayment(o,'Confirmé'); setStatus(o,'Livrée'); save() });
  await pl.waitForTimeout(600);
  rows=await q(`select status,data->>'payment' p from public.orders where (data->>'sub')::int=560`);
  ok(rows[0].status==='Livrée'&&rows[0].p==='Confirmé','encaissement et livraison enregistrés');
  await pl.evaluate(()=>{ const o=S.orders.find(x=>x.status==='Livrée'); o.refunded=500; o.fwDisc=500; save() }); await pl.waitForTimeout(600);
  rows=await q(`select (data->>'refunded')::int r,(data->>'fwDisc')::int f from public.orders where status='Livrée'`);
  ok(rows[0].r===0&&rows[0].f===0,'un livreur ne peut pas rembourser ni ajouter de réduction (refusé par le serveur)');

  console.log('== Fruwies du client ==');
  await pc.reload(); await pc.waitForTimeout(1500);
  const fw=await pc.evaluate(async()=>({local:balance(S.session),server:(await CL.sb.rpc('my_fruwies')).data}));
  ok(fw.server===6&&fw.local===6,`Fruwies : ${fw.server} sur le serveur, ${fw.local} dans l'appli (5,60 € − 0,56 € = 5,04 € → 6)`);

  console.log('== En-têtes / CSP ==');
  const all=[pc,pa,pl];
  ok(all.every(p=>p.csp.length===0),'aucun blocage CSP pendant l\'utilisation normale'+(all.flatMap(p=>p.csp).length?' : '+all.flatMap(p=>p.csp)[0]:''));
  ok(all.every(p=>p.errs.length===0),'aucune erreur JavaScript'+(all.flatMap(p=>p.errs).length?' : '+all.flatMap(p=>p.errs)[0]:''));
  const blocked=await pc.evaluate(()=>new Promise(res=>{ document.addEventListener('securitypolicyviolation',()=>res(true),{once:true}); const s=document.createElement('script'); s.textContent='window.__inl=1'; document.body.appendChild(s); setTimeout(()=>res(!window.__inl),300) }));
  ok(blocked,'un script injecté dans la page est bloqué par la CSP');
  const framed=await browser.newPage(); await framed.route('https://attaquant.test/**',r=>r.fulfill({contentType:'text/html',body:`<iframe src="${SITE}/" width=400 height=400></iframe>`}));
  await framed.route(SITE+'/**',async r=>{ let p=new URL(r.request().url()).pathname; if(p==='/') p='/index.html'; const f=path.join(ROOT,p); r.fulfill({status:fs.existsSync(f)?200:404,contentType:types[path.extname(f)]||'text/plain',body:fs.existsSync(f)?fs.readFileSync(f):''}) });
  await framed.route(/fonts|supabase\.co/,r=>r.abort());
  await framed.goto('https://attaquant.test/'); await framed.waitForTimeout(1500);
  ok(framed.url().startsWith(SITE)||await framed.frames()[1]?.evaluate(()=>document.documentElement.style.display==='none').catch(()=>true),'FRUWA refuse de s\'afficher dans le site d\'un autre (clickjacking)');
  if(fails) console.log('Journal :',log.filter(l=>l.startsWith('ERREUR')).slice(-8).join('\n'));
  console.log(fails?`${fails} ÉCHEC(S)`:'Tous les tests de bout en bout sont passés');
  await browser.close(); await pool.end(); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1) });
