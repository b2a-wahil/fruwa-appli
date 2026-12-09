// Notifications dans l'appli iPhone : la vraie appli avec un faux « Capacitor » (comme dans l'appli iPhone) et le faux Supabase
const {chromium}=require('playwright'); const fs=require('fs'), path=require('path'), {execSync}=require('child_process');
const {attach,pool}=require('./mini-supabase');
const ROOT=path.resolve(__dirname,'../..'), SITE='https://fruwa.test', SB='https://mecbtfctxyqmcxxaggug.supabase.co';
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
let fails=0; const ok=(c,l)=>{ console.log((c?'OK  ':'ÉCHEC ')+l); if(!c) fails++ };
const q=(sql,v)=>pool.query(sql,v).then(r=>r.rows);
const TOKEN='A1B2'.repeat(16);
const fakeIphone=perm=>`window.__perm=${JSON.stringify(perm)}; const L={};
  window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios',Plugins:{PushNotifications:{
    addListener:(n,f)=>{ L[n]=f; return Promise.resolve({remove(){}}) },
    checkPermissions:async()=>({receive:window.__perm==='granted'?'granted':'prompt'}),
    requestPermissions:async()=>({receive:window.__perm}),
    register:async()=>{ window.__registered=(window.__registered||0)+1; setTimeout(()=>L.registration&&L.registration({value:'${TOKEN}'}),50) },
    tap:()=>L.pushNotificationActionPerformed&&L.pushNotificationActionPerformed({}) }}};`;
async function page(b,perm){ const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block',timezoneId:'Europe/Paris'}); const p=await ctx.newPage(); p.errs=[];
  p.on('pageerror',e=>p.errs.push(e.message)); await p.addInitScript(fakeIphone(perm));
  await p.route(SITE+'/**',r=>{ let f=new URL(r.request().url()).pathname; if(f==='/') f='/index.html'; f=path.join(ROOT,f);
    if(!fs.existsSync(f)) return r.fulfill({status:404,body:''}); r.fulfill({status:200,contentType:types[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)}) });
  await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await attach(p,{url:SB}); return p }
async function loginAndAccount(p){ await p.goto(SITE+'/#app'); await p.waitForTimeout(800);
  const r=await p.evaluate(async()=>{ const r=await login({email:'client@test.fr',pw:'test1234'}); AP().tab='account'; render(true); return r }); await p.waitForTimeout(800); return r }
(async()=>{
  execSync(path.join(ROOT,'tests/run-sql.sh'),{stdio:'ignore'});
  await q(`insert into auth.users values ('00000000-0000-0000-0000-0000000000c1','client@test.fr')`);
  await q(`insert into public.shop(id,data) values (1,'{"products":[],"cats":[],"settings":{"open":true}}')`);
  const b=await chromium.launch();

  // Refus de l'autorisation
  let p=await page(b,'denied'); ok((await loginAndAccount(p)).ok,'client connecté dans l\'appli iPhone');
  ok(await p.isVisible('[data-act=push-on]'),'la carte « Activer les notifications » apparaît dans l\'appli iPhone');
  await p.click('[data-act=push-on]'); await p.waitForTimeout(500);
  ok(/Réglages › Notifications › FRUWA/.test(await p.textContent('#toast')),'notifications refusées : le client sait où les réactiver');
  ok((await q('select * from public.push_native')).length===0,'rien d\'enregistré après un refus');

  // Acceptation
  p=await page(b,'granted'); await loginAndAccount(p);
  await p.click('[data-act=push-on]'); await p.waitForTimeout(800);
  ok(/activées/.test(await p.textContent('#toast')),'notifications activées : « '+await p.textContent('#toast')+' »');
  const rows=await q('select token,user_id from public.push_native');
  ok(rows.length===1&&rows[0].token===TOKEN.toLowerCase()&&rows[0].user_id==='00000000-0000-0000-0000-0000000000c1','jeton Apple de l\'iPhone enregistré pour ce client');
  ok(await p.isVisible('text=Activées sur ce téléphone'),'la carte affiche « Activées sur ce téléphone »');
  // Toucher une notification ouvre les commandes
  await p.evaluate(()=>{ AP().tab='home'; render(true); window.Capacitor.Plugins.PushNotifications.tap() }); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>AP().tab==='orders'),'toucher une notification ouvre l\'onglet Commandes');
  // Relance de l'appli : jeton rafraîchi sans rien demander
  await p.reload(); await p.waitForTimeout(1500);
  ok(await p.evaluate(()=>window.__registered===1),'au redémarrage, le jeton est redemandé à Apple en silence');
  // Déconnexion : le téléphone ne reçoit plus rien
  await p.evaluate(()=>logout()); await p.waitForTimeout(800);
  ok((await q('select * from public.push_native')).length===0,'déconnexion : le jeton est retiré, plus de notifications sur ce téléphone');
  ok([p].every(x=>!x.errs.length),'aucune erreur JavaScript '+p.errs.join(' | '));

  // Sur le site web normal (pas l'appli), rien ne change
  const ctx=await b.newContext({serviceWorkers:'block',timezoneId:'Europe/Paris'}); const w=await ctx.newPage(); w.errs=[]; w.on('pageerror',e=>w.errs.push(e.message));
  await w.route(SITE+'/**',r=>{ let f=new URL(r.request().url()).pathname; if(f==='/') f='/index.html'; f=path.join(ROOT,f); r.fulfill({status:fs.existsSync(f)?200:404,contentType:types[path.extname(f)]||'text/plain',body:fs.existsSync(f)?fs.readFileSync(f):''}) });
  await w.route(/fonts/,r=>r.abort()); await attach(w,{url:SB}); await w.goto(SITE+'/#produits'); await w.waitForTimeout(800);
  ok(await w.evaluate(()=>!isNative()&&natPN()===null)&&!w.errs.length,'site web : pas de mode iPhone, aucune erreur');
  await b.close(); await pool.end(); console.log(fails?fails+' ÉCHEC(S)':'Notifications iPhone : tous les tests sont passés'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1) });
