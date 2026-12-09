// « Supprimer mon compte » dans la vraie appli, branchée sur le faux Supabase (règles 01 à 09)
const {chromium}=require('playwright'); const fs=require('fs'), path=require('path'), {execSync}=require('child_process');
const {attach,pool}=require('./mini-supabase');
const ROOT=path.resolve(__dirname,'../..'), SITE='https://fruwa.test', SB='https://mecbtfctxyqmcxxaggug.supabase.co';
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
let fails=0; const ok=(c,l)=>{ console.log((c?'OK  ':'ÉCHEC ')+l); if(!c) fails++ };
const q=(sql,v)=>pool.query(sql,v).then(r=>r.rows);
const C='00000000-0000-0000-0000-0000000000c1';
async function page(b){ const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block',timezoneId:'Europe/Paris'}); const p=await ctx.newPage(); p.errs=[];
  p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(SITE+'/**',r=>{ let f=new URL(r.request().url()).pathname; if(f==='/') f='/index.html'; f=path.join(ROOT,f);
    if(!fs.existsSync(f)) return r.fulfill({status:404,body:''}); r.fulfill({status:200,contentType:types[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)}) });
  await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await attach(p,{url:SB}); return p }
async function login(p,email){ await p.goto(SITE+'/#compte'); await p.waitForTimeout(800);
  await p.fill('[data-form=login] [name=email]',email); await p.fill('[data-form=login] [name=pw]','test1234');
  await p.click('[data-form=login] [type=submit]'); await p.waitForTimeout(1000) }
async function del(p){ await p.click('[data-act=delAccount]'); await p.waitForTimeout(200); await p.click('[data-act=delAccount]'); await p.waitForTimeout(1000); return p.textContent('#toast') }
(async()=>{
  execSync(path.join(ROOT,'tests/run-sql.sh'),{stdio:'ignore'});
  await q(`insert into auth.users values ($1,'client@test.fr'),('00000000-0000-0000-0000-0000000000e1','admin@test.fr')`,[C]);
  await q(`insert into public.staff values ('00000000-0000-0000-0000-0000000000e1','admin')`);
  await q(`insert into public.shop(id,data) values (1,'{"products":[],"cats":[],"settings":{"open":true}}')`);
  await q(`insert into public.profiles(id,name,phone,data) values ($1,'Client Test','0611111111','{"addresses":[{"id":"a","address":"1 rue secrète","cp":"83000","city":"Toulon"}]}')`,[C]);
  const od=s=>JSON.stringify({date:'2026-12-20',address:'1 rue secrète',city:'Toulon',cp:'83000',phone:'0611111111',email:'client@test.fr',notes:'digicode 1234',pay:'Espèces',sub:500,fee:0,items:[],baskets:[],lines:[],payment:s==='Livrée'?'Confirmé':'En attente',status:s});
  await q(`insert into public.orders(user_id,status,data) values ($1,'Livrée',$2),($1,'En attente',$3)`,[C,od('Livrée'),od('En attente')]);
  const b=await chromium.launch();

  const p=await page(b); await login(p,'client@test.fr');
  ok(await p.evaluate(()=>CL.user?.email==='client@test.fr'),'client connecté');
  let t=await del(p);
  ok(/commande en cours/.test(t),'avec une commande en cours, le serveur refuse : « '+t+' »');
  ok((await q(`select 1 from auth.users where id=$1`,[C])).length===1,'le compte existe toujours');

  await q(`update public.orders set status='Annulée', data=data||'{"status":"Annulée"}' where status='En attente'`);
  await p.goto(SITE+'/#compte'); await p.reload(); await p.waitForTimeout(1500);
  t=await del(p);
  ok(/supprimé/.test(t),'suppression confirmée à l\'écran : « '+t+' »');
  ok((await q(`select 1 from auth.users where id=$1`,[C])).length===0,'compte de connexion supprimé sur le serveur');
  ok((await q(`select 1 from public.profiles where id=$1`,[C])).length===0,'profil supprimé sur le serveur');
  const rows=await q(`select user_id,data from public.orders`);
  ok(rows.length===2&&rows.every(r=>r.user_id===null&&r.data.address===''&&r.data.phone===''&&r.data.email===''&&r.data.notes===''),'commandes gardées pour la comptabilité, sans coordonnées');
  ok(await p.evaluate(()=>!S.session&&!CL.user),'le client est déconnecté');
  ok(await p.evaluate(()=>!JSON.stringify(localStorage).includes('1 rue secrète')),'plus d\'adresse gardée dans le téléphone');

  const pa=await page(b); await login(pa,'admin@test.fr'); await pa.waitForTimeout(800);
  ok(await pa.evaluate(()=>S.orders.length===2&&S.orders.every(o=>acct(o.acc)?.name==='Compte supprimé')),'l\'administrateur voit les commandes au nom de « Compte supprimé »');

  // Si le fichier 09 n'a pas encore été lancé sur Supabase : message honnête, rien n'est effacé
  await q(`insert into auth.users values ('00000000-0000-0000-0000-0000000000c2','client2@test.fr')`);
  await q(`drop function public.delete_my_account()`);
  const p2=await page(b); await login(p2,'client2@test.fr'); t=await del(p2);
  ok(/pas encore activée/.test(t)&&await p2.evaluate(()=>!!CL.user),'serveur pas à jour : « '+t+' » et le compte n\'est pas faussement supprimé');
  ok([p,pa,p2].every(x=>!x.errs.length),'aucune erreur JavaScript'+[p,pa,p2].flatMap(x=>x.errs).join(' | '));
  await b.close(); await pool.end(); console.log(fails?fails+' ÉCHEC(S)':'Suppression de compte : tous les tests sont passés'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1) });
