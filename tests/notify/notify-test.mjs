// Fait tourner la vraie fonction supabase/functions/notify/index.ts dans Node :
// fausse base (en mémoire), faux envoi web, faux serveur Apple qui vérifie la signature du jeton.
import * as esbuild from 'esbuild'; import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath,pathToFileURL} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
let fails=0; const ok=(c,l)=>{ console.log((c?'OK  ':'ÉCHEC ')+l); if(!c) fails++ };

// ---------- fausse base ----------
const C='client-1', C2='client-2', A='admin-1';
let T;
const reset=()=>{ T={push_keys:[{id:1,public_key:'PUB',private_key:'PRIV'}],staff:[{user_id:A,role:'admin'}],
  push_subs:[{endpoint:'https://web.push/client',user_id:C,sub:{endpoint:'https://web.push/client'}},{endpoint:'https://web.push/admin',user_id:A,sub:{endpoint:'https://web.push/admin'}}],
  push_native:[{token:'aa'.repeat(32),user_id:C},{token:'dead'.repeat(16),user_id:C},{token:'bb'.repeat(32),user_id:C2},{token:'ee'.repeat(32),user_id:A}],
  orders:[{id:5,user_id:C,status:'En livraison',data:{}},{id:6,user_id:null,status:'Livrée',data:{}}],profiles:[],reviews:[]} };
function from(t){ const f=[]; let op='select', patch=null;
  const run=()=>{ const m=T[t].filter(r=>f.every(fn=>fn(r))); if(op==='update') m.forEach(r=>Object.assign(r,patch)); if(op==='delete') T[t]=T[t].filter(r=>!m.includes(r)); return m };
  const b={select:()=>b,eq:(k,v)=>(f.push(r=>r[k]===v),b),in:(k,v)=>(f.push(r=>v.includes(r[k])),b),update:p=>(op='update',patch=p,b),delete:()=>(op='delete',b),
    upsert:o=>(T[t].push(o),Promise.resolve({data:null})),maybeSingle:()=>Promise.resolve({data:run()[0]||null}),single:()=>Promise.resolve({data:run()[0]}),
    then:(res,rej)=>Promise.resolve({data:run()}).then(res,rej)}; return b }
const users={'tok-admin':{id:A},'tok-client':{id:C}};
globalThis.__createClient=()=>({from,auth:{getUser:async j=>({data:{user:users[j]||null}})}});
const web=[]; globalThis.__webpush={setVapidDetails(){},generateVAPIDKeys(){},async sendNotification(s,p){ web.push({to:s.endpoint,p:JSON.parse(p)}) }};

// ---------- faux serveur Apple ----------
const {privateKey,publicKey}=crypto.generateKeyPairSync('ec',{namedCurve:'P-256'});
const pem=privateKey.export({type:'pkcs8',format:'pem'});
const apple=[]; globalThis.fetch=async(url,init)=>{
  const u=new URL(url), [h,p,s]=init.headers.authorization.replace('bearer ','').split('.');
  const good=crypto.verify('sha256',Buffer.from(h+'.'+p),{key:publicKey,dsaEncoding:'ieee-p1363'},Buffer.from(s,'base64url'));
  apple.push({host:u.host,token:u.pathname.split('/').pop(),headers:init.headers,body:JSON.parse(init.body),jwtHead:JSON.parse(Buffer.from(h,'base64url')),jwtBody:JSON.parse(Buffer.from(p,'base64url')),good,jwt:init.headers.authorization});
  if(!good) return new Response(JSON.stringify({reason:'InvalidProviderToken'}),{status:403});
  if(u.pathname.includes('dead')) return new Response(JSON.stringify({reason:'Unregistered'}),{status:410});
  return new Response('',{status:200}) };

