// Vérifications complémentaires : HTTPS forcé, clickjacking, pause après des échecs de connexion, fichiers envoyés
const {chromium}=require('playwright'); const fs=require('fs'), path=require('path');
const {attach,pool}=require('./mini-supabase');
const ROOT=path.resolve(__dirname,'../..'), types={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png'};
let fails=0; const ok=(c,l)=>{ console.log((c?'OK  ':'ÉCHEC ')+l); if(!c) fails++ };
const serve=r=>{ let p=new URL(r.request().url()).pathname; if(p==='/') p='/index.html'; const f=path.join(ROOT,p);
  r.fulfill({status:fs.existsSync(f)?200:404,contentType:types[path.extname(f)]||'text/plain',body:fs.existsSync(f)?fs.readFileSync(f):''}) };
(async()=>{
  const b=await chromium.launch();
  // 4. HTTPS
  let p=await b.newPage(); await p.route(/fruwa\.test/,serve); await p.route(/fonts|supabase\.co/,r=>r.abort());
  await p.goto('http://fruwa.test/#produits'); await p.waitForTimeout(800);
  ok(p.url().startsWith('https://fruwa.test/'),'une adresse en http:// repart automatiquement en https://');
  // 20. affichage dans un autre site
  p=await b.newPage(); await p.route(/fruwa\.test/,serve); await p.route(/fonts|supabase\.co/,r=>r.abort());
  await p.route('https://attaquant.test/**',r=>r.fulfill({contentType:'text/html',body:'<iframe src="https://fruwa.test/" width=400 height=400></iframe>'}));
  await p.goto('https://attaquant.test/'); await p.waitForTimeout(1500);
  const fr=p.frames().find(f=>f.url().startsWith('https://fruwa.test'));
  ok(p.url().startsWith('https://fruwa.test')||(fr&&await fr.evaluate(()=>getComputedStyle(document.documentElement).display==='none')),'FRUWA reste invisible quand un autre site l\'intègre');
  // 8. pause après des mots de passe faux
  p=await b.newPage(); await p.route(/fruwa\.test/,serve); await p.route(/fonts/,r=>r.abort()); await attach(p,{url:'https://mecbtfctxyqmcxxaggug.supabase.co'});
  await p.goto('https://fruwa.test/#compte'); await p.waitForTimeout(800);
  const msgs=await p.evaluate(async()=>{ const out=[]; for(let i=0;i<4;i++) out.push((await login({email:'personne@test.fr',pw:'faux'+i})).err); return out });
  ok(/Trop d'essais/.test(msgs[3])&&!/Trop/.test(msgs[0]),'après 3 mots de passe faux, il faut attendre : « '+msgs[3]+' »');
  // 12. fichiers envoyés
  const up=await p.evaluate(async()=>{ CL.role='admin'; const t=[];
    t.push(await uploadPhoto({id:'pomme'},new File(['<svg onload=alert(1)>'],'x.svg',{type:'image/svg+xml'}))); t.push($('#toast').textContent);
    t.push(await uploadPhoto({id:'pomme'},new File([new Uint8Array(16*1024*1024)],'gros.jpg',{type:'image/jpeg'}))); t.push($('#toast').textContent); return t });
  ok(up[0]===null&&/JPEG, PNG ou WebP/.test(up[1]),'une image SVG (qui peut contenir du code) est refusée');
  ok(up[2]===null&&/15 Mo/.test(up[3]),'une photo de plus de 15 Mo est refusée');
  await b.close(); await pool.end(); console.log(fails?fails+' ÉCHEC(S)':'Vérifications complémentaires passées'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1) });
