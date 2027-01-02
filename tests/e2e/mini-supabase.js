const fnCalls=[];
// Faux Supabase pour les tests (REST façon PostgREST + connexion), branché sur la base Postgres locale fruwa_test.
// Chaque requête tourne avec le rôle anon/authenticated et l'utilisateur du jeton, comme sur Supabase : les règles RLS s'appliquent.
const {Pool,types}=require('pg');
types.setTypeParser(20,v=>Number(v));   // comme PostgREST : les identifiants (bigint) arrivent en nombres
const pool=new Pool({host:'127.0.0.1',user:'postgres',password:'test',database:'fruwa_test'});
const PK={shop:'id',shop_private:'id',profiles:'id',push_subs:'endpoint',promos:'code',reviews:'order_id',orders:'id',staff:'user_id',fw_adjust:'id'};
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>`${b64({alg:'HS256',typ:'JWT'})}.${b64({sub,role:'authenticated',aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600,email:''})}.sig`;
const subOf=h=>{ const t=(h||'').replace(/^Bearer /,''); try{ return JSON.parse(Buffer.from(t.split('.')[1],'base64url').toString()).sub||null }catch(e){ return null } };
const id=x=>{ if(!/^[a-z_]+$/.test(x)) throw Object.assign(new Error('bad identifier '+x),{code:'PGRST100'}); return `"${x}"` };
const val=v=>v!==null&&typeof v==='object'?JSON.stringify(v):v;
async function run(sub,fn){
  const c=await pool.connect();
  try{ await c.query('begin'); await c.query(`select set_config('role',$1,true), set_config('request.jwt.claim.sub',$2,true)`,[sub?'authenticated':'anon',sub||'']);
    const r=await fn(c); await c.query('commit'); return r }
  catch(e){ await c.query('rollback').catch(()=>{}); throw e }
  finally{ c.release() }
}
function where(params,start){ const conds=[],vals=[];
  for(const [k,v] of params){ if(['select','order','on_conflict','limit','columns'].includes(k)) continue;
    const m=/^eq\.(.*)$/.exec(v); if(!m) throw Object.assign(new Error('filtre non géré '+k+'='+v),{code:'PGRST100'});
    vals.push(m[1]); conds.push(`${id(k)}::text = $${start+vals.length}`) }
  return {sql:conds.length?' where '+conds.join(' and '):'',vals} }