// ---------- la vraie fonction ----------
const env={SUPABASE_URL:'https://x.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'srv'}; let handler;
globalThis.Deno={env:{get:k=>env[k]},serve:h=>{handler=h}};
const out=await esbuild.build({entryPoints:[path.join(here,'../../supabase/functions/notify/index.ts')],bundle:true,format:'esm',platform:'neutral',write:false,logLevel:'silent',
  plugins:[{name:'npm',setup(b){ b.onResolve({filter:/^npm:/},a=>({path:a.path,namespace:'npm'}));
    b.onLoad({filter:/.*/,namespace:'npm'},a=>({loader:'js',contents:a.path.includes('web-push')?'export default globalThis.__webpush':'export const createClient=(...a)=>globalThis.__createClient(...a)'})) }}]});
const tmp=path.join(here,'.notify-bundle.mjs'); fs.writeFileSync(tmp,out.outputFiles[0].text); await import(pathToFileURL(tmp)); fs.unlinkSync(tmp);
const call=async(tok,body)=>{ const r=await handler(new Request('https://x/functions/v1/dynamic-task',{method:'POST',headers:{Authorization:'Bearer '+tok,Origin:'capacitor://localhost','Content-Type':'application/json'},body:JSON.stringify(body)})); return {status:r.status,body:await r.json()} };
const clear=()=>{ web.length=0; apple.length=0 };

// 1. Sans les secrets Apple : le web part, rien ne casse
reset(); clear(); let r=await call('tok-admin',{action:'broadcast',title:'FRUWA',body:'Les fraises sont là'});
ok(r.status===200&&web.length===2&&apple.length===0,'sans secrets Apple : notifications web envoyées, aucun appel à Apple, pas d\'erreur');

// 2. Avec les secrets : envoi à tous les iPhone
Object.assign(env,{APNS_KEY_ID:'KEY123',APNS_TEAM_ID:'TEAM456',APNS_PRIVATE_KEY:pem});
reset(); clear(); r=await call('tok-admin',{action:'broadcast',title:'FRUWA',body:'Les fraises sont là'});
ok(apple.length===4,'message à tous : 4 iPhone contactés');
ok(apple.every(x=>x.good),'jeton Apple signé correctement (ES256, vérifié avec la clé publique)');
const a0=apple[0];
ok(a0.jwtHead.alg==='ES256'&&a0.jwtHead.kid==='KEY123'&&a0.jwtBody.iss==='TEAM456'&&Math.abs(a0.jwtBody.iat-Date.now()/1000)<60,'jeton Apple : identifiant de clé, équipe et date corrects');
ok(a0.host==='api.push.apple.com'&&a0.headers['apns-topic']==='fr.fruwa.app'&&a0.headers['apns-push-type']==='alert','serveur Apple de production, appli fr.fruwa.app');
ok(a0.body.aps.alert.title==='FRUWA'&&a0.body.aps.alert.body==='Les fraises sont là'&&a0.body.aps.sound==='default','contenu de la notification');
ok(r.body.sent===5&&r.body.failed===1,`compte rendu : ${r.body.sent} envoyées, ${r.body.failed} échec`);
ok(!T.push_native.some(n=>n.token.startsWith('dead')),'iPhone désinstallé (réponse 410 d\'Apple) : jeton oublié');
ok(new Set(apple.map(x=>x.jwt)).size===1,'un seul jeton Apple réutilisé pour tous les envois');

// 3. Statut de commande : seulement le client concerné
reset(); clear(); r=await call('tok-admin',{action:'status',order_id:5});
ok(apple.length===2&&apple.every(x=>T.push_native.concat({token:'dead'.repeat(16),user_id:C}).find(n=>n.token===x.token)?.user_id===C)&&web.length===1&&web[0].to.endsWith('/client'),'commande en route : seuls les appareils du client sont prévenus');
ok(/F-1005 est en route/.test(apple[0]?.body.aps.alert.body||''),'texte : « '+(apple[0]?.body.aps.alert.body||'')+' »');
// 3b. « J'arrive » : seulement le client, seulement si la commande est en livraison
clear(); r=await call('tok-admin',{action:'arrive',order_id:5});
ok(apple.length>0&&web.length===1&&/livreur arrive dans quelques minutes \(commande F-1005\)/.test(apple[0]?.body.aps.alert.body||''),'« J\'arrive » : texte « '+(apple[0]?.body.aps.alert.body||'')+' » envoyé au client seul');
clear(); r=await call('tok-client',{action:'arrive',order_id:5});
ok(r.status===403&&apple.length===0,'« J\'arrive » : un client ne peut pas l\'envoyer');
clear(); r=await call('tok-admin',{action:'arrive',order_id:6});
ok(r.body.sent===0&&apple.length===0,'« J\'arrive » : rien si la commande n\'est pas en livraison');
// 3c. Commande modifiée par le client : l'équipe est prévenue
reset(); T.orders[0]={id:5,user_id:C,status:'En attente',data:{modified:new Date().toISOString(),sub:1200,fee:399,city:'Toulon',date:'2026-12-12',slot:'18:00-20:00'}}; clear();
r=await call('tok-client',{action:'modified',order_id:5});
ok(apple.length===1&&apple[0].token==='ee'.repeat(32)&&web.length===1&&web[0].to.endsWith('/admin')&&apple[0].body.aps.alert.title==='Commande F-1005 modifiée'&&/15,99.*Toulon.*2026-12-12 \(18:00-20:00\)/.test(apple[0].body.aps.alert.body),'commande modifiée : seule l\'équipe est prévenue (« '+(apple[0]?.body.aps.alert.title||'')+' · '+(apple[0]?.body.aps.alert.body||'')+' »)');
clear(); r=await call('tok-admin',{action:'modified',order_id:5});
ok(r.status===403&&apple.length===0,'commande modifiée : seul le client propriétaire peut déclencher l\'alerte');
T.orders[0].data.modified='2020-01-01T00:00:00Z'; clear(); r=await call('tok-client',{action:'modified',order_id:5});
ok(r.body.sent===0&&apple.length===0,'vieille modification : pas de rappel en boucle');
reset();
// 4. Commande d'un compte supprimé : personne
clear(); r=await call('tok-admin',{action:'status',order_id:6});
ok(r.body.sent===0&&apple.length===0&&web.length===0,'commande d\'un compte supprimé : aucune notification');
// 5. Un client ne peut pas envoyer à tout le monde
clear(); r=await call('tok-client',{action:'broadcast',body:'pub'});
ok(r.status===403&&apple.length===0,'un client ne peut pas envoyer de message à tous');
// 6. Mode test (appli lancée depuis Xcode)
env.APNS_SANDBOX='1'; reset(); clear(); await call('tok-admin',{action:'broadcast',body:'test'});
ok(apple.every(x=>x.host==='api.sandbox.push.apple.com'),'APNS_SANDBOX=1 : serveur Apple de test');
// 7. Clé collée avec des \n écrits en toutes lettres
delete env.APNS_SANDBOX; env.APNS_PRIVATE_KEY=pem.replace(/\n/g,'\\n'); reset(); clear();
// (nouveau jeton forcé : clé « changée »)
const r7=await call('tok-admin',{action:'broadcast',body:'x'}); ok(apple.every(x=>x.good),'clé .p8 collée sur une seule ligne : acceptée aussi');

console.log(fails?fails+' ÉCHEC(S)':'Fonction de notifications : tous les tests sont passés'); process.exit(fails?1:0);
