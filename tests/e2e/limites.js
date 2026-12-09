// Limites de livraison par jour : réglées par l'administrateur, respectées dans la commande du client (site et appli)
const {chromium}=require('playwright'); const fs=require('fs'), path=require('path'), {execSync}=require('child_process');
const {attach,pool}=require('./mini-supabase');
const ROOT=path.resolve(__dirname,'../..'), SITE='https://fruwa.test', SB='https://mecbtfctxyqmcxxaggug.supabase.co';
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
let fails=0; const ok=(c,l)=>{ console.log((c?'OK  ':'ÉCHEC ')+l); if(!c) fails++ };
const q=(sql,v)=>pool.query(sql,v).then(r=>r.rows);
async function page(b){ const p=await (await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block',timezoneId:'Europe/Paris'})).newPage(); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(SITE+'/**',r=>{ let f=new URL(r.request().url()).pathname; if(f==='/') f='/index.html'; f=path.join(ROOT,f); r.fulfill({status:fs.existsSync(f)?200:404,contentType:types[path.extname(f)]||'text/plain',body:fs.existsSync(f)?fs.readFileSync(f):''}) });
  await p.route(/fonts/,r=>r.fulfill({status:200,contentType:'text/css',body:''})); await attach(p,{url:SB}); return p }
(async()=>{
  execSync(path.join(ROOT,'tests/run-sql.sh'),{stdio:'ignore'});
  await q(`insert into auth.users values ('00000000-0000-0000-0000-0000000000c1','client@test.fr'),('00000000-0000-0000-0000-0000000000e1','admin@test.fr')`);
  await q(`insert into public.staff values ('00000000-0000-0000-0000-0000000000e1','admin')`);
  await q(`insert into public.profiles(id,name,phone) values ('00000000-0000-0000-0000-0000000000c1','Client Test','06 12 34 56 78')`);
  await q(`insert into public.shop(id,data) values (1,$1)`,[JSON.stringify({products:[{id:'pomme',name:'Pommes',cat:'fruits',pk:280,pw:180,unit:'kg',visible:true,order:0}],cats:[{id:'fruits',name:'Fruits',order:0,active:true}],settings:{open:true,feeMode:'flat',flatFee:399,capacity:2,cutoff:21}})]);
  const b=await chromium.launch();

  // --- l'administrateur règle ses jours ---
  const pa=await page(b); await pa.goto(SITE+'/#pro'); await pa.waitForTimeout(800);
  await pa.fill('[data-form=staffLogin] [name=email]','admin@test.fr'); await pa.fill('[data-form=staffLogin] [name=pw]','test1234'); await pa.click('[data-form=staffLogin] [type=submit]'); await pa.waitForTimeout(1000);
  const days=await pa.evaluate(()=>{ const ds=deliveryDates(); return {d1:iso(ds[0]),w1:ds[0].getDay(),d2:iso(ds[1]),w2:ds[1].getDay(),d3:iso(ds[2])} });
  await pa.evaluate(()=>{ location.hash='#admin'; S.adminTab='reglages'; render(true) }); await pa.waitForTimeout(400);
  ok(await pa.isVisible('text=Limite par jour de la semaine'),'Admin › Réglages : la limite par jour de la semaine est affichée');
  await pa.fill(`#st-dc${days.w1}`,'0'); await pa.fill(`#st-dc${days.w2}`,'5');
  await pa.click('[data-form=settings] [type=submit]'); await pa.waitForTimeout(800);
  await pa.fill('#st-closed',days.d3); await pa.click('[data-act=closedAdd]'); await pa.waitForTimeout(800);
  const st=(await q(`select data->'settings' s from public.shop where id=1`))[0].s;
  ok(st.dayCaps[days.w1]===0&&st.dayCaps[days.w2]===5&&st.capacity===2,`enregistré en ligne : 0 le ${days.d1}, 5 le ${days.d2}, 2 les autres jours`);
  ok(st.closed.includes(days.d3)&&await pa.isVisible('[data-act=closedDel]'),`jour fermé enregistré (${days.d3}) et affiché avec un bouton pour le rouvrir`);

  // --- le client voit seulement les jours possibles ---
  const pc=await page(b); await pc.goto(SITE+'/#compte'); await pc.waitForTimeout(800);
  await pc.evaluate(async()=>{ await login({email:'client@test.fr',pw:'test1234'}); S.cart={p:{pomme:1000},b:{}}; save(); location.hash='#commande' }); await pc.waitForTimeout(800);
  const shown=await pc.$$eval('#checkout [name=date]',els=>els.map(e=>e.value));
  ok(!shown.includes(days.d1)&&!shown.includes(days.d3)&&shown.includes(days.d2),'site : le jour à 0 et le jour fermé ne sont pas proposés');
  const pos=await pc.evaluate(()=>{ const f=document.querySelector('#checkout'); const dayBox=f.querySelector('.co-day'), btn=f.querySelector('[type=submit]'); return !!dayBox&&!!(dayBox.compareDocumentPosition(btn)&Node.DOCUMENT_POSITION_FOLLOWING) });
  ok(pos,'site : le choix du jour est à la fin, juste avant « Valider la commande »');
  ok(await pc.evaluate(d=>document.querySelector(`#checkout [name=date][value="${d}"]`)?.checked,days.d2),'le premier jour possible est présélectionné');
  // 3 commandes le jour à 5 (au-dessus de la règle générale de 2)
  let okN=0; for(let i=0;i<3;i++){ const r=await pc.evaluate(async d=>{ const ci=await cloudInsert({items:[{id:'pomme',unit:'kg',q:1000}],baskets:[],date:d,address:'1 rue',city:'Toulon',cp:'83000',phone:'0612345678',pay:'Espèces',repl:'',notes:'',source:'site'}); return ci&&!ci.rejected },days.d2); if(r) okN++ }
  ok(okN===3,`jour réglé à 5 : ${okN} commandes acceptées par le serveur alors que la règle générale est 2`);
  // appli
  await pc.evaluate(()=>{ location.hash='#app'; AP().tab='checkout'; render(true) }); await pc.waitForTimeout(500);
  const app=await pc.$$eval('#ap-checkout [name=date]',els=>els.map(e=>e.value));
  ok(app.length>0&&!app.includes(days.d1)&&!app.includes(days.d3),'appli : mêmes jours proposés');
  ok(await pc.evaluate(()=>{ const f=document.querySelector('#ap-checkout'); const day=f.querySelector('[name=date]').closest('.ap-card'), btn=f.querySelector('[type=submit]'); return !!(day.compareDocumentPosition(btn)&Node.DOCUMENT_POSITION_FOLLOWING)&&!day.nextElementSibling.querySelector('[name=date]') }),'appli : le jour se choisit à la fin, juste avant « Confirmer la commande »');
  ok(![pa,pc].some(x=>x.errs.length),'aucune erreur JavaScript '+[pa,pc].flatMap(x=>x.errs).join(' | '));
  await b.close(); await pool.end(); console.log(fails?fails+' ÉCHEC(S)':'Limites par jour : tous les tests sont passés'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1) });