const cols=p=>{ const s=p.get('select'); return !s||s==='*'?'*':s.split(',').map(id).join(',') };
async function rest(method,path,params,body,sub,prefer){
  const [,kind,name]=/^\/rest\/v1\/(rpc\/)?([a-z_]+)$/.exec(path)||[];
  if(!name) throw Object.assign(new Error('chemin inconnu '+path),{code:'PGRST100'});
  return run(sub,async c=>{
    if(kind){ const keys=Object.keys(body||{}); const args=keys.map((k,i)=>`${id(k)} => $${i+1}`).join(',');
      const r=await c.query(`select * from public.${id(name)}(${args})`,keys.map(k=>val(body[k])));
      const isScalar=r.fields.length===1&&r.fields[0].name===name; return isScalar?(r.rows[0]?r.rows[0][name]:null):r.rows }
    if(method==='GET'){ const w=where(params,0); const o=params.get('order'); let ord='';
      if(o){ const [col,dir]=o.split('.'); ord=` order by ${id(col)} ${dir==='desc'?'desc':'asc'}` }
      return (await c.query(`select ${cols(params)} from public.${id(name)}${w.sql}${ord}`,w.vals)).rows }
    const ret=/return=representation/.test(prefer||'')?` returning ${cols(params)}`:'';
    if(method==='POST'){ const rows=Array.isArray(body)?body:[body]; const out=[];
      for(const row of rows){ const keys=Object.keys(row);
        let sql=`insert into public.${id(name)} (${keys.map(id).join(',')}) values (${keys.map((k,i)=>'$'+(i+1)).join(',')})`;
        if(/resolution=merge-duplicates/.test(prefer||'')){ const pk=params.get('on_conflict')||PK[name];
          sql+=` on conflict (${id(pk)}) do update set ${keys.filter(k=>k!==pk).map(k=>`${id(k)} = excluded.${id(k)}`).join(',')||`${id(pk)} = excluded.${id(pk)}`}` }
        out.push(...(await c.query(sql+ret,keys.map(k=>val(row[k])))).rows) }
      return out }
    if(method==='PATCH'){ const keys=Object.keys(body); const w=where(params,keys.length);
      return (await c.query(`update public.${id(name)} set ${keys.map((k,i)=>`${id(k)} = $${i+1}`).join(',')}${w.sql}${ret}`,keys.map(k=>val(body[k])).concat(w.vals))).rows }
    if(method==='DELETE'){ const w=where(params,0); return (await c.query(`delete from public.${id(name)}${w.sql}${ret}`,w.vals)).rows }
  });
}
// Branche le faux Supabase sur une page Playwright
async function attach(page,{url,log=[],prelaunch=false}){
  await page.route(url+'/**',async route=>{
    const rq=route.request(), u=new URL(rq.url()), method=rq.method(), h=await rq.allHeaders();
    const send=(status,obj)=>route.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:obj===undefined?'':JSON.stringify(obj)});
    if(method==='OPTIONS') return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}});
    let body=null; try{ body=rq.postData()?JSON.parse(rq.postData()):null }catch(e){}
    try{
      if(u.pathname==='/auth/v1/token'){ const r=await pool.query('select id,email from auth.users where email=$1',[body.email]);
        if(!r.rows[0]||body.password!=='test1234') return send(400,{error:'invalid_grant',error_description:'Invalid login credentials',code:'invalid_credentials',msg:'Invalid login credentials'});
        const user={id:r.rows[0].id,email:r.rows[0].email,aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{},created_at:new Date().toISOString()};
        return send(200,{access_token:jwt(user.id),token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,refresh_token:'r-'+user.id,user}) }
      if(u.pathname==='/auth/v1/user'){ const sub=subOf(h.authorization); const r=await pool.query('select id,email from auth.users where id::text=$1',[sub||'']);
        if(!r.rows[0]) return send(401,{msg:'no user'}); return send(200,{id:r.rows[0].id,email:r.rows[0].email,aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{}}) }
      if(u.pathname==='/auth/v1/logout') return route.fulfill({status:204,headers:{'access-control-allow-origin':'*'}});
      if(u.pathname.startsWith('/functions/v1/')){ fnCalls.push(body); return send(200,{sent:0}) }
      if(u.pathname.startsWith('/rest/v1/')){
        const sub=subOf(h.authorization), data=await rest(method,u.pathname,u.searchParams,body,sub,h.prefer);
        log.push(`${method} ${u.pathname}${u.search}`);
        // les tests partent d'une boutique déjà ouverte, sauf ceux de l'écran d'attente (prelaunch:true)
        if(!prelaunch&&method==='GET'&&u.pathname==='/rest/v1/shop') (Array.isArray(data)?data:[data]).forEach(r=>{ if(r&&r.data&&r.data.settings&&!('openAt' in r.data.settings)) r.data.settings.openAt=null });
        const accept=h.accept||'';
        if(accept.includes('vnd.pgrst.object')){ const arr=Array.isArray(data)?data:[data]; if(arr.length!==1) return send(406,{code:'PGRST116',message:'JSON object requested, multiple (or no) rows returned',details:'',hint:null}); return send(200,arr[0]) }
        return send(method==='POST'&&!u.pathname.includes('/rpc/')?201:200,data) }
      return send(404,{message:'inconnu '+u.pathname});
    }catch(e){ log.push(`ERREUR ${method} ${u.pathname} : ${e.message}`);
      if(e.code==='42883'&&u.pathname.includes('/rpc/')) e.code='PGRST202';   // comme PostgREST : fonction introuvable
      const st=e.code==='42501'?403:e.code==='PGRST116'?406:400; return send(st,{code:e.code||'XX000',message:e.message,details:null,hint:null}) }
  });
}
module.exports={attach,pool,fnCalls};
