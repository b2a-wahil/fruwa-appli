if('serviceWorker' in navigator) addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
/* ================= DONNÉES PAR DÉFAUT (prix d'exemple) ================= */
const BASE_PRODUCTS = [
  ['pomme','Pommes','fruits',280,'#C9372C','round'],['poire','Poires','fruits',320,'#B9C23A','pear'],['banane','Bananes','fruits',220,'#F2C53D','long'],
  ['orange','Oranges','fruits',260,'#F28C28','round'],['clementine','Clémentines','fruits',340,'#F59A2E','small'],['mandarine','Mandarines','fruits',360,'#EE8A1F','small'],
  ['citron','Citrons','fruits',380,'#F4D93B','oval'],['fraise','Fraises','fruits',900,'#D9333F','berry'],['framboise','Framboises','fruits',1800,'#C42F5A','berry'],
  ['raisin','Raisins','fruits',450,'#7A4E9B','grape'],['kiwi','Kiwis','fruits',420,'#8A6A3B','oval'],['mangue','Mangues','fruits',600,'#F2A93B','oval'],
  ['ananas','Ananas','fruits',350,'#E3B23C','tall'],['avocat','Avocats','fruits',700,'#3E6B2E','pear'],['peche','Pêches','fruits',450,'#F4956A','round'],
  ['nectarine','Nectarines','fruits',450,'#E8664A','round'],['prune','Prunes','fruits',400,'#6A3A73','small'],['cerise','Cerises','fruits',1000,'#A6192E','berry'],
  ['melon','Melons','fruits',300,'#E8B66B','big'],['pasteque','Pastèques','fruits',180,'#3F8A3A','big'],['grenade','Grenades','fruits',550,'#B3263A','round'],
  ['figue','Figues','fruits',900,'#6B3E5E','pear'],
  ['tomate','Tomates','legumes',300,'#E2412E','round'],['pdt','Pommes de terre','legumes',150,'#C9A26B','oval'],['carotte','Carottes','legumes',180,'#EE7A1F','long'],
  ['courgette','Courgettes','legumes',280,'#3E7D32','long'],['aubergine','Aubergines','legumes',350,'#4B2C5E','long'],['poivron','Poivrons','legumes',450,'#D93A2B','round'],
  ['concombre','Concombres','legumes',250,'#2F6B3A','long'],['oignon','Oignons','legumes',200,'#C99A5B','round'],['ail','Ail','legumes',900,'#EDE3CF','small'],
  ['salade','Salades','legumes',400,'#7DBA4A','big'],['brocoli','Brocolis','legumes',420,'#2E6A35','big'],['chou','Choux','legumes',220,'#9CC27A','big'],
  ['haricot','Haricots verts','legumes',650,'#4E9A3A','long'],['champignon','Champignons','legumes',700,'#CDB89A','small'],['patatedouce','Patates douces','legumes',350,'#B5562E','oval'],
];
const DEFAULT_CATS=[{id:'fruits',name:'Fruits',order:0,active:true},{id:'legumes',name:'Légumes',order:1,active:true}];
const STAFF_DEMO=[{id:'s1',name:'Fondateur FRUWA',email:'admin@fruwa.fr',role:'admin',pw:'1ca7c1e8ee98fb793282a19502d6b54e70570750592721ede808ad6190246d02'},
  {id:'s2',name:'Livreur démo',email:'livreur@fruwa.fr',role:'livreur',pw:'3f67833339f0179146031c55b4f488ab34f5b52b323b0121b62279c5b61aee42'}];
const SUB = {
  pomme:'Fruits à pépins',poire:'Fruits à pépins',orange:'Agrumes',clementine:'Agrumes',mandarine:'Agrumes',citron:'Agrumes',
  fraise:'Fruits rouges',framboise:'Fruits rouges',peche:'Fruits à noyau',nectarine:'Fruits à noyau',prune:'Fruits à noyau',cerise:'Fruits à noyau',
  banane:'Fruits exotiques',mangue:'Fruits exotiques',ananas:'Fruits exotiques',avocat:'Fruits exotiques',kiwi:'Fruits exotiques',
  melon:'Melons et pastèques',pasteque:'Melons et pastèques',raisin:'Raisins',grenade:'Autres fruits',figue:'Autres fruits',
  tomate:'Légumes-fruits',courgette:'Légumes-fruits',aubergine:'Légumes-fruits',poivron:'Légumes-fruits',concombre:'Légumes-fruits',
  pdt:'Racines et tubercules',carotte:'Racines et tubercules',patatedouce:'Racines et tubercules',
  oignon:'Bulbes',ail:'Bulbes',salade:'Salades',brocoli:'Choux',chou:'Choux',haricot:'Légumes à gousses',champignon:'Champignons',
};
const PIECES={avocat:120,ananas:290,mangue:180,melon:250,pasteque:450,salade:120,chou:220,brocoli:200}; // prix d'exemple à la pièce (pk = prix au kilo, pp = prix à la pièce ; null = pas vendu de cette façon)
/* Poids moyen estimé d'une pièce (g) : sert à afficher un prix estimé pour les produits au poids achetés à la pièce.
   Le livreur pèse à la livraison et le client paie le poids réel. Modifiable dans Admin → Produits. null = pas proposé à la pièce. */
const PW={pomme:180,poire:180,banane:180,orange:200,clementine:70,mandarine:80,citron:120,kiwi:90,mangue:400,ananas:1200,avocat:200,peche:150,nectarine:150,prune:50,
  melon:1000,pasteque:4000,grenade:300,figue:50,tomate:120,pdt:180,carotte:100,courgette:250,aubergine:300,poivron:180,concombre:350,oignon:150,ail:50,salade:400,brocoli:400,chou:1000,patatedouce:300};
const DEFAULT_PRODUCTS = BASE_PRODUCTS.map(([id,name,cat,pk,color,shape],i)=>({id,name,cat,sub:SUB[id]||'',origin:'',pk:PIECES[id]?null:pk,pp:PIECES[id]??null,pw:PW[id]??null,unit:PIECES[id]?'piece':'kg',color,shape,visible:true,order:i}));
/* Catalogue FRUWA donné par W (janvier 2027) : 67 produits, tous SANS prix.
   Un produit sans prix n'apparaît pas dans la boutique : il devient visible dès que son prix est saisi dans Admin → Produits.
   [id, nom, catalogue, sous-catégorie, couleur du dessin, dessin, vendu à la pièce ?, poids moyen d'une pièce (g) repris des estimations existantes] */
const NOUVEAU_CATALOGUE=[
  ['pomme-golden','Pomme Golden','fruits','Fruits à pépins','#E6C53A','pomme',0,180],['pomme-fuji','Pomme Fuji','fruits','Fruits à pépins','#D9534A','pomme',0,180],['pomme-royal-gala','Pomme Royal Gala','fruits','Fruits à pépins','#D8502F','pomme',0,180],
  ['poire-saint-jean','Poire Saint-Jean','fruits','Fruits à pépins','#C9C94A','poire',0,180],['poire-williams','Poire Williams','fruits','Fruits à pépins','#E3CF4A','poire',0,180],['poire-rocha','Poire Rocha','fruits','Fruits à pépins','#C7B95A','poire',0,180],['poire-comice','Poire Comice','fruits','Fruits à pépins','#9DB445','poire',0,180],
  ['banane','Banane','fruits','Fruits exotiques','#F2C53D','banane',0,180],['kaki-pomme','Kaki pomme','fruits','Autres fruits','#EE7A22','kaki',0,null],['kaki-muscat','Kaki muscat','fruits','Autres fruits','#E0641C','kaki',0,null],
  ['grenade','Grenade','fruits','Autres fruits','#B3263A','grenade',0,300],['clementine','Clémentine','fruits','Agrumes','#F59A2E','clementine',0,70],
  ['orange-table','Orange de table','fruits','Agrumes','#F28C28','orange',0,200],['orange-feuilles','Orange feuilles','fruits','Agrumes','#F28C28','orangefeuilles',0,200],['orange-jus','Orange à jus','fruits','Agrumes','#F5A02E','orange',0,200],
  ['citron','Citron','fruits','Agrumes','#F4D93B','citron',0,120],['avocat','Avocat','fruits','Fruits exotiques','#3E6B2E','avocat',1,200],['kiwi-jaune','Kiwi jaune','fruits','Fruits exotiques','#8A6A3B','kiwijaune',0,90],
  ['datte-branche','Dattes en branche','fruits','Autres fruits','#8A4A1E','datte',0,null],['datte-paquet','Dattes en paquet de 1 kg','fruits','Autres fruits','#8A4A1E','dattepaquet',1,null],
  ['poivron-salade-rouge','Poivron salade rouge','legumes','Légumes-fruits','#D93A2B','poivronsalade',0,null],['poivron-salade-vert','Poivron salade vert','legumes','Légumes-fruits','#3F8A3A','poivronsalade',0,null],
  ['poivron-rouge','Poivron rouge','legumes','Légumes-fruits','#D93A2B','poivron',0,180],['poivron-vert','Poivron vert','legumes','Légumes-fruits','#3F8A3A','poivron',0,180],
  ['piment-vert','Piment fort vert','legumes','Légumes-fruits','#3F8A3A','piment',0,null],['piment-rouge','Piment fort rouge','legumes','Légumes-fruits','#D0281E','piment',0,null],
  ['tomate-ronde','Tomate ronde','legumes','Légumes-fruits','#E2412E','tomate',0,120],['tomate-roma','Tomate Roma','legumes','Légumes-fruits','#D8362A','tomateroma',0,null],
  ['pdt','Pomme de terre','legumes','Racines et tubercules','#C9A26B','pdt',0,180],['oignon-rouge','Oignon rouge','legumes','Bulbes','#8E2F4F','oignon',0,150],['oignon-jaune','Oignon jaune','legumes','Bulbes','#C99A5B','oignon',0,150],['oignon-blanc','Oignon blanc','legumes','Bulbes','#E8E0CC','oignon',0,150],
  ['carotte','Carotte','legumes','Racines et tubercules','#EE7A1F','carotte',0,100],['courgette','Courgette','legumes','Légumes-fruits','#3E7D32','courgette',0,250],['aubergine','Aubergine','legumes','Légumes-fruits','#4B2C5E','aubergine',0,300],
  ['concombre','Concombre','legumes','Légumes-fruits','#2F6B3A','concombre',0,350],['mini-concombre','Mini concombre','legumes','Légumes-fruits','#3E7D32','miniconcombre',0,null],['concombre-long','Concombre long','legumes','Légumes-fruits','#2F6B3A','concombrelong',0,null],
  ['ail','Ail (la tête)','legumes','Bulbes','#EDE3CF','ail',1,null],
  ['poireau','Poireau','legumes','Bulbes','#C9D98A','poireau',0,null],['carotte-fane','Carottes fanes (la botte)','legumes','Racines et tubercules','#EE7A1F','carottefane',1,null],
  ['betterave-fane','Betteraves fanes (la botte)','legumes','Racines et tubercules','#8E1F3F','betteravefane',1,null],['betterave-cuite','Betteraves cuites (sachet de 3)','legumes','Racines et tubercules','#6E1433','betteravecuite',1,null],
  ['sac-carottes','Sac de carottes de 5 kg','legumes','Racines et tubercules','#EE7A1F','sac',1,null],['sac-pdt','Sac de pommes de terre de 5 kg','legumes','Racines et tubercules','#C9A26B','sac',1,null],
  ['epinard','Épinards','legumes','Salades','#2E6A35','epinard',0,null],
  ['menthe','Menthe (le bouquet)','legumes','Herbes','#3E8A34','bouquet',1,null],['persil','Persil (le bouquet)','legumes','Herbes','#2E6A35','bouquet',1,null],
  ['coriandre','Coriandre (le bouquet)','legumes','Herbes','#5FA65A','bouquet',1,null],['absinthe','Absinthe (le bouquet)','legumes','Herbes','#8FA68A','bouquet',1,null],
  ['navet-blanc','Navet blanc','legumes','Racines et tubercules','#EDE6F0','navet',0,null],['navet-violet','Navet violet','legumes','Racines et tubercules','#8A3A8E','navet',0,null],
  ['patatedouce','Patate douce','legumes','Racines et tubercules','#B5562E','patatedouce',0,300],
  ['salade-batavia','Salade batavia','legumes','Salades','#7DBA4A','salade',1,null],['salade-feuille-chene','Salade feuille de chêne','legumes','Salades','#5FAE45','feuilledechene',1,null],
  ['noix','Noix','fruits','Fruits secs','#A8794A','noix',0,null],
  ['ananas','Ananas','fruits','Fruits exotiques','#E3B23C','ananas',1,1200],['chou-fleur','Chou-fleur','legumes','Choux','#F6F0DC','choufleur',1,null],
  ['champignon','Champignons de Paris','legumes','Champignons','#E6DDCC','champignon',0,null],['haricot','Haricots verts','legumes','Légumes à gousses','#4E9A3A','haricot',0,null],
  ['citron-vert','Citron vert','fruits','Agrumes','#6DB33F','citron',0,null],['pamplemousse','Pamplemousse','fruits','Agrumes','#F2A86A','orange',0,null],['mangue','Mangue','fruits','Fruits exotiques','#F2A93B','mangue',1,400],
  ['gingembre','Gingembre','legumes','Racines et tubercules','#D9B27A','gingembre',0,null],
  ['fenouil','Fenouil','legumes','Bulbes','#F1F4E2','fenouil',0,null],['radis','Radis (la botte)','legumes','Racines et tubercules','#D9334A','radis',1,null],['celeri','Céleri branche','legumes','Légumes-tiges','#8CC26A','celeri',1,null],
].map(([id,name,cat,sub,color,shape,piece,pw],i)=>({id,name,cat,sub,origin:'',pk:null,pp:null,pw,unit:piece?'piece':'kg',color,shape,visible:true,order:i}));
const DEFAULT_BASKETS = [
  {id:'f1',cat:'fruits',size:'Petit',kg:3,pc:1200},{id:'f2',cat:'fruits',size:'Moyen',kg:5,pc:1800},
  {id:'f3',cat:'fruits',size:'Grand',kg:7,pc:2500},{id:'f4',cat:'fruits',size:'Famille',kg:10,pc:3400},
  {id:'m1',cat:'mixte',size:'Petit',kg:4,pc:1400},{id:'m2',cat:'mixte',size:'Moyen',kg:6,pc:2000},
  {id:'m3',cat:'mixte',size:'Grand',kg:8,pc:2800},{id:'m4',cat:'mixte',size:'Famille',kg:12,pc:3800},
];
/* Paniers : valeurs d'exemple ci-dessus, remplacées par ce que l'admin enregistre (Admin → Paniers, stocké dans les réglages). */
let BASKETS = DEFAULT_BASKETS.map(b=>({...b}));
const cleanBaskets=list=>(Array.isArray(list)?list:[]).filter(x=>x&&DEFAULT_BASKETS.some(d=>d.id===x.id)).map(x=>({id:x.id,pc:Math.max(0,Math.round(+x.pc||0)),kg:Math.max(0,Math.round((+x.kg||0)*10)/10),comp:String(x.comp||'').slice(0,300),visible:x.visible!==false,set:!!x.set}));
const DEFAULT_SETTINGS = { deliveryDiscounts:[], open:true, openAt:'2027-01-10T23:00:00.000Z', minOrder:0, freeFrom:0, cutoff:21, capacity:10, dayCaps:[null,null,null,null,null,null,null], closed:[], slots:[], baseFee:300, perKm:50, maxFee:0, origin:'Hyères', feeMode:'flat', flatFee:399,
  zones:[{name:'Toulon',cps:['83000','83100','83200']},{name:'La Garde',cps:['83130']},{name:'La Valette-du-Var',cps:['83160']},{name:'La Crau',cps:['83260']},
    {name:'Solliès-Pont',cps:['83210']},{name:'La Farlède',cps:['83210']},{name:'Hyères',cps:['83400']},{name:'La Seyne-sur-Mer',cps:['83500']},
    {name:'Cuers',cps:['83390']},{name:'Le Pradet',cps:['83220']},{name:'Six-Fours-les-Plages',cps:['83140']}] };
let MIN_ORDER, FREE_FROM, CUTOFF_H, CAPACITY, ZONES;
/* FREE_FROM = 0 : la livraison n'est jamais offerte d'office ; MIN_ORDER = 0 : pas de minimum */
const freeBy=sub=>FREE_FROM>0&&sub>=FREE_FROM;
const STEP=50;
const FW = { PER_EURO:1, BLOCK:100, BLOCK_VALUE:500, REF_REWARD:50, WELCOME:500 };
const T = { EARN:'Attribution après commande', USE:'Utilisation lors d\'une commande', ADMIN:'Correction administrative',
            CANCEL:'Annulation', REFUND:'Remboursement', REF:'Récompense de parrainage' };
const ADMIN_NAME='Fondateur (administrateur)';
const DEMO_HASH='84eac7e79faff20d32304b8dbe721036989ea02c364b9b5c8ec800b5eb33d101'; // mot de passe de démo : demo1234
const STATUSES=['En attente','À préparer','En livraison','Livrée'];

/* ================= ÉTAT ================= */
const KEY='fruwa-demo-v4';
function load(){ try{ return JSON.parse(localStorage.getItem(KEY))||null }catch(e){ return null } }
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(S)) }catch(e){} if(typeof CL!=='undefined'&&CL&&CL.on) cloudPushDirty() }
function freshState(){ return { cart:{p:{},b:{}}, pick:{}, q:'', sub:'', orders:[], seq:1001, txseq:1, ledger:[], notifs:[], fav:{}, session:null, adminAcc:'a1', adminTab:'commandes',
  promoInput:'', promoApplied:'', fwUse:0, refInput:'',
  cats: JSON.parse(JSON.stringify(DEFAULT_CATS)), staff: JSON.parse(JSON.stringify(STAFF_DEMO)), staffSession:null, proOrder:null,
  products: JSON.parse(JSON.stringify(DEFAULT_PRODUCTS)), costs:{}, promos:[], settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
  accounts:[
    {id:'a1',name:'Client démo A',email:'client.a@exemple.fr',phone:'06 00 00 00 01',pw:DEMO_HASH,code:'FRUWA-A7K2',referredBy:null,welcomeUsed:false,addresses:[{id:'ad1',address:'12 rue des Lilas',cp:'83400',city:'Hyères'}],created:'2026-11-01'},
    {id:'a2',name:'Client démo B',email:'client.b@exemple.fr',phone:'06 00 00 00 02',pw:DEMO_HASH,code:'FRUWA-B3M9',referredBy:'a1',welcomeUsed:false,addresses:[],created:'2026-11-02'},
  ],
  app:{tab:'home',cat:'fruits',sub:'',q:'',sheet:null,pick:500} } }
let S = load() || freshState();
if(!S.cats) S.cats=JSON.parse(JSON.stringify(DEFAULT_CATS)); if(!S.staff) S.staff=JSON.parse(JSON.stringify(STAFF_DEMO));
function applySettings(){ const s={...DEFAULT_SETTINGS,...S.settings}; S.settings=s; MIN_ORDER=+s.minOrder; FREE_FROM=+s.freeFrom; CUTOFF_H=+s.cutoff; CAPACITY=+s.capacity; ZONES=(s.zones||[]).map(z=>[z.name,z.cps||[]]);
  BASKETS=DEFAULT_BASKETS.map(d=>{ const x=(s.baskets||[]).find(y=>y&&y.id===d.id); return x?{...d,pc:x.pc>0?x.pc:d.pc,kg:x.kg>0?x.kg:d.kg,comp:x.comp||'',visible:x.visible!==false,set:!!x.set}:{...d,comp:'',visible:true,set:false} }) }
applySettings();

/* ================= DONNÉES PARTAGÉES (site + application + administration) =================
   Produits, prix, codes promo et réglages sont dans une base en ligne : l'administrateur les modifie,
   le site et l'application de tous les visiteurs se mettent à jour en direct.
   Les prix d'achat sont dans une zone que seuls les administrateurs peuvent lire. */
const SH={db:null,user:null,live:false,canAdmin:true,pending:false,stale:false};
async function initShared(){
  if(!window.claude?.use) return;
  try{
    const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
    SH.user=user;
    if(user) SH.canAdmin=await user.canEdit();
    if(!db){ softRender(); return }
    SH.db=db;
    const timer=setTimeout(()=>{ if(!SH.live){ SH.stale=true; softRender() } },10000);
    const done=snap=>{ if(!snap.metadata.fromCache){ clearTimeout(timer); SH.stale=false } SH.live=true };
    db.collection('products').onSnapshot(snap=>{ done(snap); if(!snap.empty) S.products=snap.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(a.order??999)-(b.order??999)); softRender() }, ()=>{ clearTimeout(timer); softRender() });
    db.collection('categories').onSnapshot(snap=>{ done(snap); if(!snap.empty) S.cats=snap.docs.map(d=>({...d.data(),id:d.id})); softRender() }, ()=>softRender());
    db.collection('promos').onSnapshot(snap=>{ done(snap); S.promos=snap.docs.map(d=>({...d.data(),code:d.id})); softRender() }, ()=>softRender());
    db.doc('config/settings').onSnapshot(snap=>{ done(snap); if(snap.exists){ S.settings={...DEFAULT_SETTINGS,...snap.data()}; applySettings() } softRender() }, ()=>softRender());
    if(SH.canAdmin) db.doc('private/costs').onSnapshot(snap=>{ S.costs=snap.exists?{...snap.data()}:{}; softRender() }, ()=>{});
  }catch(e){ softRender() }
}
async function writeDoc(path,data){
  if(typeof CL!=='undefined'&&CL.on) return cloudShopPush(path);
  if(!SH.db){ save(); return true }
  try{ await SH.db.doc(path).set(data); return true }
  catch(e){ toast(e.code==='invalid_argument'?'Modification refusée : réservée à l\'administrateur.':'Enregistrement impossible, réessayez.'); return false }
}
async function deleteDoc(path){ if(typeof CL!=='undefined'&&CL.on) return cloudShopPush(path); if(!SH.db){ save(); return true } try{ await SH.db.doc(path).delete(); return true }catch(e){ toast('Suppression impossible.'); return false } }
const cleanProduct=p=>({name:p.name,cat:p.cat,unit:p.unit==='piece'?'piece':'kg',sub:p.sub||'',origin:p.origin||'',pk:p.pk>0?p.pk:null,pp:p.pp>0?p.pp:null,pw:p.pw>0?Math.round(p.pw):null,img:okImg(p.img)?p.img:null,color:p.color||'#9AA59C',shape:p.shape||'round',visible:p.visible!==false,out:!!p.out,dayMax:p.dayMax>0?Math.round(p.dayMax):null,featured:!!p.featured,tmp:!!p.tmp,order:p.order??999});
/* Photos produits : recadrées en carré, réduites (800 px en ligne, 360 px en démo) et compressées en JPEG */
function squareJpeg(file,size,q){ return new Promise((res,rej)=>{ const u=URL.createObjectURL(file), im=new Image();
  im.onload=()=>{ try{ const s=Math.min(im.naturalWidth,im.naturalHeight), c=document.createElement('canvas'); c.width=c.height=Math.min(size,s); const x=c.getContext('2d');
      x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(im,(im.naturalWidth-s)/2,(im.naturalHeight-s)/2,s,s,0,0,c.width,c.height); URL.revokeObjectURL(u);
      c.toBlob(b=>b?res(b):rej(new Error('blob')),'image/jpeg',q) }catch(e){ URL.revokeObjectURL(u); rej(e) } };
  im.onerror=()=>{ URL.revokeObjectURL(u); rej(new Error('img')) }; im.src=u }) }
const blobToData=b=>new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(b) });
const PHOTO_BUCKET='produits';
async function uploadPhoto(p,file){
  if(!/^image\/(jpeg|png|webp|heic|heif)$/.test(file?.type||'')){ toast('Choisissez une photo JPEG, PNG ou WebP.'); return null }
  if(file.size>15*1024*1024){ toast('Photo trop lourde (15 Mo maximum).'); return null }
  if(typeof CL!=='undefined'&&CL.on){
    if(CL.role!=='admin'){ toast('Réservé à l\'administrateur.'); return null }
    const blob=await squareJpeg(file,800,.82), path=`${p.id}-${Date.now()}.jpg`;
    const {error}=await CL.sb.storage.from(PHOTO_BUCKET).upload(path,blob,{contentType:'image/jpeg',cacheControl:'31536000',upsert:false});
    if(error){ toast(/bucket|not found/i.test(error.message||'')?'Espace photos pas encore créé dans Supabase (fichier 07-photos.sql).':'Envoi de la photo impossible. Vérifiez la connexion et réessayez.'); return null }
    return CL.sb.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
  }
  return blobToData(await squareJpeg(file,360,.75));   // démo : la photo reste dans ce navigateur
}
function removePhoto(url){ try{ if(!url||typeof CL==='undefined'||!CL.on) return; const m=String(url).match(/\/storage\/v1\/object\/public\/produits\/([^?#]+)$/); if(m) CL.sb.storage.from(PHOTO_BUCKET).remove([decodeURIComponent(m[1])]).catch(()=>{}) }catch(e){} }
async function saveProduct(p){ return writeDoc('products/'+p.id,cleanProduct(p)) }
async function saveCat(c){ return writeDoc('categories/'+c.id,{name:c.name,order:c.order??0,active:c.active!==false}) }
async function saveAllCats(){ let ok=true; for(const c of S.cats) ok=(await saveCat(c))&&ok; return ok }
async function saveCosts(){ return writeDoc('private/costs',{...S.costs}) }
async function savePromo(pr){ const {code,...rest}=pr; return writeDoc('promos/'+code,rest) }
async function saveSettings(){ const {open,minOrder,freeFrom,cutoff,capacity,dayCaps,closed,slots,zones,baseFee,perKm,maxFee,origin,feeMode,flatFee}=S.settings; return writeDoc('config/settings',{deliveryDiscounts:cleanDD(S.settings.deliveryDiscounts),open,minOrder,freeFrom,cutoff,capacity,dayCaps:cleanDayCaps(dayCaps),closed:cleanClosed(closed),slots:cleanSlots(slots),zones,baseFee,perKm,maxFee,origin,feeMode,flatFee,baskets:cleanBaskets(S.settings.baskets)}) }

/* ================= OUTILS ================= */
const $=s=>document.querySelector(s);
const eur=c=>(c/100).toLocaleString('fr-FR',{style:'currency',currency:'EUR'});
const kg=g=>g<1000?`${g} g`:`${(g/1000).toLocaleString('fr-FR',{maximumFractionDigits:2})} kg`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const nfw=n=>`${n.toLocaleString('fr-FR')} Fruwie${Math.abs(n)>1?'s':''}`;
const DAYS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const MONTHS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const fmtDate=d=>`${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
const fmtDT=s=>{const d=new Date(s);return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};
const fmtShort=s=>s?s.split('-').reverse().join('/'):'';
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fromIso=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const prod=id=>S.products.find(p=>p.id===id);
const bsk=id=>BASKETS.find(b=>b.id===id);
const acct=id=>S.accounts.find(a=>a.id===id);
const me=()=>acct(S.session);
const cats=()=>S.cats.slice().sort((a,b)=>(a.order??0)-(b.order??0));
const activeCats=()=>cats().filter(c=>c.active!==false);
const catName=id=>S.cats.find(c=>c.id===id)?.name||id;
const catActive=id=>S.cats.some(c=>c.id===id&&c.active!==false);
const catHash=id=>(id==='fruits'||id==='legumes')?'#'+id:'#cat-'+id;
const staffMe=()=>S.staff.find(x=>x.id===S.staffSession);
const isStaffAdmin=()=>staffMe()?.role==='admin';
const bName=b=>`${b.size} panier ${b.cat==='fruits'?'100 % fruits':'fruits et légumes'}`;
const isPiece=p=>!!p&&p.unit==='piece';
const linePrice=(p,q)=>isPiece(p)?p.pk*q:Math.round(p.pk*q/1000);
const stepOf=p=>isPiece(p)?1:STEP;
const defQty=p=>isPiece(p)?1:500;
const unitTxt=p=>isPiece(p)?'pièce':'kg';
const qtyLabel=(p,q)=>isPiece(p)?`${q} pièce${q>1?'s':''}${p.est?` (≈ ${kg(p.pw*q)})`:''}`:kg(q);
const qtyVal=(p,q)=>isPiece(p)?String(q):(q<1000?q+' g':(q/1000).toLocaleString('fr-FR')+' kg');
/* Chaque produit peut se vendre au poids (pk, prix au kilo) et/ou à la pièce (pp, prix par pièce).
   Dans le panier, la clé « id » = au poids, « id@pc » = à la pièce : le client peut prendre les deux. */
const PC='@pc';
const hasKg=p=>!!p&&p.pk>0, fixedPc=p=>!!p&&p.pp>0, weighPc=p=>!!p&&!(p.pp>0)&&p.pk>0&&p.pw>0, hasPc=p=>fixedPc(p)||weighPc(p);
const modesOf=p=>[hasKg(p)&&'kg',hasPc(p)&&'piece'].filter(Boolean);
const keyOf=(id,u)=>u==='piece'?id+PC:id;
const baseId=k=>{k=String(k);return k.endsWith(PC)?k.slice(0,-PC.length):k};
function vprod(p,u){ if(!p) return null; u=u==='piece'?'piece':'kg';
  if(u==='piece'&&weighPc(p)) return {...p,id:keyOf(p.id,u),pid:p.id,unit:u,pk:Math.max(1,Math.round(p.pk*p.pw/1000)),est:true,pkg:p.pk,pw:p.pw};
  const pk=u==='piece'?p.pp:p.pk; if(!(pk>0)) return null; return {...p,id:keyOf(p.id,u),pid:p.id,unit:u,pk} }
const sprod=k=>k==null?null:vprod(prod(baseId(k)),String(k).endsWith(PC)?'piece':'kg');
const defMode=p=>{ const m=modesOf(p); return m.includes(p.unit)?p.unit:(m[0]||'kg') };
const curMode=p=>{ const m=S.mode&&S.mode[p.id]; return modesOf(p).includes(m)?m:defMode(p) };
const modeName=u=>u==='piece'?'À la pièce':'Au poids';
const unitPriceTxt=v=>v.est?`${eur(v.pkg)} / kg`:`${eur(v.pk)} / ${unitTxt(v)}`;
const priceTxt=p=>[...new Set(modesOf(p).map(u=>unitPriceTxt(vprod(p,u))))].join(' · ')||'Prix à venir';
const EST_NOTE='Pesé à la livraison : vous payez le poids réel.';
/* Produits à la pièce pesés à la livraison : le total est une estimation tant que le livreur n'a pas pesé */
const estCart=t=>t.ps.filter(l=>l.p.est).map(l=>l.p.name);
const estOrder=o=>(o.items||[]).filter(it=>it.est&&!(it.wr>0)).map(it=>it.name);
const listFr=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' et '+a[a.length-1];
function estBox(names,small){ if(!names.length) return '';
  return `<p class="msg info est-note" style="margin:0${small?';font-size:.85rem':''}">⚖️ <b>Prix estimé.</b> ${esc(listFr([...new Set(names)]))} ${names.length>1?'sont pesés':'est pesé'} à la livraison : le montant final peut être un peu plus ou un peu moins élevé selon le poids réel.</p>` }
const priceShort=p=>{ const v=vprod(p,defMode(p)); return v?`${eur(v.pk)}<i>/${unitTxt(v)}</i>`:'Prix à venir' };
const cartTxt=p=>modesOf(p).filter(u=>S.cart.p[keyOf(p.id,u)]).map(u=>qtyLabel(vprod(p,u),S.cart.p[keyOf(p.id,u)])).join(' + ');
function modeSwitch(p,cur,act){ const ms=modesOf(p); if(ms.length<2) return '';
  return `<div class="modesw" role="group" aria-label="Acheter ${esc(p.name)} au poids ou à la pièce">${ms.map(u=>`<button type="button" data-act="${act}" data-id="${p.id}" data-m="${u}" aria-pressed="${u===cur}">${modeName(u)}</button>`).join('')}</div>` }
/* Anciennes données : un produit « à la pièce » avait son prix dans pk */
function migrateProducts(){ (S.products||[]).forEach(p=>{
  if(p.pp===undefined){ if(p.unit==='piece'){ p.pp=p.pk??null; p.pk=null } else p.pp=null }
  if(p.pk===undefined) p.pk=null;
  if(p.pw===undefined) p.pw=PW[p.id]??null;
  if(!hasKg(p)&&hasPc(p)&&S.costs&&S.costs[p.id]!=null&&S.costs[p.id+PC]==null){ S.costs[p.id+PC]=S.costs[p.id]; delete S.costs[p.id] } }) }
function migrateCart(c){ if(!c||!c.p) return; for(const [k,q] of Object.entries(c.p)){ if(!k.endsWith(PC)&&q>0&&q<STEP){ delete c.p[k]; c.p[k+PC]=(c.p[k+PC]||0)+q } } }
function migrateAll(){ migrateProducts(); migrateCart(S.cart); Object.values(S.fav||{}).forEach(migrateCart);
  if(S.pick) for(const [k,q] of Object.entries(S.pick)) if(!k.endsWith(PC)&&q<STEP) delete S.pick[k] }
const weightTxt=t=>[t.grams?'≈ '+kg(t.grams):'',t.pieces?`${t.pieces} pièce${t.pieces>1?'s':''}`:''].filter(Boolean).join(' + ')||'—';
/* Quantité tapée au clavier : « 1,5 kg », « 1,5 », « 750 g », « 750 » ou un nombre de pièces */
function parseQty(p,str){
  const s=String(str||'').toLowerCase().replace(/\s/g,'').replace(',','.'), n=parseFloat(s);
  if(isPiece(p)){ const k=Math.floor(n); if(!(k>=1)) return null; return {q:Math.min(99,k),note:k>99?'Maximum 99 pièces par produit':''} }
  if(!(n>0)) return null;
  const g=/kg$/.test(s)?n*1000:/g$/.test(s)?n:(n>20?n:n*1000);   // sans unité : jusqu'à 20 = kilos, au-delà = grammes
  const r=Math.min(50000,Math.max(STEP,Math.round(g/STEP)*STEP));
  return {q:r,note:r!==Math.round(g)?`Arrondi à ${kg(r)} (par tranches de ${STEP} g)`:''};
}
function qtyBox(p,q,{cls='stepper',dec='pdec',inc='pinc',act='qty',idp=''}={}){
  const lbl=isPiece(p)?'1 pièce':STEP+' g';
  return `<div class="${cls}" role="group" aria-label="Quantité de ${esc(p.name)}"><button data-act="${dec}" data-id="${p.id}" aria-label="Moins ${lbl}" ${q<=stepOf(p)?'disabled':''}>−</button><input class="qtyin num" type="text" inputmode="decimal" id="${idp}q-${p.id}" data-act="${act}" data-id="${p.id}" value="${qtyVal(p,q)}" aria-label="Quantité de ${esc(p.name)}, modifiable au clavier"><button data-act="${inc}" data-id="${p.id}" aria-label="Plus ${lbl}">+</button></div>`;
}
/* Limite de commandes : par jour de la semaine (vide = règle générale, 0 = pas de livraison) et jours fermés */
const cleanDayCaps=a=>Array.from({length:7},(_,i)=>{ const v=Array.isArray(a)?a[i]:null; return v===null||v===undefined||v===''||!(+v>=0)?null:Math.floor(+v) });
const cleanClosed=a=>[...new Set((Array.isArray(a)?a:[]).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)))].sort().slice(-60);
function capFor(d){ const k=typeof d==='string'?d:iso(d), day=fromIso(k).getDay(); if((S.settings.closed||[]).includes(k)) return 0;
  const v=(S.settings.dayCaps||[])[day]; return v===null||v===undefined?CAPACITY:+v }
const dayCount=d=>S.orders.filter(o=>o.date===(typeof d==='string'?d:iso(d))&&o.status!=='Annulée'&&o.id!==S.editing).length;
const dayFull=d=>dayCount(d)>=capFor(d);
const openDates=()=>deliveryDates().filter(d=>capFor(d)>0);
/* Créneaux horaires : réglés par l'administrateur (heure de début, de fin, jours, nombre max de commandes) */
/* Stock par jour de livraison : dayMax en grammes (produit vendu au poids) ou en pièces (produit vendu seulement à la pièce) */
const limKg=p=>p.pk>0;
const limTxt=(p,n)=>limKg(p)?kg(n):`${n} pièce${n>1?'s':''}`;
function itemUse(p,it){ if(limKg(p)) return it.unit==='kg'?(+it.q||0):(+it.q||0)*(+(it.pw||p.pw)||0); return it.unit==='piece'?(+it.q||0):0 }
const dayUsed=(p,d)=>S.orders.filter(o=>o.date===d&&o.status!=='Annulée'&&o.id!==S.editing).reduce((s,o)=>s+(o.items||[]).filter(it=>it.id===p.id).reduce((t,it)=>t+itemUse(p,it),0),0);
function stockCheck(items,d){ for(const p of S.products){ if(!(p.dayMax>0)) continue; const need=items.filter(it=>it.id===p.id).reduce((t,it)=>t+itemUse(p,it),0); if(!need) continue;
  const left=Math.max(0,p.dayMax-dayUsed(p,d)); if(need>left) return {ok:false,err:left>0?`${p.name} : il ne reste que ${limTxt(p,left)} pour ce jour. Réduisez la quantité ou choisissez un autre jour.`:`${p.name} : plus disponible pour ce jour. Choisissez un autre jour ou retirez-le du panier.`} } return {ok:true} }
/* Modification d'une commande par le client : jusqu'à minuit la veille de la livraison, sans annulation possible */
const EDIT_OK=['En attente','À préparer'];
const editDeadline=o=>{ const d=fromIso(o.date); d.setHours(0,0,0,0); return d };
const canEdit=o=>!!o&&EDIT_OK.includes(o.status)&&!o.cloudPending&&new Date()<editDeadline(o);
function editUntilTxt(o){ const v=editDeadline(o); v.setDate(v.getDate()-1); const today=iso(new Date()); return iso(v)===today?'ce soir 23\u00a0h\u00a059':`${fmtDate(v)}, 23\u00a0h\u00a059` }
const editingOrder=()=>S.editing?S.orders.find(o=>o.id===S.editing)||null:null;
function checkoutDates(){ const ds=openDates(), eo=editingOrder(); if(eo&&!ds.some(d=>iso(d)===eo.date)){ ds.push(fromIso(eo.date)); ds.sort((a,b)=>a-b) } return ds }
const preDate=ds=>{ const eo=editingOrder(), i=eo?ds.findIndex(d=>iso(d)===eo.date&&!dayFull(d)):-1; return i>=0?i:ds.findIndex(x=>!dayFull(x)) };
function startEdit(o){
  if(!canEdit(o)) return {ok:false,err:'Cette commande ne peut plus être modifiée (modification possible jusqu\'à minuit la veille de la livraison).'};
  S.editing=o.id; S.cart={p:{},b:{}}; const r=reorder(o);
  S.promoApplied=o.promo||''; S.promoInput=o.promo||''; S.fwUse=o.fwUse||0;
  S.addr=o.address; S.cp=o.cp; S.city=o.city; S.notes=o.notes||'';
  const a=acct(o.acc); if(a){ let ad=a.addresses.find(x=>x.address===o.address&&x.cp===o.cp); if(!ad){ ad={id:'ad'+Date.now().toString(36),address:o.address,cp:o.cp,city:o.city,notes:o.notes||''}; a.addresses.push(ad) } S.apAddr=ad.id }
  return {ok:true,skip:r.skip||[]} }
function stopEdit(){ S.editing=null; S.cart={p:{},b:{}}; S.promoApplied=''; S.promoInput=''; S.fwUse=0; S.addr=null; S.notes=null }
/* Remplace la commande o par une nouvelle version (mêmes vérifications qu'une nouvelle commande) */
function editOrder(o,params){
  if(!canEdit(o)) return {ok:false,err:'Trop tard : une commande se modifie jusqu\'à minuit la veille de la livraison.'};
  const snap=JSON.stringify(S), keep={id:o.id,rid:o.rid,created:o.created,status:o.status,log:o.log||[]}, seq=S.seq;
  undoLocalOrder(o);
  const r=createOrder(params); if(!r.ok){ S=JSON.parse(snap); return r }
  const n=r.order; S.seq=seq;
  S.notifs=S.notifs.filter(x=>!String(x.text||'').includes(n.id));
  S.ledger.forEach(t=>{ if(t.order===n.id){ t.order=keep.id; t.reason=String(t.reason||'').split(n.id).join(keep.id); if(t.key) t.key=t.key.split(n.id).join(keep.id) } });
  const now=new Date().toISOString();
  Object.assign(n,{id:keep.id,created:keep.created,status:keep.status,modified:now,log:[...keep.log,{at:now,by:'Client',text:'Commande modifiée par le client'}]}); if(keep.rid) n.rid=keep.rid; else delete n.rid;
  notify(n.acc,`Commande ${n.id} modifiée. Livraison ${whenTxt(n)}.`);
  return {ok:true,order:n,snap} }
async function cloudModify(o){
  try{ const {data,error}=await CL.sb.rpc('modify_order',{oid:o.rid,p:orderRequest(o)});
    if(error&&(error.code==='PGRST202'||error.code==='42883')) return {ok:false,err:'La modification de commande n\'est pas encore activée. Contactez FRUWA.'};
    if(error) throw error;
    Object.assign(o,data.data); o.rid=Number(data.id); o.id='F-'+(1000+Number(data.id)); CL.sent[o.rid]=JSON.stringify(o); pushCall({action:'modified',order_id:o.rid}); return {ok:true} }
  catch(e){ return {ok:false,err:isNetErr(e)?'Pas de connexion : la modification n\'a pas été enregistrée. Réessayez.':e?.code==='P0001'?e.message:cloudErr(e)} } }
/* Nouvelle commande ou modification, en local puis en ligne */
async function submitOrder(params){
  if(!S.editing){ const r=createOrder(params); if(!r.ok) return r;
    if(typeof CL!=='undefined'&&CL.on){ const ci=await cloudInsert(r.order); if(ci&&ci.rejected) return {ok:false,err:ci.rejected}; if(!ci) r.offline=true } return r }
  const o=editingOrder(); if(!o){ stopEdit(); return {ok:false,err:'Commande introuvable.'} }
  const e=editOrder(o,params); if(!e.ok) return e;
  if(typeof CL!=='undefined'&&CL.on&&e.order.rid){ const c=await cloudModify(e.order); if(!c.ok){ S=JSON.parse(e.snap); save(); return c } }
  S.editing=null; e.edited=true; return e }
function editBanner(app){ const eo=editingOrder(); if(!eo) return '';
  return `<div class="msg info edit-note" style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center"><span>✏️ Vous modifiez la commande <b>${esc(eo.id)}</b> (possible jusqu'à ${editUntilTxt(eo)}). Elle ne peut pas être annulée.</span><button class="${app?'ap-btn ghost':'btn ghost sm'}" type="button" data-act="editStop">Ne pas modifier</button></div>` }
const editBtn=(o,app)=>canEdit(o)?`<div class="edit-row"><button class="${app?'ap-btn ghost':'btn ghost sm'}" data-act="editOrder" data-id="${esc(o.id)}">✏️ Modifier ma commande</button><span class="small muted">Modifiable jusqu'à ${editUntilTxt(o)}</span></div>`:'';
const WD=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
const HM=/^([01]\d|2[0-3]):[0-5]\d$/;
const cleanSlots=a=>(Array.isArray(a)?a:[]).filter(x=>x&&HM.test(x.from)&&HM.test(x.to)&&x.from<x.to).slice(0,20)
  .map(x=>({from:x.from,to:x.to,days:[...new Set((Array.isArray(x.days)?x.days:[]).map(Number).filter(n=>n>=0&&n<=6))].sort(),cap:x.cap===null||x.cap===undefined||x.cap===''||!(+x.cap>=1)?null:Math.floor(+x.cap)}))
  .sort((a,b)=>a.from.localeCompare(b.from)||a.to.localeCompare(b.to));
const slotKey=x=>x.from+'-'+x.to;
const hTxt=t=>{ const [h,m]=t.split(':'); return `${+h} h${m!=='00'?' '+m:''}` };
const slotTxt=k=>{ const [a,b]=String(k||'').split('-'); return a&&b?`${hTxt(a)} – ${hTxt(b)}`:'' };
const slotsFor=d=>{ const k=typeof d==='string'?d:iso(d), w=fromIso(k).getDay(); return cleanSlots(S.settings.slots).filter(x=>!x.days.length||x.days.includes(w)) };
const slotCount=(d,k)=>S.orders.filter(o=>o.date===d&&o.slot===k&&o.status!=='Annulée'&&o.id!==S.editing).length;
const slotFull=(d,x)=>x.cap!=null&&slotCount(d,slotKey(x))>=x.cap;
const whenTxt=o=>`${fmtDate(fromIso(o.date))}${o.slot?', '+slotTxt(o.slot):''}`;
function slotPicker(d,app){ const xs=slotsFor(d); if(!xs.length) return '';
  const eo=editingOrder(), want=eo&&eo.date===d?xs.findIndex(x=>slotKey(x)===eo.slot&&!slotFull(d,x)):-1, first=want>=0?want:xs.findIndex(x=>!slotFull(d,x));
  if(first<0) return `<p class="msg ko" style="margin:0">Tous les créneaux de ce jour sont complets : choisissez un autre jour.</p>`;
  const items=xs.map((x,i)=>{ const full=slotFull(d,x), v=esc(slotKey(x));
    return app?`<label><input type="radio" name="slot" value="${v}" ${i===first?'checked':''} ${full?'disabled':''}><span>${slotTxt(slotKey(x))}${full?' · complet':''}</span></label>`
      :`<label class="choice"><input type="radio" name="slot" value="${v}" ${i===first?'checked':''} ${full?'disabled':''}><span><b>${slotTxt(slotKey(x))}</b>${full?'<small>Complet</small>':''}</span></label>` }).join('');
  return app?`<b style="font-size:.95rem">Créneau horaire</b><div class="ap-chipsel">${items}</div>`:`<b>Créneau horaire</b><div class="choices" role="radiogroup" aria-label="Créneau horaire">${items}</div>` }
function slotCheck(d,k){ const xs=slotsFor(d); if(!xs.length) return {ok:true,slot:''};
  const x=xs.find(y=>slotKey(y)===k); if(!x) return {ok:false,err:'Choisissez un créneau horaire.'};
  if(slotFull(d,x)) return {ok:false,err:'Ce créneau est complet. Choisissez-en un autre.'}; return {ok:true,slot:k} }
function deliveryDates(){ const now=new Date(); const d=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12); d.setDate(d.getDate()+(now.getHours()<CUTOFF_H?1:2)); return Array.from({length:6},(_,i)=>{const x=new Date(d);x.setDate(d.getDate()+i);return x}) }
function toast(t){ const el=$('#toast'); el.textContent=t; el.hidden=false; clearTimeout(toast.t); toast.t=setTimeout(()=>el.hidden=true,2600) }
function zonesFor(cp){ return ZONES.filter(([,cps])=>cps.includes(cp)).map(([n])=>n) }
async function hashPw(pw){ const data=new TextEncoder().encode('fruwa:'+pw); try{ const h=await crypto.subtle.digest('SHA-256',data); return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('') }catch(e){ let h=0; for(const c of data) h=(h*31+c)|0; return 'x'+h } }

function linesFrom(c){
  const ps=Object.entries(c.p||{}).filter(([id,g])=>g>0&&sprod(id)&&sprod(id).visible!==false).map(([id,g])=>({p:sprod(id),g,c:linePrice(sprod(id),g)}));
  const bs=Object.entries(c.b||{}).filter(([id,q])=>q>0&&bsk(id)&&bsk(id).visible!==false).map(([id,q])=>({b:bsk(id),q,c:bsk(id).pc*q}));
  return {ps,bs,sub:ps.reduce((s,l)=>s+l.c,0)+bs.reduce((s,l)=>s+l.c,0),grams:ps.filter(l=>!isPiece(l.p)).reduce((s,l)=>s+l.g,0)+bs.reduce((s,l)=>s+l.b.kg*1000*l.q,0),pieces:ps.filter(l=>isPiece(l.p)).reduce((s,l)=>s+l.g,0),count:ps.length+bs.reduce((s,l)=>s+l.q,0)};
}
const totals=()=>linesFrom(S.cart);

/* ================= MOTEUR FRUWIES (sur le serveur dans le vrai site) ================= */
function balance(accId){ return S.ledger.filter(t=>t.acc===accId).reduce((s,t)=>s+t.delta,0) }
function earnedTotal(accId){ return S.ledger.filter(t=>t.acc===accId&&t.delta>0&&t.type!==T.CANCEL).reduce((s,t)=>s+t.delta,0) }
function usedTotal(accId){ return S.ledger.filter(t=>t.acc===accId&&t.type===T.USE).reduce((s,t)=>s-t.delta,0) - S.ledger.filter(t=>t.acc===accId&&t.type===T.CANCEL).reduce((s,t)=>s+t.delta,0) }
function addTx({acc,type,delta,order=null,reason,by='Système',key=null}){
  if(key && S.ledger.some(t=>t.key===key)) return null;
  const tx={id:'TX-'+String(S.txseq++).padStart(5,'0'),date:new Date().toISOString(),acc,type,delta,order,reason,by,key,after:balance(acc)+delta};
  S.ledger.push(tx); return tx;
}
function notify(acc,text){ S.notifs.push({acc,text,date:new Date().toISOString(),seen:false}) }
const fwFromCents=c=>Math.ceil(Math.max(0,c)/100)*FW.PER_EURO;   // arrondi à l'euro supérieur : 12,80 € -> 13
const valueOf=n=>Math.floor(n/FW.BLOCK)*FW.BLOCK_VALUE;
const activeOrders=accId=>S.orders.filter(o=>o.acc===accId&&o.status!=='Annulée'&&o.id!==S.editing);
function welcomeEligible(a){ return !!a && !!a.referredBy && !a.welcomeUsed && activeOrders(a.id).length===0 }
function paidProducts(o){ return o.sub-o.welcome-(o.promoDisc||0)-o.fwDisc-(o.ddDisc||0) }
function maxUsable(accId,base){ const eo=editingOrder(), back=eo&&eo.acc===accId?(eo.fwUse||0):0; const blocks=Math.min(Math.floor(Math.max(0,balance(accId)+back)/FW.BLOCK),Math.floor(Math.max(0,base)/FW.BLOCK_VALUE)); return Math.max(0,blocks)*FW.BLOCK }

/* ================= CODES PROMO ================= */
const findPromo=code=>S.promos.find(p=>p.code===String(code||'').trim().toUpperCase());
const promoUses=(code,accId)=>S.orders.filter(o=>o.promo===code&&o.status!=='Annulée'&&o.id!==S.editing&&(!accId||o.acc===accId)).length;
function promoLabel(p){ return p.type==='percent'?`−${p.value} %`:p.type==='amount'?`−${eur(p.value)}`:'Livraison offerte' }
function evalPromo(code,accId,sub,welcome){
  const p=findPromo(code); if(!p) return {ok:false,err:'Ce code promo n\'existe pas.'};
  if(!p.active) return {ok:false,err:'Ce code promo n\'est pas actif.'};
  const today=iso(new Date());
  if(p.start && today<p.start) return {ok:false,err:`Ce code est valable à partir du ${fmtShort(p.start)}.`};
  if(p.end && today>p.end) return {ok:false,err:'Ce code promo a expiré.'};
  if(p.min && sub<p.min) return {ok:false,err:`Ce code demande au moins ${eur(p.min)} de produits.`};
  if(p.maxUses && promoUses(p.code)>=p.maxUses) return {ok:false,err:'Ce code a atteint son nombre maximum d\'utilisations.'};
  if(accId && p.perClient && promoUses(p.code,accId)>=p.perClient) return {ok:false,err:'Vous avez déjà utilisé ce code.'};
  if(p.firstOrder && accId && activeOrders(accId).length) return {ok:false,err:'Ce code est réservé à la première commande.'};
  if(!p.cumul && welcome) return {ok:false,err:'Ce code n\'est pas cumulable avec la réduction de bienvenue.'};
  let disc=0, freeShip=false;
  if(p.type==='percent') disc=Math.round(sub*p.value/100); else if(p.type==='amount') disc=p.value; else freeShip=true;
  disc=Math.max(0,Math.min(disc,sub-welcome));
  return {ok:true,promo:p,disc,freeShip};
}
/* ================= FRAIS DE LIVRAISON (réglables dans l'administration) =================
   Tarif fixe de la commune s'il existe, sinon : prix de base + prix au km x distance routière (aller simple).
   Sans tarif fixe ni distance renseignée : « à confirmer » (on n'invente jamais de tarif). */
const zoneOf=city=>S.settings.zones.find(z=>z.name===city);
const isSet=v=>v!==null&&v!==undefined&&v!=='';
function deliveryFee(city,sub,freeShip){
  if(freeBy(sub)||freeShip) return 0;
  const z=zoneOf(city); if(!z) return null;
  let f=null;
  if(isSet(z.fee)) f=+z.fee;
  else if(S.settings.feeMode==='flat') f=isSet(S.settings.flatFee)?+S.settings.flatFee:null;
  else if(isSet(z.km)) f=Math.round(S.settings.baseFee+S.settings.perKm*z.km);
  if(f!=null && S.settings.maxFee>0) f=Math.min(f,S.settings.maxFee);
  return f;
}
function tarifText(){ const s=S.settings; if(s.feeMode==='flat') return isSet(s.flatFee)?`Livraison : ${eur(s.flatFee)} partout`:'Frais de livraison à confirmer'; return `Livraison : ${eur(s.baseFee)} + ${eur(s.perKm)} par km de route depuis ${esc(s.origin)}${s.maxFee>0?`, ${eur(s.maxFee)} maximum`:''} (ou tarif fixe selon la commune)` }
/* Calcul complet d'une commande (le même pour le site et l'application) */
function pricing(accId,t,{promoCode='',fwUse=0}={}){
  const a=acct(accId);
  const welcome=welcomeEligible(a)?Math.min(FW.WELCOME,t.sub):0;
  let pr=null, promoErr='';
  if(promoCode){ const r=evalPromo(promoCode,accId,t.sub,welcome); if(r.ok) pr=r; else promoErr=r.err }
  const promoDisc=pr?pr.disc:0;
  const fwAllowed=!pr || pr.promo.cumul;
  const max=accId&&fwAllowed?maxUsable(accId,t.sub-welcome-promoDisc):0;
  const fw=Math.min(fwUse||0,max);
  const fwDisc=fw/FW.BLOCK*FW.BLOCK_VALUE;
  const free=freeBy(t.sub) || !!pr?.freeShip;
  const after=t.sub-welcome-promoDisc-fwDisc;
  return {welcome,promo:pr,promoErr,promoDisc,fwAllowed,max,fw,fwDisc,free,after};
}

function applyReferralCode(accId,code){
  const a=acct(accId), c=(code||'').trim().toUpperCase();
  if(!c) return {ok:false,err:'Entrez un code de parrainage.'};
  if(a.referredBy) return {ok:false,err:'Un code de parrainage est déjà associé à votre compte.'};
  if(activeOrders(accId).length) return {ok:false,err:'Le code de parrainage s\'utilise uniquement à la première commande.'};
  const p=S.accounts.find(x=>x.code===c);
  if(!p) return {ok:false,err:'Ce code de parrainage n\'existe pas. (Pour un code promo, utilisez le champ « Code promo ».)'};
  if(p.id===accId) return {ok:false,err:'Vous ne pouvez pas utiliser votre propre code.'};
  a.referredBy=p.id; return {ok:true};
}

const REPL=['Remplacer par un produit proche','Ne pas remplacer','M\'appeler avant de remplacer'];
function createOrder({accId,cart,date,slot='',address='',city='',cp='',phone='',pay='Espèces',fwUse=0,promoCode='',fee=null,source='site',notes='',repl=REPL[2]}){
  const a=acct(accId); if(!a) return {ok:false,err:'Connectez-vous pour commander.'};
  if(String(phone||a.phone||'').replace(/\D/g,'').length<10) return {ok:false,err:'Ajoutez votre numéro de téléphone (Compte › Mes informations) : le livreur doit pouvoir vous appeler.'};
  if(!S.settings.open) return {ok:false,err:'Les commandes sont fermées pour le moment.'};
  const t=linesFrom(cart);
  if(!t.count) return {ok:false,err:'Panier vide.'};
  const outs=t.ps.filter(l=>l.p.out).map(l=>l.p.name); if(outs.length) return {ok:false,err:`${outs.join(', ')} : épuisé pour le moment. Retirez-le du panier pour commander.`};
  if(t.sub<MIN_ORDER) return {ok:false,err:`Minimum ${eur(MIN_ORDER)} de produits.`};
  if(capFor(date)<=0) return {ok:false,err:'Pas de livraison ce jour-là. Choisissez un autre jour.'};
  if(dayFull(date)) return {ok:false,err:'Ce jour est complet.'};
  const sc=slotCheck(date,slot); if(!sc.ok) return sc;
  fwUse=Math.floor(+fwUse||0);
  if(fwUse<0||fwUse%FW.BLOCK) return {ok:false,err:'Les Fruwies s\'utilisent par tranches de 100.'};
  if(fwUse>balance(accId)) return {ok:false,err:'Solde de Fruwies insuffisant.'};
  const pz=pricing(accId,t,{promoCode,fwUse:Infinity});
  if(promoCode && !pz.promo) return {ok:false,err:pz.promoErr};
  if(fwUse && !pz.fwAllowed) return {ok:false,err:'Ce code promo n\'est pas cumulable avec les Fruwies.'};
  const fwDisc=fwUse/FW.BLOCK*FW.BLOCK_VALUE;
  if(fwDisc>t.sub-pz.welcome-pz.promoDisc) return {ok:false,err:'La réduction ne peut pas dépasser le montant des produits.'};
  const feeCalc=deliveryFee(city,t.sub,!!pz.promo?.freeShip);
  const o={id:'F-'+(S.seq++),acc:accId,created:new Date().toISOString(),date,slot:sc.slot,address,city,cp,phone,pay,source,
    lines:t.ps.map(l=>({label:`${l.p.name} · ${qtyLabel(l.p,l.g)}${l.p.est?', pesé à la livraison':''}`,c:l.c})).concat(t.bs.map(l=>({label:`${l.q} × ${bName(l.b)}`,c:l.c}))),
    sub:t.sub,grams:t.grams,welcome:pz.welcome,promo:pz.promo?pz.promo.promo.code:'',promoPct:pz.promo&&pz.promo.promo.type==='percent'?pz.promo.promo.value:0,promoDisc:pz.promoDisc,freeShip:!!pz.promo?.freeShip,
    fwUse,fwDisc,fee:feeCalc,refunded:0,status:'En attente',payment:'En attente',first:activeOrders(accId).length===0,
    items:t.ps.map(l=>({id:l.p.pid,name:l.p.name,unit:l.p.unit==='piece'?'piece':'kg',q:l.g,c:l.c,...(l.p.est?{est:true,pkg:l.p.pkg,pw:l.p.pw}:{})})),baskets:t.bs.map(l=>({id:l.b.id,q:l.q})),
    notes:String(notes||'').trim().slice(0,200),repl:REPL.includes(repl)?repl:REPL[2],email:a.email};
  const sk=stockCheck(o.items,date); if(!sk.ok){ S.seq--; return sk }
  S.orders.push(o);
  if(!(typeof CL!=='undefined'&&CL.on)) (S.dcodes||(S.dcodes={}))[o.id]=String(Math.floor(Math.random()*10000)).padStart(4,'0');
  if(o.welcome) a.welcomeUsed=true;
  if(fwUse){ addTx({acc:accId,type:T.USE,delta:-fwUse,order:o.id,reason:`Réduction de ${eur(fwDisc)} sur la commande ${o.id}`,key:'use:'+o.id});
    notify(accId,`Vous avez utilisé ${nfw(fwUse)} : ${eur(fwDisc)} de réduction sur la commande ${o.id}.`) }
  notify(accId,`Commande ${o.id} confirmée. Livraison ${fmtDate(fromIso(date))}. Un e-mail de confirmation vous a été envoyé.`);
  return {ok:true,order:o};
}
function settle(o){
  if(o.status!=='Livrée' || o.payment!=='Confirmé') return;
  const n=fwFromCents(paidProducts(o)-o.refunded);
  const tx=addTx({acc:o.acc,type:T.EARN,delta:n,order:o.id,reason:`Commande ${o.id} livrée et payée (${eur(paidProducts(o))} de produits)`,key:'earn:'+o.id});
  if(tx && n>0) notify(o.acc,`Félicitations ! Votre commande ${o.id} vient de vous rapporter ${nfw(n)}. Merci de votre fidélité !`);
  const f=acct(o.acc);
  if(o.first && f.referredBy){
    const r=addTx({acc:f.referredBy,type:T.REF,delta:FW.REF_REWARD,order:o.id,reason:`Première commande de ${f.name} livrée et payée`,key:'ref:'+f.id});
    if(r) notify(f.referredBy,`Merci ! Votre filleul ${f.name} a reçu sa première commande : vous gagnez ${nfw(FW.REF_REWARD)}.`);
  }
}
function setStatus(o,status){
  if(o.status==='Annulée') return {ok:false,err:'Commande annulée.'};
  if(o.status==='Livrée' && status!=='Livrée') return {ok:false,err:'Commande déjà livrée : utilisez un remboursement.'};
  if(status==='Annulée') return cancelOrder(o);
  if(status!==o.status && status!=='Livrée') notify(o.acc,`Votre commande ${o.id} : ${status.toLowerCase()}.`);
  o.status=status; settle(o); return {ok:true};
}
/* Pesée à la livraison : poids réel (g) des produits à la pièce pesés → nouveau prix, nouveau total */
const needsWeigh=o=>(o.items||[]).some(it=>it.est&&!(it.wr>0));
function weighOrder(o,weights){
  if(!o.items) return {ok:false,err:'Commande sans détail.'};
  let delta=0;
  o.items.forEach((it,i)=>{ if(!it.est) return; const w=Math.round(+weights[i]); if(!(w>0)) return;
    const c=Math.round(it.pkg*w/1000); delta+=c-it.c; it.c=c; it.wr=w;
    if(o.lines[i]) o.lines[i]={label:`${it.name} · ${it.q} pièce${it.q>1?'s':''}, ${kg(w)} pesé${it.q>1?'s':''}`,c} });
  o.sub+=delta;
  o.welcome=Math.min(o.welcome||0,o.sub);
  if(o.promoPct) o.promoDisc=Math.round(o.sub*o.promoPct/100);
  o.promoDisc=Math.max(0,Math.min(o.promoDisc||0,o.sub-o.welcome));
  o.fwDisc=Math.max(0,Math.min(o.fwDisc||0,o.sub-o.welcome-o.promoDisc));
  return {ok:true,delta};
}
function setPayment(o,p){ if(o.status==='Annulée') return {ok:false,err:'Commande annulée.'}; o.payment=p; settle(o); return {ok:true} }
function cancelOrder(o){
  if(o.status==='Livrée') return {ok:false,err:'Commande déjà livrée : utilisez un remboursement.'};
  if(o.status==='Annulée') return {ok:false,err:'Déjà annulée.'};
  o.status='Annulée';
  if(o.fwUse) addTx({acc:o.acc,type:T.CANCEL,delta:o.fwUse,order:o.id,reason:`Fruwies rendus : commande ${o.id} annulée avant livraison`,key:'cancel:'+o.id});
  if(o.welcome) acct(o.acc).welcomeUsed=false;
  if(o.first){ const next=S.orders.find(x=>x.acc===o.acc&&x.status!=='Annulée'); if(next) next.first=true }
  notify(o.acc,`Votre commande ${o.id} a été annulée.`);
  return {ok:true};
}
function refundOrder(o,cents){
  cents=Math.round(cents);
  if(o.status!=='Livrée') return {ok:false,err:'Seule une commande livrée peut être remboursée.'};
  if(!(cents>0) || cents>paidProducts(o)-o.refunded) return {ok:false,err:`Montant invalide (maximum ${eur(paidProducts(o)-o.refunded)}).`};
  o.refunded+=cents; (o.refunds||(o.refunds=[])).push({at:new Date().toISOString(),c:cents});
  if(S.ledger.some(t=>t.key==='earn:'+o.id)){
    const target=fwFromCents(paidProducts(o)-o.refunded);
    const current=S.ledger.filter(t=>t.acc===o.acc&&t.order===o.id&&(t.type===T.EARN||t.type===T.REFUND)).reduce((s,t)=>s+t.delta,0);
    if(target!==current) addTx({acc:o.acc,type:T.REFUND,delta:target-current,order:o.id,reason:`Remboursement de ${eur(cents)} sur la commande ${o.id}`,key:`refund:${o.id}:${o.refunded}`});
  }
  return {ok:true};
}
function adminAdjust(accId,delta,reason){
  delta=Math.trunc(+delta);
  if(!delta) return {ok:false,err:'Indiquez un nombre de Fruwies différent de 0.'};
  if(!reason||!reason.trim()) return {ok:false,err:'Le motif est obligatoire.'};
  if(delta<0 && balance(accId)+delta<0) return {ok:false,err:'Retrait impossible : le solde deviendrait négatif.'};
  addTx({acc:accId,type:T.ADMIN,delta,reason:reason.trim(),by:ADMIN_NAME});
  notify(accId, delta>0?`FRUWA vous a ajouté ${nfw(delta)} (${reason.trim()}).`:`Correction de votre solde : ${nfw(delta)} (${reason.trim()}).`);
  return {ok:true};
}
function unusual(){
  const out=[];
  S.accounts.forEach(a=>{ const b=balance(a.id); if(b<0) out.push(`${a.name} : solde négatif (${nfw(b)}) après un remboursement.`) });
  S.ledger.filter(t=>t.type===T.ADMIN&&Math.abs(t.delta)>=200).forEach(t=>out.push(`${t.id} : correction manuelle importante (${nfw(t.delta)}) pour ${acct(t.acc)?.name}.`));
  S.accounts.filter(a=>a.referredBy).forEach(a=>{ const p=acct(a.referredBy); if(p && (p.phone.replace(/\D/g,'')===a.phone.replace(/\D/g,'') || p.email===a.email)) out.push(`${a.name} et son parrain ${p.name} ont le même téléphone ou e-mail : possible faux compte.`) });
  return [...new Set(out)];
}
function checkConsistency(){ const run={}; for(const t of S.ledger){ run[t.acc]=(run[t.acc]||0)+t.delta; if(run[t.acc]!==t.after) return false } return true }
function genCode(){ const ch='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c; do{ c='FRUWA-'+Array.from({length:4},()=>ch[Math.floor(Math.random()*ch.length)]).join('') }while(S.accounts.some(a=>a.code===c)); return c }

/* ================= COMPTES ================= */
async function signup({name,email,phone,pw,code}){
  name=(name||'').trim(); email=(email||'').trim().toLowerCase(); phone=(phone||'').trim();
  if(!name) return {ok:false,err:'Indiquez votre nom.'};
  if(!/^\S+@\S+\.\S+$/.test(email)) return {ok:false,err:'Indiquez un e-mail valide.'};
  if(phone.replace(/\D/g,'').length<10) return {ok:false,err:'Indiquez un numéro de téléphone valide.'};
  if((pw||'').length<8) return {ok:false,err:'Le mot de passe doit faire au moins 8 caractères.'};
  if(typeof CL!=='undefined'&&CL.on){
    let parrain=null; const rc=(code||'').trim().toUpperCase();
    if(rc){ try{ const {data:pid,error:pe}=await CL.sb.rpc('referrer_of',{c:rc}); if(pe) throw pe; parrain=pid }catch(e){ return {ok:false,err:cloudErr(e)} }
      if(!parrain) return {ok:false,err:'Ce code de parrainage n\'existe pas.'} }
    const {data,error}=await CL.sb.auth.signUp({email,password:pw,options:{data:parrain?{name,phone,ref:rc,referredBy:parrain}:{name,phone}}}); if(error) return {ok:false,err:cloudErr(error)};
    if(!data.session) return {ok:false,err:'Compte créé ! Ouvrez l\'e-mail de confirmation reçu, puis connectez-vous.'};
    try{ await CL.sb.from('profiles').upsert({id:data.user.id,name,phone,data:parrain?{ref:rc,referredBy:parrain}:{}}) }catch(e){}
    await cloudAttach(data.user); pushCall({action:'signup'}); notify(data.user.id,'Bienvenue chez FRUWA ! Votre compte FRUWIES est ouvert.'); return {ok:true};
  }
  if(S.accounts.some(a=>a.email===email)) return {ok:false,err:'Un compte existe déjà avec cet e-mail. Connectez-vous.'};
  if(code && !S.accounts.some(a=>a.code===code.trim().toUpperCase())) return {ok:false,err:'Ce code de parrainage n\'existe pas.'};
  const a={id:'a'+Date.now().toString(36),name,email,phone,pw:await hashPw(pw),code:genCode(),referredBy:null,welcomeUsed:false,addresses:[],created:iso(new Date())};
  S.accounts.push(a); if(code) applyReferralCode(a.id,code);
  S.session=a.id; notify(a.id,'Bienvenue chez FRUWA ! Votre compte FRUWIES est ouvert.'); return {ok:true};
}
const LOGIN_TRY={n:0,until:0};
function loginWait(){ const s=Math.ceil((LOGIN_TRY.until-Date.now())/1000); return s>0?`Trop d'essais. Réessayez dans ${s} seconde${s>1?'s':''}.`:'' }
function loginFailed(r){ if(r&&!r.ok){ LOGIN_TRY.n++; if(LOGIN_TRY.n>=3) LOGIN_TRY.until=Date.now()+Math.min(300,5*2**(LOGIN_TRY.n-3))*1000 } else if(r&&r.ok) LOGIN_TRY.n=0; return r }
async function login(args){ const w=loginWait(); if(w) return {ok:false,err:w}; return loginFailed(await loginOnce(args)) }
async function loginOnce({email,pw}){
  if(typeof CL!=='undefined'&&CL.on){
    const {data,error}=await CL.sb.auth.signInWithPassword({email:(email||'').trim().toLowerCase(),password:pw||''}); if(error) return {ok:false,err:cloudErr(error)};
    await cloudAttach(data.user); S.fwUse=0; S.promoApplied='';
    if(!CL.profData.signupNotified) pushCall({action:'signup'});   // compte confirmé par e-mail : l'équipe est prévenue à la 1re connexion (le serveur ne le fait qu'une fois, et seulement pour un compte récent)
    return {ok:true};
  }
  const a=S.accounts.find(x=>x.email===(email||'').trim().toLowerCase());
  if(!a || a.pw!==await hashPw(pw||'')) return {ok:false,err:'E-mail ou mot de passe incorrect.'};
  S.session=a.id; S.fwUse=0; S.promoApplied=''; return {ok:true};
}
function logout(){ S.session=null; S.fwUse=0; S.promoApplied=''; S.promoInput='';
  if(typeof CL!=='undefined'&&CL.on){ const sb=CL.sb, tok=S.pushTok; S.pushTok=null; S.pushNat=null; (async()=>{ try{ const reg=await navigator.serviceWorker?.getRegistration(); const su=await reg?.pushManager?.getSubscription(); if(su) await sb.from('push_subs').delete().eq('endpoint',su.endpoint) }catch(e){} try{ if(tok) await sb.from('push_native').delete().eq('token',tok) }catch(e){} try{ await sb.auth.signOut() }catch(e){} })(); CL.user=null; CL.role=null; CL.profData=null; CL.sent={}; S.staffSession=null; S.orders=[] } }
/* Suppression du compte : les données personnelles sont effacées. Les commandes restent (obligation comptable), sans nom ni coordonnées. */
function deleteAccount(accId,doneOnServer){
  const a=acct(accId); if(!a||a.deleted) return {ok:false,err:'Compte introuvable.'};
  if(!doneOnServer&&S.orders.some(o=>o.acc===accId&&o.status!=='Annulée'&&!(o.status==='Livrée'&&o.payment==='Confirmé'))) return {ok:false,err:'Vous avez une commande en cours : attendez sa livraison (ou annulez-la) avant de supprimer votre compte.'};
  Object.assign(a,{name:'Compte supprimé',email:'',phone:'',pw:null,addresses:[],code:null,deleted:true,deletedAt:new Date().toISOString()});
  S.orders.filter(o=>o.acc===accId).forEach(o=>{ o.address='';o.phone='';o.notes='';o.email='';if(o.review) o.review.text='' });
  delete S.fav[accId]; S.notifs=S.notifs.filter(n=>n.acc!==accId); logout(); return {ok:true};
}
/* Recommander : remet dans le panier les produits d'une ancienne commande (s'ils sont encore disponibles) */
function reorder(o){
  if(!o?.items) return {ok:false,err:'Cette commande ne peut pas être recommandée.'};
  const skip=[]; let n=0;
  o.items.forEach(it=>{ const p=sprod(keyOf(it.id,it.unit)); if(!p||p.visible===false||!catActive(p.cat)||p.out){ skip.push(it.name); return } S.cart.p[p.id]=it.q; n++ });
  (o.baskets||[]).forEach(b=>{ if(bsk(b.id)&&bsk(b.id).visible!==false){ S.cart.b[b.id]=b.q; n++ } });
  return {ok:true,n,skip};
}
function rateOrder(o,stars,text){
  if(!o||o.status!=='Livrée') return {ok:false,err:'Vous pourrez donner votre avis après la livraison.'};
  stars=Math.round(+stars); if(!(stars>=1&&stars<=5)) return {ok:false,err:'Choisissez de 1 à 5 étoiles.'};
  o.review={stars,text:String(text??o.review?.text??'').trim().slice(0,300),at:new Date().toISOString()}; return {ok:true};
}
const starsHTML=(o,act='rate')=>`<span class="stars" role="group" aria-label="Note">${[1,2,3,4,5].map(n=>`<button type="button" class="${o.review&&o.review.stars>=n?'on':''}" data-act="${act}" data-id="${esc(o.id)}" data-n="${n}" aria-label="${n} étoile${n>1?'s':''}">★</button>`).join('')}</span>`;
function reviewBox(o){ const d=(S.rvDraft||{})[o.id];
  if(o.review && !d) return `<div class="rvbox">${starsHTML(o)}${o.review.text?`<p class="small" style="margin:2px 0 0">« ${esc(o.review.text)} »</p>`:''}<span class="small muted">Avis envoyé ✓ · touchez les étoiles pour le modifier</span></div>`;
  const st=d?.stars||0, fake={review:st?{stars:st}:null};
  return `<div class="rvbox" style="display:grid;gap:8px">${starsHTML({...o,review:fake.review})}
    <textarea id="rvt-${esc(o.id)}" maxlength="300" rows="2" placeholder="Ajouter un commentaire (facultatif)" aria-label="Commentaire" style="width:100%;padding:8px 10px;border-radius:12px;border:1.5px solid var(--line);font:inherit;resize:vertical">${esc(d?.text??o.review?.text??'')}</textarea>
    <button type="button" class="ap-btn green" data-act="rv-send" data-id="${esc(o.id)}" ${st?'':'disabled'} style="justify-self:start;padding:10px 18px">${st?'Confirmer':'Choisissez une note'}</button></div>` }
function mailHTML(o){ const d=amountDue(o);
  return `<div class="mail"><div class="mh">FRUWA · Commande ${esc(o.id)} confirmée</div><div class="mb">
    <span class="small muted">À : ${esc(o.email||me()?.email||'')} · Objet : Votre commande FRUWA ${esc(o.id)}</span>
    <p>Bonjour ${esc((acct(o.acc)?.name||'').split(' ')[0])},</p><p>Merci pour votre commande ! Elle sera livrée <b>${whenTxt(o)}</b> à ${esc(o.address)}, ${esc(o.cp||'')} ${esc(o.city)}.</p>
    ${o.lines.map(l=>`<div class="sumrow small"><span>${esc(l.label)}</span><span class="num">${eur(l.c)}</span></div>`).join('')}
    <div class="sumrow"><b>À payer à la livraison (${esc(o.pay)})</b><b class="num">${estOrder(o).length?'≈ ':''}${d.fee==null?eur(d.prod)+' + livraison':eur(d.total)}</b></div>${estBox(estOrder(o),true)}
    <p class="small">Si un produit manque : ${esc(o.repl||'')}.${o.notes?` Vos indications : « ${esc(o.notes)} ».`:''}</p>
    <p class="small muted">Vous payez le poids que vous avez choisi. Si nous en mettons un peu plus, c'est offert. · FRUWA, la fraîcheur chez vous.</p></div></div>` }


/* ================= VISUELS TEMPORAIRES ================= */
/* Illustrations des fruits et légumes (dessins, pas des photos). Dégradés, reflets, feuilles et ombre au sol. */
let SHN=0;
function hexMix(c,t,k){ const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)); const a=p(c),b=p(t); return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*k).toString(16).padStart(2,'0')).join('') }
/* Photo du produit si elle existe (lien https ou image locale de démo), sinon l'illustration */
const okImg=u=>typeof u==='string'&&(/^https:\/\/[^\s"'<>]+$/.test(u)||/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u));
function pic(p,w=96){ return p&&okImg(p.img)?`<img class="pimg" src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy" decoding="async">`:shape(p,w) }
const picTag=p=>okImg(p.img)?'<em>Photo non contractuelle</em>':'<em>Illustration</em>';
function shape(p,w=96){
  const c=/^#[0-9a-f]{6}$/i.test(p.color||'')?p.color:'#9AA59C', n='s'+(SHN++), L=hexMix(c,'#ffffff',.45), D=hexMix(c,'#000000',.32);
  const defs=`<defs><radialGradient id="${n}" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="${L}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${D}"/></radialGradient>
    <radialGradient id="${n}l" cx=".3" cy=".3" r=".9"><stop offset="0" stop-color="#7CC36B"/><stop offset="1" stop-color="#2E7A34"/></radialGradient>
    <linearGradient id="${n}y" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${L}"/><stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${D}"/></linearGradient></defs>`;
  const F=`url(#${n})`, LF=`url(#${n}l)`, Y=`url(#${n}y)`;
  const sh=(rx=26,cy=90)=>`<ellipse cx="50" cy="${cy}" rx="${rx}" ry="3.6" fill="rgba(90,60,25,.18)"/>`;
  const hi=(x,y,rx=7,ry=4.5,r=-30)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".45" transform="rotate(${r} ${x} ${y})"/>`;
  const leaf=(x=52,y=24,r=0,s=1)=>`<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 0C4-10 14-14 22-12C19-3 10 3 0 0Z" fill="${LF}"/><path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M1 -1Q10 -7 19 -11" stroke="#256B2B" stroke-width="1" fill="none" opacity=".6"/>`;
  const stem=(x=50,y=27,h=9)=>`<path d="M${x} ${y}q1-${h/2} 4-${h}" stroke="#6B4423" stroke-width="3.2" stroke-linecap="round" fill="none"/>`;
  const dots=(pts,col,r=1.1)=>pts.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`).join('');
  const round=(r=30,cy=58)=>`${sh(r*.85)}<circle cx="50" cy="${cy}" r="${r}" fill="${F}"/>`;
  const art={
    pomme:`${sh()}<path d="M50 32C40 24 18 26 18 52C18 74 34 90 44 88C47 87 49 86 50 86C51 86 53 87 56 88C66 90 82 74 82 52C82 26 60 24 50 32Z" fill="${F}"/>${stem(50,33,10)}${leaf(54,26,-10)}${hi(34,46)}`,
    poire:`${sh(22)}<path d="M50 26C58 26 60 38 62 46C64 54 76 60 74 74C72 86 60 90 50 90C40 90 28 86 26 74C24 60 36 54 38 46C40 38 42 26 50 26Z" fill="${F}"/>${stem(50,27,9)}${leaf(53,22,-15,.8)}${hi(40,50,5,8,-15)}`,
    banane:`${sh(30)}<path d="M16 46C24 74 56 86 84 66C86 64 84 60 81 61C58 72 34 66 22 42C20 38 14 40 16 46Z" fill="${Y}"/><path d="M22 36C34 62 62 70 86 54C88 52 86 48 83 49C62 58 38 52 28 32C26 28 20 31 22 36Z" fill="${F}"/><path d="M28 32l-4-7" stroke="#5B3B1A" stroke-width="4" stroke-linecap="round"/><circle cx="84" cy="51" r="2" fill="#4A3015"/><circle cx="82" cy="63" r="2" fill="#4A3015"/>`,
    orange:`${round(30)}${dots([[40,50],[56,46],[62,62],[46,68],[34,60],[52,58],[66,52],[58,74]],'rgba(120,50,0,.25)',.9)}${leaf(52,29,-20)}${hi(38,46)}`,
    clementine:`${sh(22)}<ellipse cx="50" cy="62" rx="27" ry="24" fill="${F}"/>${dots([[40,56],[56,54],[62,66],[46,70],[34,64]],'rgba(120,50,0,.25)',.9)}${leaf(50,38,-30,.9)}${leaf(50,38,200,.7)}${hi(38,54)}`,
    mandarine:`${sh(22)}<ellipse cx="50" cy="62" rx="28" ry="23" fill="${F}"/>${dots([[40,56],[56,54],[62,66],[46,70]],'rgba(120,50,0,.25)',.9)}${leaf(50,39,-25,.9)}${hi(38,54)}`,
    citron:`${sh(26)}<path d="M14 58C14 44 30 34 50 34C70 34 86 44 86 58C86 72 70 82 50 82C30 82 14 72 14 58Z" fill="${F}"/><path d="M14 58l-5 0M86 58l5 0" stroke="${D}" stroke-width="5" stroke-linecap="round"/>${leaf(54,35,-25,.8)}${hi(36,48,9,5)}`,
    fraise:`${sh(20)}<path d="M50 90C30 76 20 56 26 42C32 32 68 32 74 42C80 56 70 76 50 90Z" fill="${F}"/>${dots([[38,48],[50,46],[62,48],[34,60],[46,58],[58,58],[68,60],[40,70],[52,70],[62,70],[48,80]],'#F6E27A',1.3)}<path d="M50 36L36 30L42 40L30 42L44 44L50 50L56 44L70 42L58 40L64 30Z" fill="${LF}"/><path d="M50 36v-8" stroke="#2E7A34" stroke-width="3" stroke-linecap="round"/>`,
    framboise:`${sh(18)}${[[50,40],[40,46],[60,46],[34,56],[46,54],[58,54],[66,58],[40,66],[52,64],[62,66],[46,76],[56,76],[51,85]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7.5" fill="${F}"/><circle cx="${x-2}" cy="${y-2}" r="2" fill="#fff" opacity=".35"/>`).join('')}<path d="M50 34L40 28L44 36L36 38L46 40L50 44L54 40L64 38L56 36L60 28Z" fill="${LF}"/>`,
    raisin:`${sh(20)}<path d="M50 26q2-8 8-12" stroke="#6B4423" stroke-width="3" fill="none" stroke-linecap="round"/>${leaf(54,22,-10,1.1)}${[[50,34],[38,40],[62,40],[30,52],[44,50],[58,50],[70,52],[36,62],[50,62],[64,62],[42,74],[58,74],[50,85]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="8.5" fill="${F}"/><circle cx="${x-3}" cy="${y-3}" r="2.2" fill="#fff" opacity=".4"/>`).join('')}`,
    kiwi:`${sh(28)}<circle cx="50" cy="58" r="31" fill="#7A5A33"/><circle cx="50" cy="58" r="27" fill="#8CC63F"/><circle cx="50" cy="58" r="20" fill="#A8D85A"/>${Array.from({length:14},(_,i)=>{const a=i/14*Math.PI*2;return `<ellipse cx="${(50+Math.cos(a)*13).toFixed(1)}" cy="${(58+Math.sin(a)*13).toFixed(1)}" rx="1.4" ry="2.4" fill="#1E1A10" transform="rotate(${(a*180/Math.PI+90).toFixed(0)} ${(50+Math.cos(a)*13).toFixed(1)} ${(58+Math.sin(a)*13).toFixed(1)})"/>`}).join('')}<ellipse cx="50" cy="58" rx="7" ry="5" fill="#F3F5D8"/>`,
    mangue:`${sh(26)}<defs><linearGradient id="${n}m" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#7FB13A"/><stop offset=".45" stop-color="#F2B33B"/><stop offset="1" stop-color="#E8553A"/></linearGradient></defs><path d="M30 44C40 28 70 26 80 44C88 60 78 84 56 88C34 92 18 76 22 62C24 54 26 50 30 44Z" fill="url(#${n}m)"/>${stem(62,32,6)}${leaf(64,28,-5,.8)}${hi(66,48,6,4,30)}`,
    ananas:`${sh(22)}<path d="M50 30L42 6L48 18L50 2L52 18L58 6L56 22L68 12L58 30L42 30L32 12L44 22Z" fill="${LF}"/><ellipse cx="50" cy="62" rx="22" ry="27" fill="${F}"/>${[-2,-1,0,1,2].flatMap(i=>[`<path d="M${30+i*0} ${40+i*0}" />`]).join('')}<g stroke="${D}" stroke-width="1.6" opacity=".55" fill="none"><path d="M32 46L64 86M30 62L50 88M40 36L70 74M54 36L72 60M68 46L36 86M70 62L50 88M60 36L30 74M46 36L28 60"/></g>${hi(40,50,4,8,-20)}`,
    avocat:`${sh(22)}<path d="M50 18C66 18 78 46 78 64C78 80 66 90 50 90C34 90 22 80 22 64C22 46 34 18 50 18Z" fill="#2F4F1F"/><path d="M50 23C63 23 73 47 73 64C73 77 63 85 50 85C37 85 27 77 27 64C27 47 37 23 50 23Z" fill="#D7E58C"/><path d="M50 30C60 30 68 48 68 62C68 74 60 80 50 80C40 80 32 74 32 62C32 48 40 30 50 30Z" fill="#BFD86A" opacity=".6"/><circle cx="50" cy="64" r="13" fill="#8B5A2B"/><circle cx="46" cy="60" r="4" fill="#fff" opacity=".3"/>`,
    peche:`${round(30)}<path d="M50 30C42 44 42 70 50 86" stroke="${D}" stroke-width="2" fill="none" opacity=".5"/>${leaf(52,29,-20)}${hi(38,46)}`,
    nectarine:`${round(29)}<path d="M50 31C43 44 43 70 50 85" stroke="${D}" stroke-width="2" fill="none" opacity=".5"/>${stem(50,31,6)}${hi(38,46)}`,
    prune:`${sh(20)}<ellipse cx="50" cy="60" rx="24" ry="28" fill="${F}"/><path d="M50 34C46 46 46 70 50 86" stroke="${D}" stroke-width="1.6" fill="none" opacity=".5"/>${stem(50,33,7)}${hi(40,48,5,8,-15)}`,
    cerise:`${sh(28)}<path d="M36 64C38 40 46 22 62 14M64 66C64 44 64 28 62 14" stroke="#4E7A2A" stroke-width="2.6" fill="none" stroke-linecap="round"/>${leaf(62,14,10,.9)}<circle cx="34" cy="70" r="15" fill="${F}"/><circle cx="66" cy="72" r="15" fill="${F}"/>${hi(29,65,4,3)}${hi(61,67,4,3)}`,
    melon:`${round(34,56)}<g stroke="${hexMix(c,'#ffffff',.6)}" stroke-width="1.3" opacity=".7" fill="none"><path d="M24 46Q50 56 76 46M18 58Q50 68 82 58M24 72Q50 80 76 72M36 26Q30 56 38 88M64 26Q70 56 62 88M50 22V90"/></g>${stem(50,23,6)}`,
    pasteque:`${sh(34,88)}<path d="M12 40H88C88 64 72 84 50 84C28 84 12 64 12 40Z" fill="#2F7A35"/><path d="M16 40H84C84 60 70 78 50 78C30 78 16 60 16 40Z" fill="#E9F2C8"/><path d="M19 40H81C81 58 68 74 50 74C32 74 19 58 19 40Z" fill="#E8434A"/>${dots([[34,50],[46,54],[58,50],[66,56],[40,62],[54,64],[50,48]],'#2A1A14',1.8)}`,
    grenade:`${round(29,60)}<path d="M42 32L44 22L48 30L50 20L52 30L56 22L58 32Z" fill="${D}"/>${hi(38,48)}`,
    figue:`${sh(22)}<path d="M50 22C56 22 56 34 62 42C72 54 76 66 70 78C64 88 36 88 30 78C24 66 28 54 38 42C44 34 44 22 50 22Z" fill="${F}"/>${stem(50,23,6)}<g stroke="${L}" stroke-width="1.2" opacity=".35" fill="none"><path d="M40 50Q38 68 42 84M50 40V86M60 50Q62 68 58 84"/></g>`,
    tomate:`${round(31)}<path d="M50 34L38 28L44 36L32 38L45 41L50 47L55 41L68 38L56 36L62 28Z" fill="${LF}"/><path d="M50 34v-7" stroke="#2E7A34" stroke-width="3" stroke-linecap="round"/>${hi(36,48)}`,
    pdt:`${sh(28)}<path d="M20 56C18 40 36 30 54 32C74 34 84 46 82 60C80 76 64 84 46 82C30 80 22 70 20 56Z" fill="${F}"/>${dots([[36,48],[62,44],[70,64],[44,70],[54,58]],'rgba(90,60,25,.45)',1.6)}${hi(36,44,8,4)}`,
    carotte:`${sh(18,92)}<path d="M38 30C46 26 58 28 62 34L52 92C50 94 48 94 47 92Z" fill="${Y}"/><g stroke="${D}" stroke-width="1.4" opacity=".45"><path d="M42 44h8M52 54h7M44 64h6M50 76h5"/></g><path d="M50 30C44 18 34 12 28 14M50 30C50 16 52 8 56 4M50 30C56 18 66 14 72 16" stroke="#3E8E41" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    courgette:`${sh(32)}<path d="M14 64C10 58 16 52 24 50L78 38C86 36 92 42 88 50C84 58 76 60 70 62L24 72C18 73 16 68 14 64Z" fill="${Y}"/><g stroke="${hexMix(c,'#ffffff',.5)}" stroke-width="1.4" opacity=".5"><path d="M24 58L80 46M26 65L78 54"/></g><path d="M86 42l6-4" stroke="#7A8F3A" stroke-width="6" stroke-linecap="round"/>`,
    aubergine:`${sh(24)}<path d="M54 30C70 32 80 52 76 70C72 86 54 92 40 86C24 78 26 60 34 48C40 38 44 30 54 30Z" fill="${F}"/><path d="M44 32C50 26 62 28 66 34L58 38L54 32L50 38Z" fill="${LF}"/><path d="M56 30q4-8 2-14" stroke="#5E7A2A" stroke-width="5" stroke-linecap="round" fill="none"/>${hi(60,48,4,9,20)}`,
    poivron:`${sh(26)}<path d="M50 36C42 30 26 32 24 46C22 60 26 76 36 84C42 88 46 84 50 82C54 84 58 88 64 84C74 76 78 60 76 46C74 32 58 30 50 36Z" fill="${F}"/><path d="M50 40C48 56 48 72 50 82" stroke="${D}" stroke-width="2" opacity=".35" fill="none"/><path d="M50 38q-2-10 6-16" stroke="#3E8E41" stroke-width="5" stroke-linecap="round" fill="none"/>${hi(36,48,5,9,-10)}`,
    concombre:`${sh(32)}<path d="M14 66C10 58 16 50 26 48L76 38C86 36 92 44 88 52C84 60 76 62 70 64L26 74C20 75 16 70 14 66Z" fill="${Y}"/>${dots([[30,58],[42,54],[54,52],[66,48],[76,46],[36,66],[50,62],[62,60]],hexMix(c,'#ffffff',.55),1.2)}`,
    oignon:`${sh(26)}<path d="M50 22C54 32 78 40 78 62C78 80 64 88 50 88C36 88 22 80 22 62C22 40 46 32 50 22Z" fill="${F}"/><g stroke="${D}" stroke-width="1.4" opacity=".45" fill="none"><path d="M50 26C40 44 38 70 46 88M50 26C60 44 62 70 54 88M50 26C30 46 30 74 38 86M50 26C70 46 70 74 62 86"/></g><path d="M50 22l-2-8M50 22l3-7" stroke="#8B6B3B" stroke-width="2" stroke-linecap="round"/>`,
    ail:`${sh(26)}<path d="M50 20C54 32 78 42 78 62C78 80 64 88 50 88C36 88 22 80 22 62C22 42 46 32 50 20Z" fill="${F}"/><g stroke="#CDBFA4" stroke-width="1.6" fill="none"><path d="M50 30C38 46 36 72 44 88M50 30C62 46 64 72 56 88M50 30C30 48 28 74 34 84M50 30C70 48 72 74 66 84"/></g><path d="M44 88q6 4 12 0" stroke="#B9A57E" stroke-width="2" fill="none"/>`,
    salade:`${sh(34)}${[[50,62,32,'#4E9A3A'],[36,56,20,'#6DB44A'],[64,56,20,'#6DB44A'],[50,50,20,'#8CCB5E'],[42,62,14,'#A6D873'],[58,62,14,'#A6D873'],[50,58,10,'#C6E79A']].map(([x,y,r,col])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`).join('')}<g stroke="#E8F5D0" stroke-width="1.4" opacity=".7" fill="none"><path d="M50 48V76M40 58L50 70M60 58L50 70"/></g>`,
    brocoli:`${sh(24)}<path d="M44 58L40 88H60L56 58Z" fill="#8DBB5E"/>${[[50,34,14],[34,44,13],[66,44,13],[42,56,12],[58,56,12],[50,46,12]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${F}"/>`).join('')}${dots([[44,32],[56,36],[32,42],[64,42],[48,50],[40,56],[60,54]],'rgba(255,255,255,.3)',2)}`,
    chou:`${round(34)}<g stroke="${hexMix(c,'#ffffff',.55)}" stroke-width="2" fill="none" opacity=".8"><path d="M50 90V40M50 64L30 44M50 64L70 44M50 76L28 62M50 76L72 62"/></g><path d="M20 50C26 30 74 30 80 50" stroke="${D}" stroke-width="2.4" fill="none" opacity=".4"/>`,
    haricot:`${sh(30)}${[[0,'#4E9A3A'],[8,'#5FAE45'],[16,'#3F8A32']].map(([d,col])=>`<path d="M${16+d} ${34+d}C36 ${60+d} 60 ${70+d} 84 ${60+d}" stroke="${col}" stroke-width="7" stroke-linecap="round" fill="none"/>`).join('')}`,
    champignon:`${sh(26)}<path d="M40 56L38 84C38 88 62 88 62 84L60 56Z" fill="#F3EAD8"/><path d="M14 58C14 36 32 24 50 24C68 24 86 36 86 58C86 62 14 62 14 58Z" fill="${F}"/>${dots([[34,42],[54,36],[66,46],[44,50]],'rgba(255,255,255,.35)',3)}`,
    patatedouce:`${sh(30)}<path d="M12 62C10 52 22 42 40 40C60 38 82 42 88 52C92 60 82 70 62 74C40 78 16 74 12 62Z" fill="${F}"/><g stroke="${D}" stroke-width="1.3" opacity=".4" fill="none"><path d="M30 50q4 10 0 20M54 44q4 12 0 26M74 50q3 8 0 16"/></g>${hi(34,50,9,3.5,-8)}`,
    kaki:`${sh(28)}<path d="M50 36C70 36 82 48 82 63C82 79 68 88 50 88C32 88 18 79 18 63C18 48 30 36 50 36Z" fill="${F}"/><path d="M50 40C46 31 35 31 30 35C37 37 41 40 43 43C37 45 34 51 36 54C41 49 46 47 50 46C54 47 59 49 64 54C66 51 63 45 57 43C59 40 63 37 70 35C65 31 54 31 50 40Z" fill="#6E7B34"/><path d="M50 40v-9" stroke="#5A4A2A" stroke-width="3" stroke-linecap="round"/>${hi(34,56)}`,
    orangefeuilles:`${round(26,66)}${dots([[40,58],[56,54],[62,70],[46,76],[34,68],[52,64],[66,60]],'rgba(120,50,0,.25)',.9)}<path d="M50 40q1-6 4-10" stroke="#6B4423" stroke-width="3" fill="none" stroke-linecap="round"/>${leaf(54,31,-12,1.3)}${leaf(52,33,192,1.15)}${hi(38,58)}`,
    tomateroma:`${sh(20)}<path d="M50 30C64 30 72 46 72 62C72 80 62 90 50 90C38 90 28 80 28 62C28 46 36 30 50 30Z" fill="${F}"/><path d="M50 33L40 27L44 35L34 37L46 39L50 45L54 39L66 37L56 35L60 27Z" fill="${LF}"/><path d="M50 33v-7" stroke="#2E7A34" stroke-width="3" stroke-linecap="round"/>${hi(40,52,5,9,-10)}`,
    poivronsalade:`${sh(32)}<path d="M22 40C28 34 38 36 46 40C62 48 80 62 86 80C87 84 84 85 81 83C66 72 44 64 28 58C20 55 16 46 22 40Z" fill="${F}"/><path d="M34 46C50 54 66 64 78 76" stroke="#fff" stroke-width="3" opacity=".35" fill="none" stroke-linecap="round"/><path d="M19 41C15 36 13 31 14 25" stroke="#2E7A34" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M17 43C20 36 29 35 32 40C28 45 21 47 17 43Z" fill="${LF}"/>`,
    piment:`${sh(26)}<path d="M30 30C34 28 38 30 40 34C46 50 56 66 76 80C80 83 78 87 74 86C52 80 36 62 30 40C29 36 28 32 30 30Z" fill="${F}"/><path d="M36 42C42 58 52 70 66 78" stroke="#fff" stroke-width="2" opacity=".4" fill="none" stroke-linecap="round"/><path d="M30 31C26 26 25 20 27 14" stroke="#2E7A34" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M27 35C28 28 36 27 40 32C36 36 30 38 27 35Z" fill="${LF}"/>`,
    miniconcombre:`${sh(30)}${[[42,54,-22],[58,72,-8]].map(([x,y,r])=>`<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-24" y="-9" width="48" height="18" rx="9" fill="${Y}"/><path d="M-16 -3H16" stroke="${L}" stroke-width="1.6" opacity=".55" stroke-linecap="round"/>${dots([[-12,2],[-2,3],[8,2],[16,-1]],L,1.1)}<path d="M-24 0h-3" stroke="#5E7A2E" stroke-width="3" stroke-linecap="round"/></g>`).join('')}`,
    concombrelong:`${sh(38)}<g transform="translate(50 58) rotate(-30)"><rect x="-46" y="-8" width="92" height="16" rx="8" fill="${Y}"/><path d="M-38 -2.5H38" stroke="${L}" stroke-width="1.6" opacity=".55" stroke-linecap="round"/><path d="M-30 3H30" stroke="${D}" stroke-width="1.2" opacity=".35" stroke-linecap="round"/><path d="M-46 0h-3" stroke="#5E7A2E" stroke-width="3" stroke-linecap="round"/></g>`,
    datte:`${sh(32)}<path d="M14 24C36 22 58 28 86 46" stroke="#C9953A" stroke-width="3.5" fill="none" stroke-linecap="round"/>${[[24,23,14],[34,23,26],[44,25,16],[54,28,30],[64,32,18],[74,37,28],[82,42,14]].map(([x,y,h],k)=>`<path d="M${x} ${y}L${x+(k%2?2:-2)} ${y+h}" stroke="#D9AE5A" stroke-width="1.6" fill="none"/><ellipse cx="${x+(k%2?2:-2)}" cy="${y+h+8}" rx="5.2" ry="8.5" fill="${F}"/><ellipse cx="${x+(k%2?2:-2)-1.8}" cy="${y+h+5}" rx="1.4" ry="3" fill="#fff" opacity=".35"/>`).join('')}`,
    poireau:`${sh(36)}<g transform="translate(50 58) rotate(-32)"><rect x="-10" y="-7" width="54" height="14" rx="6" fill="#F4F1E4"/><rect x="-10" y="-7" width="54" height="14" rx="6" fill="url(#${n}y)" opacity=".25"/><path d="M-10 -7C-24 -12 -36 -20 -46 -18C-36 -10 -26 -4 -10 -1Z" fill="#2E7A34"/><path d="M-10 -1C-26 -2 -40 2 -48 8C-34 10 -22 6 -10 4Z" fill="#4E9A3A"/><path d="M-10 4C-22 8 -30 16 -36 24C-24 20 -16 14 -10 7Z" fill="#3E8A34"/><path d="M-12 -7h8v14h-8z" fill="#9CC27A" opacity=".8"/><path d="M44 -5v10M47 -3l3 -2M47 3l3 2M47 0h4" stroke="#CDBFA4" stroke-width="1.4" stroke-linecap="round"/></g>`,
    carottefane:`${sh(30,92)}${[[-14,-10],[0,0],[14,10]].map(([dx,r])=>`<g transform="translate(${50+dx} 50) rotate(${r})"><path d="M-6 0C-2 -2 2 -2 6 0L1 40C0 42 -1 42 -1 40Z" fill="${Y}"/><path d="M-3 10h4M-2 22h3" stroke="${D}" stroke-width="1.2" opacity=".5"/><path d="M0 0C-4 -14 -10 -24 -8 -40M0 0C2 -16 8 -26 4 -42M0 0C-1 -12 -2 -22 -2 -34" stroke="#3E8A34" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`).join('')}<rect x="36" y="46" width="28" height="5" rx="2" fill="#C9953A"/>`,
    betteravefane:`${sh(30)}${[[36,66,-12],[62,68,10]].map(([x,y,r])=>`<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 -12C-4 -26 -12 -34 -14 -46C-6 -40 -2 -30 0 -12M0 -12C4 -26 12 -32 16 -44C8 -40 3 -30 0 -12" fill="#4E9A3A" stroke="#B3263A" stroke-width="1.4"/><circle r="15" fill="${F}"/><path d="M0 15q1 6 3 9" stroke="${D}" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="-5" cy="-5" rx="4" ry="2.6" fill="#fff" opacity=".35" transform="rotate(-30 -5 -5)"/></g>`).join('')}`,
    betteravecuite:`${sh(32)}<path d="M18 30H82L80 88H20Z" fill="#E9EEF0" opacity=".85"/><path d="M18 30H82L81 36H19Z" fill="#C9D3D8"/>${[[36,64],[64,64],[50,52]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="13" fill="${F}"/><ellipse cx="${x-4}" cy="${y-4}" rx="3.5" ry="2.2" fill="#fff" opacity=".35"/>`).join('')}<path d="M18 30H82L80 88H20Z" fill="none" stroke="#B8C4CA" stroke-width="1.2"/><text x="50" y="82" text-anchor="middle" font-size="7" font-weight="700" fill="#5E3A4A" font-family="system-ui,sans-serif">x 3</text>`,
    sac:`${sh(32)}<path d="M28 28C24 40 18 60 20 80C21 88 79 88 80 80C82 60 76 40 72 28Z" fill="#D9C29A"/>${[[36,50],[52,46],[66,52],[30,66],[46,64],[62,66],[72,70],[38,80],[54,80],[68,82]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="${c==='#EE7A1F'?4.5:7}" ry="${c==='#EE7A1F'?9:6}" fill="${F}" transform="rotate(${c==='#EE7A1F'?-30:0} ${x} ${y})"/>`).join('')}<g stroke="#B8935A" stroke-width="1.1" opacity=".7" fill="none"><path d="M26 40L74 76M24 56L60 84M30 30L78 62M44 29L80 50M22 72L42 86M74 40L26 76M76 56L40 84M70 30L22 62M56 29L20 50M78 72L58 86"/></g><path d="M26 26C36 30 64 30 74 26L72 32C62 35 38 35 28 32Z" fill="#B8935A"/><path d="M50 30C46 22 54 18 56 24" stroke="#B8935A" stroke-width="2.4" fill="none"/><rect x="36" y="48" width="28" height="13" rx="3" fill="#FFF8EC" stroke="#B8935A" stroke-width=".8"/><text x="50" y="57.5" text-anchor="middle" font-size="8" font-weight="700" fill="#6B4A2A" font-family="system-ui,sans-serif">5 kg</text>`,
    epinard:`${sh(34)}${[[34,62,-40],[50,56,-8],[66,62,30],[42,70,-20],[58,70,14]].map(([x,y,r])=>`<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 18C-14 10 -16 -10 -8 -22C-2 -30 4 -30 8 -22C16 -10 14 10 0 18Z" fill="${F}"/><path d="M0 18V-24M0 -2L-7 -9M0 6L7 -1M0 -12L5 -17" stroke="${L}" stroke-width="1.2" fill="none" opacity=".7"/><path d="M0 18v8" stroke="#6DA34A" stroke-width="2.2" stroke-linecap="round"/></g>`).join('')}`,
    bouquet:`${sh(26,92)}<g stroke="#5E8A3A" stroke-width="2" stroke-linecap="round" fill="none"><path d="M50 88L44 50M50 88L50 46M50 88L56 50M50 88L38 56M50 88L62 56"/></g>${[[44,44],[50,36],[57,44],[36,50],[64,50],[42,30],[58,30],[50,24],[30,40],[70,40],[46,52],[55,52]].map(([x,y],k)=>`<ellipse cx="${x}" cy="${y}" rx="${c==='#8FA68A'?4:7}" ry="${c==='#8FA68A'?8:5.5}" fill="${k%2?F:D}" transform="rotate(${(k*37)%80-40} ${x} ${y})"/>`).join('')}<rect x="43" y="70" width="14" height="6" rx="2" fill="#C9953A"/>`,
    navet:`${sh(24)}<path d="M50 34C66 34 76 46 76 60C76 74 62 82 52 90L50 96L48 90C38 82 24 74 24 60C24 46 34 34 50 34Z" fill="#F4F1EA"/><path d="M50 34C66 34 76 46 76 56C66 52 34 52 24 56C24 46 34 34 50 34Z" fill="${F}"/><path d="M50 36C44 24 40 16 36 8M50 36C52 24 56 16 62 8M50 36C48 26 48 18 50 10" stroke="#4E9A3A" stroke-width="3" fill="none" stroke-linecap="round"/>${hi(36,56,5,8,-20)}`,
    noix:`${sh(30)}${[[36,62],[62,60],[50,46]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="15" ry="13" fill="${F}"/><path d="M${x} ${y-13}V${y+13}" stroke="${D}" stroke-width="1.6"/><path d="M${x-9} ${y-6}q4 3 0 6q-4 3 0 6M${x+9} ${y-6}q-4 3 0 6q4 3 0 6" stroke="${D}" stroke-width="1.1" fill="none" opacity=".6"/><ellipse cx="${x-6}" cy="${y-5}" rx="3" ry="2" fill="#fff" opacity=".3"/>`).join('')}`,
    choufleur:`${sh(34)}<path d="M18 62C14 48 24 40 30 44C28 30 44 26 50 34C56 26 72 30 70 44C76 40 86 48 82 62C80 74 66 80 50 80C34 80 20 74 18 62Z" fill="#4E9A3A"/>${[[50,48,13],[36,52,11],[64,52,11],[42,40,10],[58,40,10],[50,60,11],[30,60,8],[70,60,8]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#F6F0DC"/><circle cx="${x-2}" cy="${y-2}" r="${r*.55}" fill="#FFFCF2"/>`).join('')}<path d="M22 66C30 80 70 80 78 66C72 86 28 86 22 66Z" fill="#3E8A34"/>`,
    feuilledechene:`${sh(34)}${[[-70,'#3E8A34',1.15],[70,'#3E8A34',1.15],[-40,'#4E9A3A',1.2],[40,'#4E9A3A',1.2],[-14,'#5FAE45',1.2],[14,'#5FAE45',1.2],[0,'#7DC25A',1.05]].map(([r,col,k])=>`<g transform="translate(50 82) rotate(${r}) scale(${k})"><path d="M0 0C-6 -4 -12 -2 -12 -8C-16 -10 -18 -16 -12 -18C-16 -22 -14 -28 -8 -26C-8 -32 -2 -36 0 -40C2 -36 8 -32 8 -26C14 -28 16 -22 12 -18C18 -16 16 -10 12 -8C12 -2 6 -4 0 0Z" fill="${col}"/><path d="M0 0V-36" stroke="#C6E79A" stroke-width="1.2" opacity=".7"/></g>`).join('')}`,
    fenouil:`${sh(28)}<g stroke="#5E9A3A" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M44 50L36 16M50 48L50 10M56 50L64 16"/><path d="M36 16l-6 -4M36 16l4 -6M38 24l-6 -2M50 10l-5 -5M50 10l5 -5M50 20l-6 -3M50 20l6 -3M64 16l6 -4M64 16l-4 -6M62 24l6 -2" stroke="#7DC25A" stroke-width="1.4"/></g><path d="M40 48C30 56 26 70 32 80C38 88 62 88 68 80C74 70 70 56 60 48C56 44 44 44 40 48Z" fill="#F1F4E2"/><path d="M44 48C40 60 40 74 46 86M56 48C60 60 60 74 54 86" stroke="#CFE0A8" stroke-width="2" fill="none"/><path d="M40 48C30 56 26 70 32 80" stroke="#B8D08A" stroke-width="1.5" fill="none"/>${hi(38,64,4,8,-15)}`,
    radis:`${sh(30)}${[[34,68,-18],[50,72,0],[66,68,18]].map(([x,y,r])=>`<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 -10C-3 -26 -10 -34 -12 -46C-4 -40 -1 -30 0 -10M0 -10C3 -26 10 -32 12 -44C5 -40 2 -30 0 -10" fill="#4E9A3A"/><ellipse rx="11" ry="12" fill="${F}"/><path d="M-10 4C-6 12 6 12 10 4C8 10 4 14 0 14C-4 14 -8 10 -10 4Z" fill="#F6F0F0"/><path d="M0 14v7" stroke="#E8DCDC" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="-4" cy="-4" rx="3" ry="2" fill="#fff" opacity=".4"/></g>`).join('')}`,
    celeri:`${sh(26,92)}${[[-12,'#8CC26A'],[-4,'#A6D07E'],[4,'#8CC26A'],[12,'#9AC874']].map(([d,col])=>`<path d="M${50+d} 90C${50+d*1.2} 70 ${50+d*1.6} 50 ${50+d*2.2} 34" stroke="${col}" stroke-width="9" stroke-linecap="round" fill="none"/>`).join('')}${[[24,26],[36,18],[50,14],[64,18],[76,26]].map(([x,y])=>`<path d="M${x} ${y+8}C${x-8} ${y} ${x-4} ${y-10} ${x} ${y-8}C${x+4} ${y-10} ${x+8} ${y} ${x} ${y+8}Z" fill="#4E9A3A"/>`).join('')}`,
    gingembre:`${sh(32)}<path d="M18 64C16 56 24 52 30 56C30 46 40 42 46 50C50 40 62 40 64 50C70 44 82 48 80 58C86 60 86 70 78 72C72 78 62 74 58 70C52 76 40 76 36 70C28 74 20 72 18 64Z" fill="${F}"/><path d="M30 56C32 60 34 64 36 70M46 50C48 56 50 62 52 72M64 50C64 56 62 62 58 70" stroke="${D}" stroke-width="1.3" fill="none" opacity=".45"/><g stroke="${D}" stroke-width="1" opacity=".35"><path d="M24 62h5M40 58h5M56 56h5M70 60h5M48 66h5"/></g>${hi(40,54,6,2.6,-10)}`,
    'poire-saint-jean':`${sh(16)}<path d="M50 34C55 34 56 44 57 50C58 56 66 62 65 72C64 82 57 88 50 88C43 88 36 82 35 72C34 62 42 56 43 50C44 44 45 34 50 34Z" fill="${F}"/>${stem(50,35,8)}${leaf(52,30,-15,.7)}${hi(43,60,3.5,6,-15)}`,
    'poire-williams':`${sh(24)}<path d="M50 24C57 24 58 36 59 44C60 52 74 58 74 72C74 84 62 90 50 90C38 90 26 84 26 72C26 58 40 52 41 44C42 36 43 24 50 24Z" fill="${F}"/>${stem(50,25,9)}${leaf(53,21,-15,.8)}${hi(39,60,5,8,-15)}`,
    'poire-rocha':`${sh(20)}<path d="M50 22C56 22 57 34 59 44C61 54 70 60 70 72C70 84 60 90 50 90C40 90 30 84 30 72C30 60 39 54 41 44C43 34 44 22 50 22Z" fill="${F}"/>${dots([[47,27],[52,26],[49,31],[54,32],[46,34],[51,36],[55,38]],'rgba(120,80,30,.55)',1.6)}${stem(50,23,8)}${hi(41,60,4,8,-12)}`,
    'poire-comice':`${sh(30)}<path d="M50 30C58 30 60 38 64 44C72 50 82 58 82 70C82 84 68 90 50 90C32 90 18 84 18 70C18 58 28 50 36 44C40 38 42 30 50 30Z" fill="${F}"/><ellipse cx="66" cy="68" rx="12" ry="10" fill="#D8402A" opacity=".45"/>${stem(50,31,9)}${leaf(53,27,-15,.85)}${hi(34,60,6,9,-15)}`,
    dattepaquet:`${sh(30)}<path d="M24 30H76L80 88H20Z" fill="#D8B98A"/><path d="M24 30H76L75 37H25Z" fill="#C4A170"/><text x="50" y="47" text-anchor="middle" font-size="8" font-weight="700" fill="#6B4A2A" font-family="system-ui,sans-serif">1 kg</text><rect x="30" y="52" width="40" height="28" rx="6" fill="#F8EEDC"/>${[[38,60],[50,59],[62,60],[44,71],[56,71]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="6.5" ry="4.5" fill="${F}"/>`).join('')}<path d="M24 30H76L80 88H20Z" fill="none" stroke="#B89466" stroke-width="1.2"/>`,
  };
  const generic={round:round(30)+leaf(52,29,-20)+hi(38,46),small:round(24,62)+hi(40,52),pear:art.poire,long:art.courgette,oval:`${sh(22)}<ellipse cx="50" cy="58" rx="24" ry="30" fill="${F}"/>${hi(40,46,5,8,-15)}`,
    berry:art.fraise,grape:art.raisin,tall:art.ananas,big:round(34,56)+hi(36,42,9,6),nut:`${sh(20)}<path d="M50 18c16 10 22 34 14 52-6 12-22 12-28 0-8-18-2-42 14-52z" fill="${F}"/>`,olive:`${sh(24)}<ellipse cx="38" cy="58" rx="13" ry="18" fill="${F}" transform="rotate(-20 38 58)"/><ellipse cx="62" cy="54" rx="13" ry="18" fill="${F}" transform="rotate(15 62 54)"/>`};
  art.kiwijaune=art.kiwi.replace(/#8CC63F/g,'#E3C93A').replace(/#A8D85A/g,'#F2DF72');
  const body=art[p.id]||art[p.shape]||generic[p.shape]||generic.round;
  return `<svg viewBox="0 0 100 100" width="${w}" height="${w}" style="max-width:100%;height:auto" role="img" aria-label="${esc(p.name)} (illustration)">${defs}${body}</svg>`;
}
function crate(b,w=170){
  const cols=b.cat==='fruits'?['#E9822D','#C9372C','#F2C53D','#9CC23A','#F59A2E']:['#E9822D','#C9372C','#3E7D32','#EE7A1F','#7DBA4A','#C9A26B'];
  const n={Petit:6,Moyen:9,Grand:12,Famille:15}[b.size]; let c='';
  for(let i=0;i<n;i++){const row=Math.floor(i/6),x=40+(i%6)*24+(row%2)*10,y=86-row*16;c+=`<circle cx="${x}" cy="${y}" r="13" fill="${cols[(i*7+row)%cols.length]}"/>`}
  return `<svg viewBox="0 0 200 140" width="${w}" style="max-width:100%;height:auto" role="img" aria-label="${esc(bName(b))} (visuel temporaire)">${c}<path d="M24 90H176L166 128H34Z" fill="var(--kraft)"/><path d="M30 102H170M33 114H167" stroke="var(--kraft-dark)" stroke-width="3"/></svg>`;
}

/* ================= PAGES DU SITE ================= */
const V={};
const H1=t=>`<h1 style="font-size:clamp(1.8rem,6vw,2.6rem)">${t}</h1>`;
const visibleProducts=()=>S.products.filter(p=>p.visible!==false&&catActive(p.cat)&&modesOf(p).length);
function prodCard(bp){
  const p=vprod(bp,curMode(bp)); if(!p) return '';
  const inCart=S.cart.p[p.id]||0, g=inCart||S.pick[p.id]||defQty(p), any=modesOf(bp).some(u=>S.cart.p[keyOf(bp.id,u)]);
  return `<article class="prod ${any?'in':''} ${p.out?'out':''}">
    <div class="ph" style="--pc:${p.color}">${pic(p)}${picTag(p)}${p.out?'<span class="outtag">Épuisé</span>':p.featured?'<span class="feat">En ce moment</span>':''}</div>
    <div class="body"><span class="cat">${esc(catName(p.cat))}${p.sub?' · '+esc(p.sub):''}</span><h3>${esc(p.name)}</h3><span class="pk num">${priceTxt(bp)} <span class="ex">EX.</span></span>
      ${p.origin?`<span class="origin">Origine : <b>${esc(p.origin)}</b></span>`:''}</div>
    <div class="foot">${p.out?`<p class="small muted">Épuisé pour le moment. Revenez bientôt !</p>${inCart?`<button class="btn ghost sm" data-act="prem" data-id="${p.id}">Retirer du panier</button>`:''}</div>`:`
      ${modeSwitch(bp,p.unit,'pmode')}
      ${any&&!inCart?`<p class="small muted" style="margin:0">Déjà dans le panier : ${cartTxt(bp)}</p>`:''}
      ${qtyBox(p,g)}
      <div class="lineprice"><span class="muted">${inCart?'Dans le panier':'Prix'}</span><b class="num">${p.est?`${eur(p.pkg)} / kg`:eur(linePrice(p,g))}</b></div>${p.est?`<p class="small muted" style="margin:0">${EST_NOTE}</p>`:''}
      ${inCart?`<button class="btn ghost sm" data-act="prem" data-id="${p.id}">Retirer</button>`:`<button class="btn go sm" data-act="padd" data-id="${p.id}">Ajouter</button>`}
    </div>`}
  </article>`;
}
V.accueil=()=>{
  const hl=visibleProducts().filter(p=>p.featured&&!p.out);
  const feat=hl.length?hl:['tomate','pomme','banane','courgette','clementine','carotte','avocat','fraise'].map(prod).filter(p=>p&&p.visible!==false);
  return `<div class="hero">
    <div>
      <span class="tag or">Commandez avant ${CUTOFF_H}h · livré demain</span>
      <h1 style="margin-top:10px">Vos fruits et légumes, au poids, livrés chez vous.</h1>
      <p class="lead">Choisissez chaque produit et la quantité qu'il vous faut, à 50 g près. Pas de panier imposé.</p>
      <div class="ctas"><a class="btn go" href="#produits">Composer mon panier</a><a class="btn ghost" href="#app">Voir l'application</a></div>
    </div>
    <div class="hero-art">${['tomate-ronde','tomate','orange-table','orange','banane','carotte','kaki-pomme','raisin','courgette','pomme-golden','pomme','poivron-rouge','salade'].map(prod).filter(Boolean).slice(0,8).map(p=>`<div style="--pc:${p.color}">${shape(p,64)}</div>`).join('')}</div>
  </div>
  <div class="block">
    <div style="display:flex;justify-content:space-between;align-items:end;gap:12px;flex-wrap:wrap"><h2>${hl.length?'En ce moment chez FRUWA':'Achetez produit par produit'}</h2><a href="#produits">Les ${visibleProducts().length} produits →</a></div>
    <div class="pgrid">${feat.map(prodCard).join('')}</div>
  </div>
  <div class="block">
    <h2>Comment ça marche</h2>
    <ol class="steps">
      <li><h3>Choisissez vos produits</h3><p class="muted small">Fruits et légumes au poids, ou un de nos paniers.</p></li>
      <li><h3>Réglez le poids</h3><p class="muted small">Par tranches de 50 g. Le prix se calcule tout seul.</p></li>
      <li><h3>Commandez avant ${CUTOFF_H}h</h3><p class="muted small">${[MIN_ORDER>0?`À partir de ${eur(MIN_ORDER)} de produits.`:'',esc(tarifText())+'.',FREE_FROM>0?`Offerte dès ${eur(FREE_FROM)}.`:''].filter(Boolean).join(' ')}</p></li>
      <li><h3>Payez à la livraison</h3><p class="muted small">En espèces ou par carte, le lendemain chez vous.</p></li>
    </ol>
  </div>
  <div class="block"><div class="fwcard" style="grid-template-columns:1fr auto;align-items:center">
    <div><span class="tag or">Programme de fidélité</span><h2 style="margin-top:8px">FRUWIES : 1 € = 1 Fruwie</h2><p style="margin-top:6px">100 Fruwies = 5 € de réduction. Ils n'expirent jamais.</p></div>
    <a class="btn go" href="#fruwies">Découvrir</a></div></div>
  <div class="block">
    <h2>Livrez-vous chez moi ?</h2>
    <form class="zone" id="zoneForm" novalidate>
      <label class="f" for="zoneCp">Votre code postal</label>
      <div class="row"><input type="text" id="zoneCp" inputmode="numeric" maxlength="5" placeholder="Ex. 83400" autocomplete="postal-code" value="${esc(S.cp||'')}"><button class="btn green sm" type="submit">Vérifier</button></div>
      <div id="zoneMsg" aria-live="polite"></div>
      <p class="small muted">${ZONES.map(z=>esc(z[0])).join(', ')}.</p>
    </form>
  </div>`;
};
function shopList(filter){
  const q=norm(S.q), sub=S.sub||'';
  return visibleProducts().filter(p=>(filter==='produits'||p.cat===filter)&&(!sub||p.sub===sub)&&(!q||norm(p.name+' '+(p.sub||'')+' '+(p.origin||'')).includes(q)));
}
function shopGrid(filter){ return shopList(filter).map(prodCard).join('')||'<p class="muted">Aucun produit ne correspond à cette recherche.</p>' }
V.produits=(filter)=>{
  const subs=[...new Set(visibleProducts().filter(p=>(filter==='produits'||p.cat===filter)&&p.sub).map(p=>p.sub))];
  if(S.sub && !subs.includes(S.sub)) S.sub='';
  return `<div class="block">
    <div>${H1(filter==='produits'?'Tous les produits':esc(catName(filter)))}<p class="muted" style="margin-top:6px">Utilisez − et + ou tapez directement la quantité : au poids (par tranches de 50 g) ou à la pièce.</p></div>
    <div class="shopbar">
      <input type="search" id="search" class="search" placeholder="Rechercher un fruit ou un légume" value="${esc(S.q||'')}" aria-label="Rechercher">
      <nav class="tabs" aria-label="Catalogues"><a href="#produits" ${filter==='produits'?'aria-current="page"':''}>Tous</a>${activeCats().map(c=>`<a href="${catHash(c.id)}" ${filter===c.id?'aria-current="page"':''}>${esc(c.name)}</a>`).join('')}</nav>
    </div>
    <div class="subchips" role="group" aria-label="Sous-catégories"><button data-act="sub" data-id="" aria-pressed="${!S.sub}">Toutes</button>${subs.map(s=>`<button data-act="sub" data-id="${esc(s)}" aria-pressed="${S.sub===s}">${esc(s)}</button>`).join('')}</div>
    <div class="pgrid" id="pgrid">${shopGrid(filter)}</div>
  </div>`;
};
V.paniers=()=>{ const vis=BASKETS.filter(b=>b.visible!==false), fr=vis.filter(b=>b.cat==='fruits'), mx=vis.filter(b=>b.cat==='mixte');
  return `<div class="block">
  <div>${H1(vis.length?`Nos ${vis.length} panier${vis.length>1?'s':''}`:'Nos paniers')}<p class="muted" style="margin-top:6px">Une option pour aller plus vite. Vous pouvez y ajouter des produits au poids.${vis.some(b=>!b.set)?' Compositions, poids et prix à définir.':''}</p></div>
  ${fr.length?`<h2>100 % fruits</h2><div class="bgrid">${fr.map(bCard).join('')}</div>`:''}
  ${mx.length?`<h2>Fruits et légumes</h2><div class="bgrid">${mx.map(bCard).join('')}</div>`:''}
  ${vis.length?'':'<div class="panel"><p class="muted">Aucun panier pour le moment.</p></div>'}
</div>` };
function bCard(b){
  const q=S.cart.b[b.id]||0;
  return `<article class="card"><div class="art">${crate(b)}</div>
    <div class="body"><h3>${bName(b)}</h3><span class="muted small">≈ ${String(b.kg).replace('.',',')} kg${b.set?'':' <span class="ex">EX.</span>'} · ${b.comp?esc(b.comp):'composition à définir'}</span><span class="price num">${eur(b.pc)}${b.set?'':' <span class="ex">EX.</span>'}</span></div>
    <div class="foot">${q?`<div class="qty"><button data-act="bdec" data-id="${b.id}" aria-label="Retirer un">−</button><span class="num">${q}</span><button data-act="binc" data-id="${b.id}" aria-label="Ajouter un">+</button></div><a class="btn ghost sm" href="#produits">+ des produits</a>`:`<button class="btn go sm" data-act="binc" data-id="${b.id}">Ajouter</button>`}</div></article>`;
}
V.fruwies=()=>`<div class="block">
  <div class="fwcard">
    <span class="tag or" style="justify-self:start">Programme de fidélité FRUWA</span>
    <span class="big">FRUWIES</span>
    <p style="font-size:1.15rem;max-width:44ch">Chaque euro dépensé en fruits et légumes vous rapporte 1 Fruwie. Dès 100 Fruwies, vous avez 5 € de réduction.</p>
    <a class="btn go" href="#compte">Voir mes Fruwies</a>
  </div>
  <h2>Combien valent vos Fruwies ?</h2>
  <div class="conv">${[100,200,300,500,1000].map(n=>`<div><b class="num">${n.toLocaleString('fr-FR')}</b><span class="small muted">Fruwies</span><div style="font-weight:700;margin-top:4px">${eur(valueOf(n))}</div></div>`).join('')}</div>
  <div class="two even">
    <div class="panel"><h3>Les règles</h3><ul style="margin:0;padding-left:18px;display:grid;gap:6px">
      <li>1 € dépensé sur les produits = 1 Fruwie, arrondi à l'euro supérieur.</li><li>Calculé sur le montant réellement payé pour les produits, après réduction.</li>
      <li>Les frais de livraison ne rapportent pas de Fruwies.</li><li>Crédités quand votre commande est livrée et payée.</li>
      <li>100 Fruwies = 5 € de réduction sur vos produits.</li><li>Vos Fruwies n'expirent jamais.</li></ul></div>
    <div class="panel"><h3>Exemples</h3><div class="tablewrap" style="border:0"><table><thead><tr><th>Produits payés</th><th>Fruwies gagnés</th></tr></thead><tbody>
      ${[990,1280,2550,3999,4000,5000,10000].map(c=>`<tr><td class="num">${eur(c)}</td><td class="num"><span class="fw">${fwFromCents(c)}</span></td></tr>`).join('')}</tbody></table></div></div>
  </div>
</div>`;

/* ---- Connexion / inscription (utilisé par le site et l'application) ---- */
const CLON=()=>typeof CL!=='undefined'&&CL.on;
function authForms(prefix){
  if(CLON()&&S.recovery) return `<form class="panel" data-form="newpw" novalidate><h3>Nouveau mot de passe</h3>
      <p class="small muted">Choisissez votre nouveau mot de passe pour ${esc(S.recovery)}.</p>
      <label class="f" for="${prefix}n-pw">Nouveau mot de passe (8 caractères minimum)<input type="password" id="${prefix}n-pw" name="pw" autocomplete="new-password"></label>
      <label class="f" for="${prefix}n-pw2">Confirmez le mot de passe<input type="password" id="${prefix}n-pw2" name="pw2" autocomplete="new-password"></label>
      <div class="err" data-err aria-live="polite"></div>
      <button class="btn green" type="submit">Enregistrer et me connecter</button></form>`;
  const mode=S.authMode||'login';
  return `<div class="tabs" role="group" aria-label="Connexion ou inscription"><button data-act="authMode" data-id="login" aria-pressed="${mode==='login'}">Se connecter</button><button data-act="authMode" data-id="signup" aria-pressed="${mode==='signup'}">Créer un compte</button></div>
  ${mode==='login'?`<form class="panel" data-form="login" novalidate>
      <label class="f" for="${prefix}l-email">E-mail<input type="email" id="${prefix}l-email" name="email" autocomplete="email"></label>
      <label class="f" for="${prefix}l-pw">Mot de passe<input type="password" id="${prefix}l-pw" name="pw" autocomplete="current-password"></label>
      <div class="err" data-err aria-live="polite"></div>
      <button class="btn green" type="submit">Se connecter</button>
      <button class="link small" type="button" data-act="forgot" style="justify-self:start">Mot de passe oublié ?</button>
      ${(typeof CL!=='undefined'&&CL.on)?'<p class="small muted">Pas encore de compte ? Touchez « Créer un compte ».</p>':'<p class="small muted">Comptes de démonstration : <b>client.a@exemple.fr</b> ou <b>client.b@exemple.fr</b>, mot de passe <b>demo1234</b>.</p>'}
    </form>`
  :mode==='forgot'?(CLON()?`<form class="panel" data-form="forgot" novalidate>
      ${S.resetSent?`<p class="msg ok">Code envoyé à <b>${esc(S.resetSent)}</b>. Regardez aussi dans les courriers indésirables.</p>
      <input type="hidden" name="email" value="${esc(S.resetSent)}">
      <label class="f" for="${prefix}f-code">Code reçu par e-mail<input type="text" id="${prefix}f-code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="123456"></label>
      <label class="f" for="${prefix}f-pw">Nouveau mot de passe (8 caractères minimum)<input type="password" id="${prefix}f-pw" name="pw" autocomplete="new-password"></label>
      <label class="f" for="${prefix}f-pw2">Confirmez le mot de passe<input type="password" id="${prefix}f-pw2" name="pw2" autocomplete="new-password"></label>
      <div class="err" data-err aria-live="polite"></div>
      <button class="btn green" type="submit">Changer mon mot de passe</button>
      <button class="link small" type="button" data-act="resetAgain" style="justify-self:start">Renvoyer un code ou changer d'e-mail</button>`
      :`<p>Entrez votre e-mail : vous recevrez un code pour choisir un nouveau mot de passe.</p>
      <label class="f" for="${prefix}f-email">E-mail<input type="email" id="${prefix}f-email" name="email" autocomplete="email"></label>
      <div class="err" data-err aria-live="polite"></div>
      <button class="btn green" type="submit">Recevoir le code</button>`}
      <button class="link small" type="button" data-act="authMode" data-id="login" style="justify-self:start">‹ Retour à la connexion</button>
    </form>`:`<form class="panel" data-form="forgot" novalidate>
      <p>Entrez votre e-mail : sur le vrai site, vous recevrez un lien pour choisir un nouveau mot de passe.</p>
      <label class="f" for="${prefix}f-email">E-mail<input type="email" id="${prefix}f-email" name="email" autocomplete="email"></label>
      <label class="f" for="${prefix}f-pw">Nouveau mot de passe (démo)<input type="password" id="${prefix}f-pw" name="pw" autocomplete="new-password"></label>
      <div class="err" data-err aria-live="polite"></div>
      <button class="btn green" type="submit">Réinitialiser</button>
    </form>`)
  :`<form class="panel" data-form="signup" novalidate>
      <label class="f" for="${prefix}s-name">Nom et prénom<input type="text" id="${prefix}s-name" name="name" autocomplete="name"></label>
      <label class="f" for="${prefix}s-email">E-mail<input type="email" id="${prefix}s-email" name="email" autocomplete="email"></label>
      <label class="f" for="${prefix}s-phone">Téléphone (obligatoire : le livreur vous appelle si besoin)<input type="tel" id="${prefix}s-phone" name="phone" autocomplete="tel" inputmode="tel" required placeholder="06 12 34 56 78"></label>
      <label class="f" for="${prefix}s-pw">Mot de passe (8 caractères minimum)<input type="password" id="${prefix}s-pw" name="pw" autocomplete="new-password"></label>
      <label class="f" for="${prefix}s-code">Code de parrainage (facultatif)<input type="text" id="${prefix}s-code" name="code" placeholder="FRUWA-XXXX"></label>
      <div class="err" data-err aria-live="polite"></div>
      <button class="btn green" type="submit">Créer mon compte</button>
      <p class="small muted">Votre compte FRUWIES est créé automatiquement. Le même compte fonctionne sur le site et dans l'application.</p>
    </form>`}`;
}

V.compte=()=>{
  const a=me();
  if(!a) return `<div class="block narrow">${H1('Mon compte')}${authForms('c-')}</div>`;
  const b=balance(a.id), next=FW.BLOCK-(((b%FW.BLOCK)+FW.BLOCK)%FW.BLOCK), pct=b<0?0:(b%FW.BLOCK)/FW.BLOCK*100;
  const hist=S.ledger.filter(t=>t.acc===a.id).slice().reverse();
  const notifs=S.notifs.filter(n=>n.acc===a.id&&!n.seen);
  const filleuls=S.accounts.filter(x=>x.referredBy===a.id);
  const fav=S.fav[a.id], favT=fav?linesFrom(fav):null;
  const orders=S.orders.filter(o=>o.acc===a.id).slice().reverse();
  const shareText=`Je commande mes fruits et légumes chez FRUWA. Avec mon code ${a.code}, tu as 5 € de réduction sur ta première commande !`;
  return `<div class="block">
    <div style="display:flex;justify-content:space-between;align-items:end;gap:12px;flex-wrap:wrap">${H1('Bonjour '+esc(a.name.split(' ')[0]))}<button class="btn ghost sm" data-act="logout">Se déconnecter</button></div>
    ${notifs.map(n=>`<div class="notif"><span class="fw" aria-hidden="true"></span><span>${esc(n.text)}</span></div>`).join('')}
    ${notifs.length?`<button class="link small" data-act="seen" style="justify-self:start">Marquer comme lu</button>`:''}

    <div class="two even">
      <form class="panel" data-form="profile" novalidate>
        <h3>Mes informations</h3>
        <label class="f" for="pf-name">Nom et prénom<input type="text" id="pf-name" name="name" value="${esc(a.name)}" autocomplete="name"></label>
        <label class="f" for="pf-phone">Téléphone<input type="tel" id="pf-phone" name="phone" value="${esc(a.phone)}" autocomplete="tel"></label>
        <p class="small muted">E-mail : ${esc(a.email)}</p>
        <div class="err" data-err aria-live="polite"></div>
        <button class="btn green sm" type="submit" style="justify-self:start">Enregistrer</button>
      </form>
      <div class="panel">
        <h3>Mes adresses de livraison</h3>
        ${a.addresses.length?a.addresses.map((ad,i)=>`<div class="addr"><span>${esc(ad.address)}, ${esc(ad.cp)} ${esc(ad.city)}${i===0?' <span class="pill on">par défaut</span>':''}</span><button class="link small danger" data-act="delAddr" data-id="${ad.id}">Supprimer</button></div>`).join(''):'<p class="muted small">Aucune adresse enregistrée.</p>'}
        <form data-form="addr" class="fields" novalidate>
          <label class="f full" for="ad-address">Adresse<input type="text" id="ad-address" name="address" autocomplete="street-address"></label>
          <label class="f" for="ad-cp">Code postal<input type="text" id="ad-cp" name="cp" inputmode="numeric" maxlength="5" autocomplete="postal-code"></label>
          <button class="btn ghost sm" type="submit" style="align-self:end">Ajouter l'adresse</button>
          <div class="err full" data-err aria-live="polite"></div>
        </form>
      </div>
    </div>

    <h2>Mon programme FRUWIES</h2>
    <div class="fwcard ${b<0?'neg':''}">
      <span class="big num">${b<0?'Solde : ':'Vous possédez '}${nfw(b)}${b<0?'':' !'}</span>
      <p>${b>=FW.BLOCK?`Votre solde représente <b>${eur(valueOf(b))}</b> de réduction.`:b<0?'Votre solde est négatif suite à un remboursement.':'Continuez à commander chez FRUWA pour profiter de vos récompenses.'}</p>
      ${b>=0?`<div><div class="gauge" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${pct}%"></i></div><p class="small" style="margin-top:6px">Encore <b>${nfw(next)}</b> avant votre prochaine réduction de 5 €.</p></div>`:''}
      <div class="stats"><span><b class="num">${earnedTotal(a.id)}</b>Fruwies gagnés</span><span><b class="num">${usedTotal(a.id)}</b>Fruwies utilisés</span><span><b class="num">${eur(valueOf(Math.max(0,b)))}</b>de réduction disponible</span></div>
      ${b>=FW.BLOCK?`<a class="btn go" href="${totals().count?'#commande':'#produits'}">Utiliser mes Fruwies</a>`:''}
    </div>
    <h3>Historique de mes Fruwies</h3>
    ${hist.length?`<div class="tablewrap"><table><thead><tr><th>Date</th><th>Opération</th><th>Fruwies</th><th>Commande</th><th>Solde après</th><th>Motif</th></tr></thead><tbody>
      ${hist.map(t=>`<tr><td>${fmtDT(t.date)}</td><td>${esc(t.type)}</td><td class="num ${t.delta>=0?'plus':'minus'}">${t.delta>=0?'+':''}${t.delta}</td><td>${esc(t.order||'—')}</td><td class="num">${t.after}</td><td>${esc(t.reason)}</td></tr>`).join('')}
    </tbody></table></div>`:`<div class="panel"><p class="muted">Aucune opération pour l'instant.</p></div>`}

    <div class="two even">
      <div class="panel">
        <h3>Parrainage</h3>
        <p class="muted small">Votre filleul a 5 € de réduction sur sa première commande. Vous gagnez 50 Fruwies quand elle est livrée et payée.</p>
        <span class="code" style="justify-self:start">${esc(a.code)}</span>
        <div class="share"><button class="btn green sm" data-act="copyCode">Copier le code</button><a class="btn ghost sm" href="https://wa.me/?text=${encodeURIComponent(shareText)}" target="_blank" rel="noopener">WhatsApp</a><button class="btn ghost sm" data-act="copyMsg">Copier le message</button></div>
        ${filleuls.length?filleuls.map(f=>`<p class="small">${esc(f.name)} : ${S.ledger.some(t=>t.key==='ref:'+f.id)?'<span class="plus">+50 Fruwies reçus</span>':'en attente de sa première commande livrée et payée'}</p>`).join(''):'<p class="small muted">Aucun filleul pour l\'instant.</p>'}
      </div>
      <div class="panel">
        <h3>Mon panier favori</h3>
        ${fav&&favT.count?`${favT.ps.map(l=>`<div class="sumrow small"><span>${esc(l.p.name)} · ${qtyLabel(l.p,l.g)}</span><span class="num">${eur(l.c)}</span></div>`).join('')}${favT.bs.map(l=>`<div class="sumrow small"><span>${l.q} × ${bName(l.b)}</span><span class="num">${eur(l.c)}</span></div>`).join('')}
          <div class="total"><span>Total actuel</span><span class="num">${eur(favT.sub)}</span></div>
          <div class="share"><button class="btn go sm" data-act="favOrder">Le recommander</button><button class="link small danger" data-act="favDel">Supprimer</button></div>`
        :`<p class="muted small">Enregistrez une composition depuis votre panier pour la recommander en un clic.</p>`}
      </div>
    </div>

    ${(()=>{ const cur=orders.find(o=>o.status!=='Annulée'&&!(o.status==='Livrée'&&o.payment==='Confirmé')); if(!cur) return ''; const idx=STATUSES.indexOf(cur.status);
      return `<div class="panel"><h3>Suivi de ma commande ${esc(cur.id)}</h3><p class="small muted">Livraison ${fmtDate(fromIso(cur.date))} · ${esc(cur.city)}</p>
      <ol class="ap-timeline">${STATUSES.map((st,i)=>`<li class="${i<idx||(i===idx&&st==='Livrée')?'done':i===idx?'now':''}"><span><b>${st==='En attente'?'Commande reçue':st}</b></span></li>`).join('')}</ol>${codeBox(cur)}${editBtn(cur)}</div>` })()}
    <h3>Mes commandes</h3>
    ${orders.length?`<div class="tablewrap"><table><thead><tr><th>N°</th><th>Passée sur</th><th>Livraison</th><th>Produits payés</th><th>Statut</th><th>Fruwies</th><th>Mon avis</th><th></th></tr></thead><tbody>
      ${orders.map(o=>{const tx=S.ledger.find(t=>t.key==='earn:'+o.id);return `<tr><td>${esc(o.id)}</td><td>${o.source==='app'?'Application':'Site'}</td><td>${whenTxt(o)}</td><td class="num">${eur(paidProducts(o))}${o.promo?` <span class="small muted">(code ${esc(o.promo)})</span>`:''}</td><td>${esc(o.status)} · ${o.payment==='Confirmé'?'payée':'paiement à la livraison'}</td>
      <td>${o.status==='Annulée'?'<span class="muted">Aucun</span>':tx?`<span class="plus">+${tx.delta}</span>`:`<span class="muted">${fwFromCents(paidProducts(o))} après livraison</span>`}</td>
      <td>${o.status==='Livrée'?reviewBox(o):'<span class="muted small">après livraison</span>'}</td>
      <td>${canEdit(o)?`<button class="btn ghost sm" data-act="editOrder" data-id="${esc(o.id)}">Modifier</button> `:''}${o.items?`<button class="btn ghost sm" data-act="reorder" data-id="${esc(o.id)}">Recommander</button>`:''}</td></tr>`}).join('')}
    </tbody></table></div>`:'<p class="muted">Aucune commande.</p>'}
    <div class="panel" style="border-color:var(--danger-soft)">
      <h3>Supprimer mon compte</h3>
      <p class="small muted">Vos informations personnelles (nom, e-mail, téléphone, adresses) seront effacées. Vos Fruwies (${nfw(Math.max(0,b))}) seront perdus. Les commandes déjà payées restent enregistrées sans votre nom, car FRUWA doit les garder pour sa comptabilité.</p>
      <button class="btn ghost sm danger" data-act="delAccount" style="justify-self:start">${S.confirmDel==='account'?'Confirmer : supprimer définitivement mon compte':'Supprimer mon compte'}</button>
      ${S.confirmDel==='account'?'<button class="link small" data-act="cancelDel" style="justify-self:start">Annuler</button>':''}
    </div>
  </div>`;
};

function summaryRows(t,pz,city){
  return `<div class="sumrow"><span>Produits</span><span class="num">${eur(t.sub)}</span></div>
    ${pz.welcome?`<div class="sumrow disc"><span>Bienvenue (parrainage)</span><span class="num">−${eur(pz.welcome)}</span></div>`:''}
    ${pz.promo&&pz.promoDisc?`<div class="sumrow disc"><span>Code ${esc(pz.promo.promo.code)}</span><span class="num">−${eur(pz.promoDisc)}</span></div>`:''}
    ${pz.fwDisc?`<div class="sumrow disc"><span>Réduction Fruwies</span><span class="num">−${eur(pz.fwDisc)}</span></div>`:''}
    <div class="sumrow"><span>Quantité totale</span><span class="num">${weightTxt(t)}</span></div>
    ${(()=>{ const fee=pz.free?0:(city?deliveryFee(city,t.sub,false):null);
      return `<div class="sumrow"><span>Livraison${city&&!pz.free?' · '+esc(city):''}</span><span>${pz.free?`<b class="good">Offerte${pz.promo?.freeShip&&!freeBy(t.sub)?' (code promo)':''}</b>`:fee!=null?`<span class="num">${eur(fee)}</span>`:`<span class="muted">${city?'À confirmer':'Selon l\'adresse'}</span>`}</span></div>
    ${!pz.free?`<p class="small muted">${tarifText()}.${FREE_FROM>0?` Offerte dès ${eur(FREE_FROM)} de produits : encore ${eur(FREE_FROM-t.sub)}.`:''}</p>`:''}
    <div class="total"><span>${fee!=null?'Total à payer':'Produits à payer'}${estCart(t).length?' (estimé)':''}</span><span class="num">${estCart(t).length?'≈ ':''}${eur(pz.after+(fee||0))}${fee==null?' + livraison':''}</span></div>${estBox(estCart(t))}` })()}
    <p class="small">Cette commande vous rapportera <span class="fw">${nfw(fwFromCents(pz.after))}</span> après livraison et paiement.</p>`;
}
function promoBox(prefix,pz){
  return `<div class="row"><input type="text" id="${prefix}promo" placeholder="Code promo" value="${esc(S.promoApplied||S.promoInput||'')}" aria-label="Code promo" ${S.promoApplied?'readonly':''}>
    ${S.promoApplied?`<button class="btn ghost sm" type="button" data-act="promoRemove">Retirer</button>`:`<button class="btn ghost sm" type="button" data-act="promoApply" data-id="${prefix}promo">Appliquer</button>`}</div>
    ${S.promoApplied&&pz.promo?`<p class="msg ok">Code ${esc(pz.promo.promo.code)} : ${promoLabel(pz.promo.promo)}${pz.promo.promo.cumul?'':' (non cumulable avec les Fruwies)'}</p>`:''}
    ${S.promoApplied&&!pz.promo?`<p class="msg ko">${esc(pz.promoErr)}</p>`:''}`;
}

V.panier=()=>{
  const t=totals();
  if(!t.count) return `<div class="block">${H1('Mon panier')}<div class="panel"><p>Votre panier est vide.</p><div class="share"><a class="btn go" href="#produits">Choisir des produits</a>${S.fav[S.session]?'<button class="btn ghost" data-act="favOrder">Reprendre mon panier favori</button>':''}</div></div></div>`;
  const pz=pricing(S.session,t,{promoCode:S.promoApplied});
  return `<div class="block">${H1(S.editing?'Modifier ma commande':'Mon panier')}${editBanner()}
  <div class="two">
    <div class="panel">
      ${t.ps.map(({p,g,c})=>`<div class="line"><div class="mini">${pic(p,40)}</div>
        <div style="min-width:0"><b>${esc(p.name)}</b>${p.out?' <span class="pill off">Épuisé</span>':''}<div class="muted small num">${unitPriceTxt(p)}</div>${p.est?`<div class="small muted">${EST_NOTE}</div>`:''}</div>
        <div class="ctl" style="display:grid;gap:6px;justify-items:end">
          ${qtyBox(p,g,{idp:'c'})}
          <div style="display:flex;gap:12px;align-items:baseline"><button class="link small" data-act="prem" data-id="${p.id}">Supprimer</button>${p.est?'<span class="small muted">au poids réel</span>':`<b class="num">${eur(c)}</b>`}</div>
        </div></div>`).join('')}
      ${t.bs.map(({b,q,c})=>`<div class="line"><div class="mini">${crate(b,44)}</div>
        <div style="min-width:0"><b>${bName(b)}</b><div class="muted small num">${eur(b.pc)} · ≈ ${b.kg} kg</div></div>
        <div class="ctl" style="display:grid;gap:6px;justify-items:end"><div class="qty"><button data-act="bdec" data-id="${b.id}" aria-label="Retirer un">−</button><span class="num">${q}</span><button data-act="binc" data-id="${b.id}" aria-label="Ajouter un">+</button></div><b class="num">${eur(c)}</b></div></div>`).join('')}
      <div class="share"><a href="#produits" class="small">+ Ajouter d'autres produits</a>${S.session?`<button class="link small" data-act="favSave">${S.fav[S.session]?'Remplacer mon panier favori':'Enregistrer comme panier favori'}</button>`:''}</div>
    </div>
    <div class="panel">
      ${promoBox('p-',pz)}
      ${summaryRows(t,pz)}
      ${t.sub<MIN_ORDER?`<div class="bar"><i style="width:${t.sub/MIN_ORDER*100}%"></i></div><p class="small">Encore <b class="num">${eur(MIN_ORDER-t.sub)}</b> pour atteindre le minimum de ${eur(MIN_ORDER)} de produits.</p>`:''}
      <a class="btn go" href="#commande" ${t.sub<MIN_ORDER?'data-block="1" aria-disabled="true"':''}>${S.editing?'Continuer':'Commander'}</a>
    </div>
  </div></div>`;
};

V.commande=()=>{
  const t=totals(), a=me();
  if(!t.count) return `<div class="block">${H1('Commande')}<div class="panel"><p>Votre panier est vide.</p><a class="btn go" href="#produits" style="justify-self:start">Choisir des produits</a></div></div>`;
  if(!a) return `<div class="block narrow">${H1('Connectez-vous pour commander')}<p class="muted">Votre panier est gardé. Le compte sert à suivre vos commandes et à gagner des Fruwies.</p>${authForms('o-')}</div>`;
  if(!S.settings.open) return `<div class="block">${H1('Commandes fermées')}<p class="msg ko">Les commandes sont fermées pour le moment. Revenez bientôt !</p></div>`;
  const pz=pricing(a.id,t,{promoCode:S.promoApplied,fwUse:S.fwUse||0});
  const dates=checkoutDates(), eo=editingOrder(), ad=a.addresses[0]||{}, cp=S.cp||ad.cp||'', z=cp?zonesFor(cp):[], city=(z.includes(S.city)?S.city:z.includes(ad.city)?ad.city:z[0])||'';
  const canCode=!a.referredBy && activeOrders(a.id).length===0;
  return `<div class="block">${H1(eo?`Modifier la commande ${esc(eo.id)}`:'Valider ma commande')}${editBanner()}
  <form class="two" id="checkout" novalidate>
    <div class="panel" style="gap:26px">
      <fieldset><legend>1. Adresse de livraison</legend>
        ${a.addresses.length>1?`<label class="f" for="co-saved">Mes adresses<select id="co-saved" data-act="pickAddr">${a.addresses.map(x=>`<option value="${x.id}">${esc(x.address)}, ${esc(x.cp)} ${esc(x.city)}</option>`).join('')}</select></label>`:''}
        <div class="fields">
          <label class="f" for="co-cp">Code postal<input type="text" id="co-cp" inputmode="numeric" maxlength="5" autocomplete="postal-code" value="${esc(cp)}"></label>
          <label class="f" for="co-city">Commune<select id="co-city" data-act="pickCity">${(z.length?z:['—']).map(n=>`<option ${n===city?'selected':''}>${esc(n)}</option>`).join('')}</select></label>
          <label class="f full" for="co-address">Adresse<input type="text" id="co-address" autocomplete="street-address" placeholder="N° et rue, bâtiment, code d'accès" value="${esc(S.addr??ad.address??'')}"></label>
        </div>
        <label class="f" for="co-notes">Indications pour le livreur (facultatif)<textarea id="co-notes" rows="2" maxlength="200" placeholder="Code du portail, étage, interphone, « sonner fort »…">${esc(S.notes??ad.notes??'')}</textarea></label>
        <div id="co-cpMsg" aria-live="polite"></div>
      </fieldset>
      <fieldset><legend>2. Réductions</legend>
        <label class="f" for="o-promo">Code promo</label>${promoBox('o-',pz)}
        <p>Solde Fruwies : <span class="fw">${nfw(balance(a.id))}</span></p>
        ${pz.max>0?`<label class="f" for="co-fw">Utiliser mes Fruwies<select id="co-fw" data-act="fwUse">${Array.from({length:pz.max/FW.BLOCK+1},(_,k)=>k*FW.BLOCK).map(n=>`<option value="${n}" ${n===pz.fw?'selected':''}>${n?`${nfw(n)} = −${eur(valueOf(n))}`:'Ne pas utiliser'}</option>`).join('')}</select></label>`
          :`<p class="small muted">${!pz.fwAllowed?'Le code promo choisi n\'est pas cumulable avec les Fruwies.':'Il faut au moins 100 Fruwies pour obtenir 5 € de réduction.'}</p>`}
        ${canCode?`<label class="f" for="co-code">Code de parrainage (première commande)<div class="row"><input type="text" id="co-code" placeholder="FRUWA-XXXX" value="${esc(S.refInput||'')}"><button class="btn ghost sm" type="button" data-act="applyCode">Appliquer</button></div></label><div id="co-codeMsg" aria-live="polite"></div>`:''}
        ${pz.welcome?`<p class="msg ok">Réduction de bienvenue de ${eur(pz.welcome)} appliquée (parrainage).</p>`:''}
      </fieldset>
      <fieldset><legend>3. Paiement à la livraison</legend>
        <div class="choices" role="radiogroup" aria-label="Moyen de paiement">
          <label class="choice"><input type="radio" name="pay" value="Espèces" ${eo?.pay==='Carte (terminal)'?'':'checked'}><span><b>Espèces</b><small>Au livreur</small></span></label>
          <label class="choice"><input type="radio" name="pay" value="Carte (terminal)" ${eo?.pay==='Carte (terminal)'?'checked':''}><span><b>Carte bancaire</b><small>Terminal du livreur</small></span></label>
        </div>
        <p class="small muted">Vous payez le poids que vous avez choisi. Si nous en mettons un peu plus à la préparation, c'est offert !</p>
      </fieldset>
      <fieldset><legend>4. Si un produit manque</legend>
        <div class="choices" role="radiogroup" aria-label="Si un produit manque">${REPL.map((r,i)=>`<label class="choice"><input type="radio" name="repl" value="${esc(r)}" ${(eo&&REPL.includes(eo.repl)?r===eo.repl:i===2)?'checked':''}><span><b>${esc(r)}</b></span></label>`).join('')}</div>
      </fieldset>
    </div>
    <div class="panel" style="position:sticky;top:calc(130px + env(safe-area-inset-top,0px))">
      <h3>Récapitulatif</h3>
      ${t.ps.map(({p,g,c})=>`<div class="sumrow small"><span>${esc(p.name)} · ${qtyLabel(p,g)}</span><span class="num">${eur(c)}</span></div>`).join('')}
      ${t.bs.map(({b,q,c})=>`<div class="sumrow small"><span>${q} × ${bName(b)}</span><span class="num">${eur(c)}</span></div>`).join('')}
      ${summaryRows(t,pz,city)}
      <div id="co-fee" aria-live="polite"></div>
        <fieldset class="co-day"><legend><b>Jour de livraison</b></legend>
        <p class="small muted">Choisissez le jour${cleanSlots(S.settings.slots).length?' puis le créneau':''} où vous voulez être livré.</p>
        ${dates.length?'':'<p class="msg ko">Aucun jour de livraison disponible pour le moment.</p>'}<div class="choices" role="radiogroup" aria-label="Jour de livraison">${dates.map((d,i)=>{
          const full=dayFull(d), first=preDate(dates);
          return `<label class="choice"><input type="radio" name="date" value="${iso(d)}" ${i===first?'checked':''} ${full?'disabled':''}><span><b>${cap(DAYS[d.getDay()])} ${d.getDate()}</b>${full?'<small>Complet</small>':''}</span></label>`}).join('')}</div>
        <div class="slot-box" style="display:grid;gap:8px;margin-top:10px">${(f=>f>=0?slotPicker(iso(dates[f])):'')(preDate(dates))}</div>
      </fieldset>
      <div id="co-err" class="err" aria-live="polite"></div>
      <button class="btn go" type="submit">${eo?'Enregistrer les modifications':'Valider la commande'}</button>
    </div>
  </form></div>`;
};

V.confirmation=()=>{
  const o=(S.lastOrder&&S.orders.find(x=>x.id===S.lastOrder&&x.acc===S.session))||S.orders.filter(x=>x.acc===S.session).pop(), ed=!!(o&&S.lastEdited&&S.lastOrder===o.id);
  if(!o) return `<div class="panel"><p>Aucune commande récente.</p><a href="#produits">Voir les produits</a></div>`;
  return `<div class="block narrow" style="max-width:640px">
    <span class="tag">Commande ${esc(o.id)} · maquette</span>
    ${H1(ed?'Commande modifiée':'Merci, c\'est commandé !')}${editBtn(o)}
    <div class="panel">
      <p>Livraison <b>${whenTxt(o)}</b> à ${esc(o.address)}, ${esc(o.city)}.</p>
      ${o.lines.map(l=>`<div class="sumrow small"><span>${lineTxt(l)}</span><span class="num">${eur(l.c)}</span></div>`).join('')}
      ${o.ddDisc?`<div class="sumrow disc"><span>${esc(o.dd?.name||'Réduction')} (−${o.dd?.pct} %)</span><span>−${eur(o.ddDisc)}</span></div>`:''}
      ${o.welcome?`<div class="sumrow disc"><span>Bienvenue</span><span>−${eur(o.welcome)}</span></div>`:''}
      ${o.promoDisc?`<div class="sumrow disc"><span>Code ${esc(o.promo)}</span><span>−${eur(o.promoDisc)}</span></div>`:''}
      ${o.fwDisc?`<div class="sumrow disc"><span>Fruwies (${o.fwUse})</span><span>−${eur(o.fwDisc)}</span></div>`:''}
      ${(()=>{const d=amountDue(o);return `<div class="sumrow"><span>Livraison</span><span>${d.fee==null?'À confirmer':d.fee?eur(d.fee):'Offerte'}</span></div>
      <div class="total"><span>À payer à la livraison (${esc(o.pay)})</span><span class="num">${estOrder(o).length?'≈ ':''}${d.fee==null?eur(d.prod)+' + livraison':eur(d.total)}</span></div>${estBox(estOrder(o))}`})()}
      <p class="small">Vous gagnerez <span class="fw">${nfw(fwFromCents(paidProducts(o)))}</span> dès que la commande sera livrée et payée.</p>
    </div>
    <p class="msg ok">Un e-mail de confirmation a été envoyé à ${esc(o.email||me()?.email||'')}.</p>
    <details><summary class="small" style="cursor:pointer">Voir l'e-mail (aperçu : dans la maquette, rien n'est réellement envoyé)</summary>${mailHTML(o)}</details>
    <div class="share"><a class="btn green" href="#compte">Mon compte</a><a class="btn ghost" href="#app">Suivre dans l'application</a></div>
  </div>`;
};

/* ================= PAGES LÉGALES (modèles à compléter et à faire relire) ================= */
const TODO=t=>`<span class="todo">[${t} : à compléter]</span>`;
const legalHead=(t,todo)=>!todo?H1(t):`<span class="tag or">Modèle à compléter</span>${H1(t)}<p class="msg info">Les passages en orange sont à remplir avec vos vraies informations. Faites relire ces pages par un professionnel (juriste, expert-comptable ou CCI) avant la mise en ligne.</p>`;
V.mentions=()=>`<div class="block legal">${legalHead('Mentions légales')}
  <h2>Éditeur du site</h2><p>Wahil BAADI, entrepreneur individuel (micro-entreprise), exerçant sous le nom commercial WB. FRUWA est la marque du site et de l'application.<br>Adresse : 3 passage Romaine Laureri, 83210 Solliès-Pont<br>SIRET : 999 410 582 00012 · RCS Toulon 999 410 582<br>TVA non applicable, art. 293 B du CGI<br>E-mail : <a href="mailto:fruwa@outlook.fr">fruwa@outlook.fr</a> · Téléphone : <a href="tel:+33749810893">07 49 81 08 93</a></p>
  <h2>Directeur de la publication</h2><p>Wahil BAADI</p>
  <h2>Hébergement</h2><p>Site : Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis · +1 650 319 8930.<br>Données et comptes : Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapour 049513 · contact : supabase.com/contact-us. Serveurs situés à Zurich (Suisse).</p>
  <h2>Propriété</h2><p>Les textes, logos, personnages et visuels FRUWA ne peuvent pas être réutilisés sans autorisation.</p></div>`;
V.cgv=()=>`<div class="block legal">${legalHead('Conditions générales de vente',true)}
  <h2>1. Qui sommes-nous</h2><p>Les présentes conditions s'appliquent aux commandes passées sur le site et l'application FRUWA, édités par Wahil BAADI, entrepreneur individuel, nom commercial WB (voir les <a href="#mentions">mentions légales</a>).</p>
  <h2>2. Commande</h2><ul><li>Un compte client est nécessaire pour commander.</li><li>Vous pouvez modifier votre commande (produits, jour, créneau, adresse, indications, paiement) jusqu'à minuit la veille de la livraison, depuis « Mon compte » ou l'application. Une commande ne peut pas être annulée.</li>${MIN_ORDER>0?`<li>Minimum de commande : ${eur(MIN_ORDER)} de produits.</li>`:''}<li>Commande avant ${CUTOFF_H} h la veille pour une livraison le lendemain (ou un jour suivant au choix), selon les jours de livraison proposés et dans la limite des places disponibles.</li><li>Les produits sont vendus au poids (par tranches de 50 g) ou à la pièce, selon le produit.</li></ul>
  <h2>3. Prix</h2><p>Les prix sont indiqués en euros (TVA non applicable, art. 293 B du CGI). Le prix payé est celui affiché au moment de la commande, pour le poids ou le nombre de pièces choisi.</p>
  <h2>4. Poids</h2><p>Vous payez le poids que vous avez choisi. FRUWA met toujours au moins ce poids. S'il y en a un peu plus à la préparation, c'est offert.</p>
  <h2>5. Produit manquant</h2><p>Si un produit n'est pas disponible, FRUWA suit le choix fait à la commande :</p><ul><li><b>Remplacer par un produit proche</b> : vous ne payez jamais plus que le prix du produit commandé.</li><li><b>Ne pas remplacer</b> : le produit est retiré et vous ne le payez pas.</li><li><b>M'appeler avant</b> : nous vous appelons. Sans réponse, le produit n'est pas remplacé et vous ne le payez pas.</li></ul>
  <h2>6. Livraison</h2><ul><li>Zones livrées : ${ZONES.map(z=>esc(z[0])).join(', ')}.</li><li>${esc(tarifText())}.${FREE_FROM>0?` Livraison offerte dès ${eur(FREE_FROM)} de produits.`:''}</li><li>Vous choisissez votre jour et votre créneau à la commande. Le livreur peut vous prévenir quand il arrive.</li><li>À la remise, vous donnez au livreur votre code de livraison (visible dans « Mes commandes »).</li><li>Si vous êtes absent, le livreur vous appelle et attend 5 minutes. Sans réponse, la commande n'est pas livrée et rien ne vous est demandé. Nous vous écrivons ensuite par e-mail pour convenir d'une autre livraison.</li><li>Après 2 absences sans prévenir, FRUWA peut refuser vos prochaines commandes.</li></ul>
  <h2>7. Paiement</h2><p>Le paiement se fait uniquement à la livraison, en espèces ou par carte bancaire sur le terminal du livreur.</p>
  <h2>8. Rétractation</h2><p>Le droit de rétractation ne s'applique pas aux denrées périssables, qui peuvent se détériorer rapidement (article L221-28 du Code de la consommation).</p><ul><li>Au moment de la remise, vous pouvez refuser un produit abîmé : il n'est pas facturé.</li><li>Si vous découvrez un problème après la livraison (produit abîmé, manquant ou erroné), écrivez-nous dans les 24 h à <a href="mailto:fruwa@outlook.fr">fruwa@outlook.fr</a>, avec votre numéro de commande et une photo. Après vérification, le produit est remplacé lors de votre prochaine livraison ou remboursé.</li></ul>
  <h2>9. Programme FRUWIES et parrainage</h2><ul><li>1 € dépensé en produits = 1 Fruwie, arrondi à l'euro supérieur, crédité après livraison et paiement. Les frais de livraison ne rapportent pas de Fruwies.</li><li>100 Fruwies = 5 € de réduction sur les produits. Les Fruwies n'expirent pas.</li><li>Parrainage : 5 € de réduction sur la première commande du filleul ; 50 Fruwies pour le parrain quand cette commande est livrée et payée.</li></ul>
  <h2>10. Codes promo</h2><p>Chaque code a ses propres conditions (montant minimum, dates, nombre d'utilisations), affichées quand il est appliqué. Sauf mention contraire, il s'applique aux produits et pas à la livraison.</p>
  <h2>11. Réclamations et litiges</h2><ol><li>Écrivez-nous d'abord par e-mail à <a href="mailto:fruwa@outlook.fr">fruwa@outlook.fr</a>, avec votre numéro de commande et le problème.</li><li>Nous vous recontactons pour trouver une solution à l'amiable.</li><li>Si aucune solution n'est trouvée, vous pouvez saisir gratuitement le médiateur de la consommation : ${TODO('nom et site du médiateur auquel vous adhérez (obligatoire)')}.</li></ol></div>`;
V.confidentialite=()=>`<div class="block legal">${legalHead('Confidentialité et cookies')}
  <p>Cette politique s'applique au site FRUWA et aux applications FRUWA pour Android et iPhone. Responsable : l'éditeur indiqué dans les <a href="#mentions">mentions légales</a>.</p>
  <h2>Les données que nous gardons</h2><p>Votre nom, e-mail, téléphone, adresses de livraison, commandes, avis et votre solde de Fruwies. Si vous acceptez les notifications dans l'application, nous gardons aussi un identifiant technique de votre appareil, qui sert uniquement à vous envoyer les messages liés à vos commandes (commande reçue, livreur en route…). Elles servent uniquement à préparer et livrer vos commandes, à gérer votre compte et le programme FRUWIES.</p>
  <h2>Ce que nous ne collectons pas</h2><p>Pas de géolocalisation, pas d'accès à vos contacts, à votre appareil photo ou à vos fichiers. Pas de publicité, pas de revente de données, pas de cookie publicitaire ni de traceur.</p><h2>Compteur de visites</h2><p>Pour connaître le nombre de visiteurs, l'appareil note seulement la date du jour de sa dernière visite et ajoute 1 à un compteur global (une fois par jour). Aucun nom, aucune adresse IP, aucun identifiant n'est enregistré : ce compteur ne permet pas de savoir qui a visité.</p>
  <h2>Avec qui elles sont partagées</h2><p>Avec personne à des fins commerciales. Seuls l'équipe FRUWA (livreurs, administration) et nos prestataires techniques y ont accès, pour faire fonctionner le service : Supabase (base de données, comptes et envoi des e-mails de connexion), Cloudflare (hébergement du site), et, pour les notifications, Apple (iPhone) ou Google (Android). Les données circulent de façon chiffrée (HTTPS). Vos données sont stockées en Suisse (Zurich), un pays reconnu par l'Union européenne comme offrant un niveau de protection équivalent au RGPD.</p>
  <h2>Combien de temps</h2><p>Tant que votre compte existe. Si vous le supprimez, vos informations personnelles sont effacées. Les commandes payées restent enregistrées sans votre nom, car FRUWA doit les garder pour sa comptabilité. Les factures et pièces comptables sont conservées 10 ans, comme l'exige la loi (article L123-22 du Code de commerce).</p>
  <h2>Supprimer votre compte</h2><p>Dans l'application ou sur le site : « Mon compte », puis « Supprimer mon compte ». La suppression est immédiate. Vous pouvez aussi nous écrire : <a href="mailto:fruwa@outlook.fr">fruwa@outlook.fr</a>.</p>
  <h2>Vos droits</h2><p>Vous pouvez voir et modifier vos informations dans « Mon compte », et supprimer votre compte à tout moment. Vous pouvez désactiver les notifications dans les réglages de votre téléphone. Pour toute question : <a href="mailto:fruwa@outlook.fr">fruwa@outlook.fr</a>. Vous pouvez aussi saisir la CNIL (cnil.fr).</p>
  <h2>Enfants</h2><p>FRUWA s'adresse aux adultes. Il faut être majeur pour créer un compte et commander.</p>
  <h2>Cookies</h2><p>Le site n'utilise que ce qui est nécessaire à son fonctionnement : votre panier et votre connexion. Aucun cookie publicitaire ni de mesure d'audience. Si cela change, nous vous demanderons votre accord.</p></div>`;

/* ================= ADMINISTRATION ================= */
function adminTabs(){ const tabs=[['bord','Tableau de bord'],['commandes','Commandes'],['livraisons','Livraisons'],['achats','Liste d\'achats'],['tournee','Tournée'],['recettes','Livre des recettes'],['catalogues','Catalogues'],['produits','Produits'],['paniers','Paniers'],['promos','Codes promo'],['clients','Clients et Fruwies'],['avis','Avis'],['equipe','Équipe'],['reglages','Réglages']];
  return `<div class="tabs" role="group" aria-label="Rubriques">${tabs.map(([k,l])=>`<button data-act="adminTab" data-id="${k}" aria-pressed="${S.adminTab===k}">${l}</button>`).join('')}</div>` }
V.admin=()=>{
  if(!isStaffAdmin()) return `<div class="block narrow">${H1('Espace administrateur')}<p class="msg info">Connectez-vous avec un compte administrateur dans l'Espace pro.</p><a class="btn green" href="#pro" style="justify-self:start">Aller à l'Espace pro</a></div>`;
  const live=S.orders.filter(o=>o.status!=='Annulée'), ca=live.reduce((s,o)=>s+paidProducts(o)-o.refunded,0);
  const head=`<div style="display:flex;justify-content:space-between;align-items:end;gap:12px;flex-wrap:wrap"><div><span class="tag or">Espace administrateur</span><h1 style="font-size:clamp(1.8rem,6vw,2.6rem);margin-top:8px">Tableau de bord</h1></div>
    <label class="cb" for="ad-open"><input type="checkbox" id="ad-open" data-act="setOpen" ${S.settings.open?'checked':''}> Prise de commande ${S.settings.open?'ouverte':'fermée'}</label></div>
    <p class="small">Connecté : <b>${esc(staffMe().name)}</b> (administrateur) · <a href="#pro">Espace pro</a> · <button class="link small" data-act="staffLogout">Se déconnecter</button></p>
    ${(typeof CL!=='undefined'&&CL.on)?`<p class="${CL.ok===false?'msg ko':'msg ok'}">${CL.ok===false?'Connexion à la base impossible pour l\'instant : les commandes affichées peuvent être anciennes.':'Tout est en ligne : vous voyez les commandes de tous les téléphones. Vos changements de statut, de produits, de prix, de codes promo et de réglages arrivent sur tous les téléphones (en moins de 20 secondes).'}</p>${pushAdminForm()}`:`<p class="${SH.live?'msg ok':'msg info'}">${SH.live?'Connecté à la base partagée : vos changements de produits, prix, codes promo et réglages apparaissent tout de suite sur le site et dans l\'application, pour tous les visiteurs.':SH.stale?'La base partagée ne répond pas pour l\'instant : les données affichées peuvent être anciennes.':'Mode local : vos changements ne valent que pour ce navigateur (la base partagée n\'est disponible que sur claude.ai).'}</p>`}
    <div class="kpis">
      <div><span class="muted small">Commandes</span><b class="num">${live.length}</b></div>
      <div><span class="muted small">Produits encaissés</span><b class="num">${eur(ca)}</b></div>
      <div><span class="muted small">Panier moyen</span><b class="num">${live.length?eur(Math.round(live.reduce((s,o)=>s+o.sub,0)/live.length)):'—'}</b></div>
      <div><span class="muted small">Codes promo actifs</span><b class="num">${S.promos.filter(p=>p.active).length}</b></div>
    </div>${adminTabs()}`;
  return `<div class="block">${head}${({bord:adBord,commandes:adCommandes,livraisons:proTool,achats:adAchats,tournee:adTournee,recettes:adRecettes,avis:adAvis,catalogues:adCatalogues,produits:adProduits,paniers:adPaniers,promos:adPromos,clients:adClients,equipe:adEquipe,reglages:adReglages}[S.adminTab]||adCommandes)()}</div>`;
};
/* Téléphone du client, cliquable pour l'appeler (celui de la commande, sinon celui du compte) */
function telLink(o){ const t=String(o?.phone||acct(o?.acc)?.phone||'').trim(); if(!t) return '<span class="muted">pas de numéro</span>';
  return `<a href="tel:${esc(t.replace(/[^0-9+]/g,''))}" aria-label="Appeler ${esc(t)}">📞 ${esc(t)}</a>` }
function adCommandes(){
  return `<p class="small muted">Les commandes passées sur le site et dans l'application arrivent ici. Les Fruwies sont crédités quand la commande est « Livrée » et le paiement « Confirmé ». Le client voit le nouveau statut tout de suite.</p>
  ${S.orders.length?`<div class="tablewrap"><table><thead><tr><th>N°</th><th>Source</th><th>Client</th><th>Livraison</th><th>Produits</th><th>Réductions</th><th>Statut</th><th>Paiement</th><th>Fruwies</th><th>Remboursement</th></tr></thead><tbody>
  ${S.orders.slice().reverse().map(o=>{const tx=S.ledger.filter(t=>t.order===o.id&&t.acc===o.acc&&(t.type===T.EARN||t.type===T.REFUND)).reduce((s,t)=>s+t.delta,0), credited=S.ledger.some(t=>t.key==='earn:'+o.id);
    const red=[o.welcome?`bienvenue −${eur(o.welcome)}`:'',o.promo?`${esc(o.promo)} ${o.promoDisc?'−'+eur(o.promoDisc):'(livraison)'}`:'',o.fwDisc?`Fruwies −${eur(o.fwDisc)}`:'',o.ddDisc?`${esc(o.dd?.name||'Réduction')} −${eur(o.ddDisc)}`:''].filter(Boolean).join('<br>')||'—';
    return `<tr><td>${esc(o.id)}${o.modified?`<br><span class="pill" title="Modifiée par le client le ${esc(fmtDT(o.modified))}">✏️ modifiée</span>`:''}</td><td>${o.source==='app'?'Appli':'Site'}</td><td>${esc(acct(o.acc)?.name)}<br><span class="small">${telLink(o)}</span></td><td>${whenTxt(o)}<br><span class="small muted">${esc(o.city)}</span></td><td class="num">${eur(o.sub)}</td><td class="small">${red}${o.refunded?`<br>remboursé ${eur(o.refunded)}`:''}</td>
    <td><select data-act="status" data-id="${esc(o.id)}" aria-label="Statut ${esc(o.id)}" ${o.status==='Annulée'||o.status==='Livrée'?'disabled':''}>${STATUSES.concat('Annulée').map(s=>`<option ${s===o.status?'selected':''}>${s}</option>`).join('')}</select>${o.codeOk?`<br><span class="small good" title="${esc(codeOkTxt(o))}">${o.codeOk.by==='admin'?'🔓 débloquée':'✓ code validé'}</span>`:o.status!=='Livrée'&&o.status!=='Annulée'?`<br><button class="btn ghost sm" type="button" data-act="unlock" data-id="${esc(o.id)}" title="Le livreur pourra valider la livraison sans le code du client">🔓 Débloquer sans code</button>`:''}</td>
    <td><select data-act="payment" data-id="${esc(o.id)}" aria-label="Paiement ${esc(o.id)}" ${o.status==='Annulée'||o.payment==='Confirmé'?'disabled':''}><option ${o.payment==='En attente'?'selected':''}>En attente</option><option ${o.payment==='Confirmé'?'selected':''}>Confirmé</option></select> <span class="small muted">${esc(o.pay)}</span></td>
    <td class="num">${credited?`<span class="plus">+${tx}</span>`:'<span class="muted">—</span>'}</td>
    <td>${o.status==='Livrée'&&paidProducts(o)-o.refunded>0?`<span class="row"><input type="text" inputmode="decimal" step="0.01" min="0" id="rf-${o.id}" placeholder="€" style="width:80px;padding:6px 8px" aria-label="Montant remboursé"><button class="btn ghost sm" type="button" data-act="refund" data-id="${esc(o.id)}">Rembourser</button></span>`:'<span class="muted">—</span>'}</td></tr>`}).join('')}
  </tbody></table></div>`:`<div class="panel"><p class="muted">Aucune commande. Passez une commande sur le site ou dans l'application : elle apparaîtra ici.</p></div>`}`;
}
/* ---- jours de livraison qui ont des commandes ---- */
function dayChoices(){ const ds=new Set(deliveryDates().slice(0,3).map(iso)); S.orders.filter(o=>o.status!=='Annulée').forEach(o=>ds.add(o.date)); return [...ds].sort() }
function daySelect(){ const ds=dayChoices(); if(!S.adDay||!ds.includes(S.adDay)) S.adDay=ds.find(d=>S.orders.some(o=>o.date===d&&o.status!=='Annulée'))||ds[0];
  return `<label class="f noprint" for="ad-day" style="max-width:320px">Jour de livraison<select id="ad-day" data-act="adDay">${ds.map(d=>{const n=S.orders.filter(o=>o.date===d&&o.status!=='Annulée').length;return `<option value="${d}" ${d===S.adDay?'selected':''}>${cap(fmtDate(fromIso(d)))} · ${n} commande${n>1?'s':''}</option>`}).join('')}</select></label>` }
function purchaseList(day){
  const os=S.orders.filter(o=>o.date===day&&o.status!=='Annulée'), map={}, bmap={}, old=os.filter(o=>!o.items).length;
  os.forEach(o=>{ (o.items||[]).forEach(it=>{ const k=keyOf(it.id,it.unit); (map[k]||(map[k]={id:it.id,name:it.name,unit:it.unit,q:0,n:0,est:!!it.est,g:0})); if(it.est) map[k].g+=it.wr||(it.pw*it.q); map[k].q+=it.q; map[k].n++ }); (o.baskets||[]).forEach(b=>{ bmap[b.id]=(bmap[b.id]||0)+b.q }) });
  const rows=Object.values(map).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  return {os,rows,baskets:Object.entries(bmap).map(([id,q])=>({b:bsk(id),q})).filter(x=>x.b),old};
}
const qtyTxt=it=>it.unit==='piece'?`${it.q} pièce${it.q>1?'s':''}${it.est?` (≈ ${kg(it.g)})`:''}`:kg(it.q);
function adAchats(){
  const day=(daySelect(), S.adDay), {os,rows,baskets,old}=purchaseList(day);
  const cost=it=>{ if(it.est){ const c=S.costs[it.id]; return c==null?null:Math.round(c*it.g/1000) } const c=S.costs[keyOf(it.id,it.unit)]; return c==null?null:(it.unit==='piece'?c*it.q:Math.round(c*it.q/1000)) }, tot=rows.reduce((s,it)=>s+(cost(it)||0),0), miss=rows.some(it=>cost(it)==null);
  return `<p class="small muted noprint">Tout ce qu'il faut acheter chez vos fournisseurs pour les commandes du jour choisi, produit par produit. Les commandes annulées ne comptent pas.</p>
  ${daySelect()}
  <h2>Liste d'achats · ${cap(fmtDate(fromIso(day)))}</h2>
  ${os.length?`<div class="tablewrap"><table><thead><tr><th>Produit</th><th>Quantité totale</th><th>Dans</th><th>Coût d'achat estimé</th></tr></thead><tbody>
    ${rows.map(it=>`<tr><td><b>${esc(it.name)}</b></td><td class="num"><b>${qtyTxt(it)}</b></td><td class="small">${it.n} commande${it.n>1?'s':''}</td><td class="num">${cost(it)==null?'<span class="muted small">prix d\'achat à saisir</span>':eur(cost(it))}</td></tr>`).join('')}
    </tbody></table></div>
    ${baskets.length?`<div class="panel"><h3>Paniers à composer</h3>${baskets.map(x=>`<p>${x.q} × ${bName(x.b)} <span class="small muted">(≈ ${String(x.b.kg).replace('.',',')} kg chacun${x.b.comp?` : ${esc(x.b.comp)}`:', composition à définir'})</span></p>`).join('')}</div>`:''}
    <p><b>Coût d'achat estimé : ${eur(tot)}</b>${miss?' <span class="small muted">(sans les produits dont le prix d\'achat n\'est pas saisi)</span>':''}</p>
    ${old?`<p class="small muted">${old} ancienne${old>1?'s':''} commande${old>1?'s':''} sans détail produit ne ${old>1?'sont':'est'} pas comptée${old>1?'s':''}.</p>`:''}
    <div class="share noprint"><button class="btn green sm" data-act="copyAchats">Copier la liste (pour l'envoyer à un fournisseur)</button><button class="btn ghost sm" data-act="print">Imprimer</button></div>`
  :'<div class="panel"><p class="muted">Aucune commande pour ce jour.</p></div>'}`;
}
function adTournee(){
  const day=(daySelect(), S.adDay), os=S.orders.filter(o=>o.date===day&&o.status!=='Annulée').sort((a,b)=>String(a.slot||'~').localeCompare(String(b.slot||'~'))||a.city.localeCompare(b.city,'fr')||String(a.address).localeCompare(String(b.address),'fr'));
  const totalDue=os.filter(o=>o.payment!=='Confirmé').reduce((s,o)=>s+amountDue(o).total,0);
  return `<p class="small muted noprint">La feuille du livreur : toutes les livraisons du jour, rangées par commune, avec ce qu'il faut savoir et encaisser.</p>
  ${daySelect()}
  <h2>Tournée · ${cap(fmtDate(fromIso(day)))} · ${os.length} livraison${os.length>1?'s':''}</h2>
  ${os.length?`<div class="tablewrap"><table class="tour"><thead><tr><th>#</th><th>Client</th><th>Adresse</th><th>À savoir</th><th>À encaisser</th><th>Fait</th></tr></thead><tbody>
    ${os.map((o,i)=>{const c=acct(o.acc), d=amountDue(o), paid=o.payment==='Confirmé';return `<tr><td class="num">${i+1}<br><span class="small muted">${esc(o.id)}</span></td>
      <td><b>${esc(c?.name||'')}</b><br>${telLink(o)}</td>
      <td>${esc(o.address)}<br>${esc(o.cp||'')} ${esc(o.city)}</td>
      <td class="small">${o.notes?`<b>${esc(o.notes)}</b><br>`:''}Si manque : ${esc(o.repl||'—')}<br>${weightTxt({grams:o.grams||0,pieces:(o.items||[]).filter(x=>x.unit==='piece').reduce((s,x)=>s+x.q,0)})}</td>
      <td class="num">${paid?'<span class="good">Réglé</span>':`<b>${d.fee==null?eur(d.prod)+' + livr.':eur(d.total)}</b><br><span class="small">${esc(o.pay)}</span>`}</td>
      <td>${o.status==='Livrée'?'<span class="good">✓ Livrée</span>':'☐'}</td></tr>`}).join('')}
    </tbody></table></div>
    <p><b>Total à encaisser : ${eur(totalDue)}</b> <span class="small muted">(hors frais de livraison à confirmer)</span></p>
    <div class="share noprint"><button class="btn green sm" data-act="copyTournee">Copier la tournée</button><button class="btn ghost sm" data-act="print">Imprimer</button></div>`
  :'<div class="panel"><p class="muted">Aucune livraison ce jour-là.</p></div>'}`;
}
/* Tableau de bord : chiffres de l'activité, prochaines livraisons, stock limité, meilleures ventes */
function adBord(){
  const now=new Date(), today=iso(now), d7=new Date(now); d7.setDate(d7.getDate()-6); const from7=iso(d7), month=today.slice(0,7);
  const caFrom=S.settings.caFrom||'', after=t=>!caFrom||String(t||'')>=caFrom;
  const live=S.orders.filter(o=>o.status!=='Annulée'), rec=recettes().filter(r=>after(r.at)), liveCA=live.filter(o=>after(o.created));
  const per=test=>{ const os=liveCA.filter(o=>test(String(o.created||'').slice(0,10))), cash=rec.filter(r=>test(String(r.at).slice(0,10))).reduce((s,r)=>s+r.amount,0);
    return {n:os.length,cash,avg:os.length?Math.round(os.reduce((s,o)=>s+(o.sub||0),0)/os.length):0} };
  const P=[['Aujourd\'hui',per(k=>k===today)],['7 derniers jours',per(k=>k>=from7&&k<=today)],[cap(MONTHS[now.getMonth()])+' '+now.getFullYear(),per(k=>k.slice(0,7)===month)]];
  const todo=live.filter(o=>o.status==='En attente').length, prep=live.filter(o=>o.status==='À préparer').length, unpaid=live.filter(o=>o.status==='Livrée'&&o.payment!=='Confirmé').length;
  const days=[...new Set(deliveryDates().map(iso).concat(live.filter(o=>o.date>=today).map(o=>o.date)))].sort().slice(0,7);
  const slotsLine=d=>{ const xs=slotsFor(d); return xs.length?xs.map(x=>`${slotTxt(slotKey(x))} : ${slotCount(d,slotKey(x))}${x.cap!=null?' / '+x.cap:''}`).join('<br>'):'<span class="muted">—</span>' };
  const lim=S.products.filter(p=>p.dayMax>0), ld=days.slice(0,3);
  const since=new Date(now); since.setDate(since.getDate()-29); const s30=iso(since), top={};
  liveCA.filter(o=>String(o.created||'').slice(0,10)>=s30).forEach(o=>(o.items||[]).forEach(it=>{ const t=top[it.id]||(top[it.id]={name:it.name,g:0,pc:0,c:0,n:0});
    if(it.unit==='kg') t.g+=+it.q||0; else t.pc+=+it.q||0; t.c+=+it.c||0; t.n++ }));
  const best=Object.values(top).sort((a,b)=>b.c-a.c).slice(0,10), maxC=best[0]?.c||1;
  if(typeof CL!=='undefined'&&CL.on&&!S.visits&&!S.visitsLoading){ S.visitsLoading=true;
    CL.sb.rpc('admin_visits',{p_days:30}).then(({data,error})=>{ S.visitsLoading=false; S.visits=error?{err:/admin_visits|function/i.test(error.message||'')?'missing':'err'}:{rows:data||[]}; if(S.adminTab==='bord'||!S.adminTab) render(true) },()=>{ S.visitsLoading=false }) }
  const VR=S.visits?.rows||[], vsum=f=>VR.filter(r=>f(String(r.day).slice(0,10))).reduce((t,r)=>t+(r.web||0)+(r.app||0),0);
  const V=[['Aujourd\'hui',vsum(k=>k===today)],['7 derniers jours',vsum(k=>k>=from7&&k<=today)],['30 derniers jours',vsum(()=>true)]];
  const v14=[...Array(14)].map((_,i)=>{ const x=new Date(now); x.setDate(x.getDate()-13+i); const k=iso(x), r=VR.find(y=>String(y.day).slice(0,10)===k); return {k,n:r?(r.web||0)+(r.app||0):0} }), vmax=Math.max(1,...v14.map(x=>x.n));
  const visitsPanel=!(typeof CL!=='undefined'&&CL.on)?'':`<div class="panel"><h3>Visiteurs</h3>${S.visits?.err==='missing'?'<p class="small">Pour voir les visiteurs : collez le fichier <b>20-visites.sql</b> dans Supabase › SQL Editor.</p>':S.visits?.err?'<p class="small muted">Visiteurs indisponibles pour le moment.</p>':!S.visits?'<p class="small muted">Chargement…</p>':`
    <div class="kpis k3">${V.map(([l,n])=>`<div><span class="muted small">${l}</span><b class="num">${n}</b></div>`).join('')}</div>
    <div class="vis-bars" aria-label="Visiteurs des 14 derniers jours">${v14.map(x=>`<span title="${fmtDate(fromIso(x.k))} : ${x.n}" style="height:${Math.max(3,Math.round(x.n/vmax*100))}%"></span>`).join('')}</div>
    <p class="small muted">Site + applis, 14 derniers jours. Chaque téléphone ou ordinateur compte 1 fois par jour. Anonyme : on ne sait pas qui visite.</p>`}</div>`;
  const caTxt=caFrom?new Date(caFrom).toLocaleString('fr-FR',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
  return `<p class="small muted">Vue d'ensemble de l'activité. « Encaissé » vient du livre des recettes (livraisons encaissées) ; « Commandes » compte les commandes reçues, hors annulées.</p>
  <div class="panel"><p class="small">${caFrom?`Chiffres comptés depuis le <b>${caTxt}</b>.`:'Chiffres comptés depuis le début.'} Remettre à zéro ne supprime aucune commande et ne touche pas au livre des recettes.</p>
    <button class="btn ${S.confirmCa?'danger':'ghost'} sm" type="button" data-act="caReset">${S.confirmCa?'Confirmer : repartir de 0 maintenant':'Remettre les chiffres à zéro'}</button>${S.confirmCa?' <button class="link small" type="button" data-act="caResetNo">Annuler</button>':''}${caFrom&&!S.confirmCa?' <button class="link small" type="button" data-act="caAll">Revoir les chiffres depuis le début</button>':''}</div>
  <div class="bord-per">${P.map(([l,x])=>`<div class="panel"><h3>${l}</h3><div class="kpis k3"><div><span class="muted small">Encaissé</span><b class="num">${eur(x.cash)}</b></div><div><span class="muted small">Commandes</span><b class="num">${x.n}</b></div><div><span class="muted small">Panier moyen</span><b class="num">${x.n?eur(x.avg):'—'}</b></div></div></div>`).join('')}</div>
  ${visitsPanel}
  ${todo||prep||unpaid?`<div class="panel"><h3>À faire</h3>${todo?`<p>📥 <b>${todo}</b> commande${todo>1?'s':''} en attente <button class="link small" data-act="adminTab" data-id="commandes">Voir</button></p>`:''}${prep?`<p>🧺 <b>${prep}</b> commande${prep>1?'s':''} à préparer</p>`:''}${unpaid?`<p>💶 <b>${unpaid}</b> livraison${unpaid>1?'s':''} pas encore encaissée${unpaid>1?'s':''}</p>`:''}</div>`:''}
  <h2>Prochaines livraisons</h2>
  <div class="tablewrap"><table><thead><tr><th>Jour</th><th>Commandes</th><th>Créneaux</th><th>À encaisser</th><th></th></tr></thead><tbody>
    ${days.map(d=>{ const os=live.filter(o=>o.date===d), c=capFor(fromIso(d)), due=os.filter(o=>o.payment!=='Confirmé').reduce((s,o)=>s+amountDue(o).total,0);
      return `<tr><td><b>${cap(fmtDate(fromIso(d)))}</b></td><td class="num">${c<=0?'<span class="muted">pas de livraison</span>'+(os.length?` (${os.length})`:''):`${os.length} / ${c}${os.length>=c?' <span class="pill off">complet</span>':''}`}</td><td class="small">${slotsLine(d)}</td><td class="num">${os.length?eur(due):'—'}</td>
      <td>${os.length?`<button class="link small" data-act="bordGo" data-id="achats|${d}">Liste d'achats</button> · <button class="link small" data-act="bordGo" data-id="tournee|${d}">Tournée</button>`:''}</td></tr>` }).join('')}
  </tbody></table></div>
  ${lim.length?`<h2>Stock limité par jour</h2><div class="tablewrap"><table><thead><tr><th>Produit</th>${ld.map(d=>`<th>${cap(fmtDate(fromIso(d)))}</th>`).join('')}</tr></thead><tbody>
    ${lim.map(p=>`<tr><td><b>${esc(p.name)}</b> <span class="small muted">max ${limTxt(p,p.dayMax)}</span></td>${ld.map(d=>{ const u=dayUsed(p,d); return `<td class="num">${limTxt(p,u)}${u>=p.dayMax?' <span class="pill off">épuisé ce jour</span>':''}</td>` }).join('')}</tr>`).join('')}
  </tbody></table></div>`:''}
  <h2>Meilleures ventes · 30 derniers jours</h2>
  ${best.length?`<div class="tablewrap"><table><thead><tr><th>Produit</th><th>Quantité</th><th>Commandes</th><th>Ventes</th></tr></thead><tbody>
    ${best.map(t=>`<tr><td><b>${esc(t.name)}</b></td><td class="num">${[t.g?kg(t.g):'',t.pc?`${t.pc} pièce${t.pc>1?'s':''}`:''].filter(Boolean).join(' + ')}</td><td class="num">${t.n}</td><td class="num"><span class="bord-bar" style="width:${Math.max(4,Math.round(t.c/maxC*90))}px"></span>${eur(t.c)}</td></tr>`).join('')}
  </tbody></table></div><p class="small muted">Montants des produits au moment de la commande (avant pesée et réductions). Les paniers ne sont pas comptés ici.</p>`:'<div class="panel"><p class="muted">Pas encore de ventes sur les 30 derniers jours.</p></div>'}`;
}
/* Livre des recettes : chaque encaissement, dans l'ordre (obligatoire en micro-entreprise) */
function recettes(){
  const out=[];
  S.orders.filter(o=>o.payment==='Confirmé'&&o.status!=='Annulée').forEach(o=>{ const at=o.collected?.at||o.created, amt=o.collected?.amount??(paidProducts(o)+(amountDue(o).fee||0));
    out.push({at,id:o.id,client:acct(o.acc)?.name||'',nature:'Vente de fruits et légumes'+((amountDue(o).fee||0)?' + livraison':''),method:o.collected?.method||o.pay,amount:amt});
    (o.refunds||[]).forEach(r=>out.push({at:r.at,id:o.id,client:acct(o.acc)?.name||'',nature:'Remboursement',method:o.collected?.method||o.pay,amount:-r.c})) });
  return out.sort((a,b)=>a.at.localeCompare(b.at));
}
function adRecettes(){
  const all=recettes(), months=[...new Set(all.map(r=>r.at.slice(0,7)))].sort().reverse(); if(!S.adMonth||!months.includes(S.adMonth)) S.adMonth=months[0]||'';
  const list=all.filter(r=>r.at.slice(0,7)===S.adMonth), tot=list.reduce((s,r)=>s+r.amount,0), by=m=>list.filter(r=>r.method===m).reduce((s,r)=>s+r.amount,0);
  const mName=m=>{const [y,mo]=m.split('-');return `${cap(MONTHS[+mo-1])} ${y}`};
  return `<p class="small muted noprint">En micro-entreprise, vous devez tenir un livre des recettes : chaque somme encaissée, avec sa date, le client, la nature de la vente et le moyen de paiement. Il se remplit tout seul à chaque encaissement validé par un livreur ou par vous. Faites-le vérifier par votre comptable ou l'URSSAF.</p>
  ${months.length?`<label class="f noprint" for="ad-month" style="max-width:260px">Mois<select id="ad-month" data-act="adMonth">${months.map(m=>`<option value="${m}" ${m===S.adMonth?'selected':''}>${mName(m)}</option>`).join('')}</select></label>
  <h2>Livre des recettes · ${mName(S.adMonth)}</h2>
  <div class="tablewrap"><table><thead><tr><th>Date d'encaissement</th><th>N° de commande</th><th>Client</th><th>Nature</th><th>Paiement</th><th>Montant</th></tr></thead><tbody>
    ${list.map(r=>`<tr><td>${fmtDT(r.at)}</td><td>${esc(r.id)}</td><td>${esc(r.client)}</td><td>${esc(r.nature)}</td><td>${esc(r.method)}</td><td class="num ${r.amount<0?'minus':''}">${eur(r.amount)}</td></tr>`).join('')}
  </tbody></table></div>
  <div class="kpis"><div><span class="muted small">Total du mois</span><b class="num">${eur(tot)}</b></div><div><span class="muted small">Espèces</span><b class="num">${eur(by('Espèces'))}</b></div><div><span class="muted small">Carte</span><b class="num">${eur(by('Carte (terminal)'))}</b></div><div><span class="muted small">Opérations</span><b class="num">${list.length}</b></div></div>
  <div class="share noprint"><button class="btn green sm" data-act="exportRecettes">Copier le mois (CSV, pour le comptable)</button><button class="btn ghost sm" data-act="print">Imprimer</button></div>`
  :'<div class="panel"><p class="muted">Aucun encaissement pour l\'instant. Il apparaîtra ici dès qu\'une livraison sera encaissée.</p></div>'}`;
}
function adAvis(){
  const rv=S.orders.filter(o=>o.review).sort((a,b)=>b.review.at.localeCompare(a.review.at)), avg=rv.length?rv.reduce((s,o)=>s+o.review.stars,0)/rv.length:0;
  return `<p class="small muted">Après chaque livraison, le client peut donner une note de 1 à 5 étoiles et un commentaire, sur le site ou dans l'application. Seul vous les voyez.</p>
  ${rv.length?`<div class="kpis"><div><span class="muted small">Note moyenne</span><b class="num">${avg.toLocaleString('fr-FR',{maximumFractionDigits:1})} / 5</b></div><div><span class="muted small">Avis</span><b class="num">${rv.length}</b></div></div>
  <div class="tablewrap"><table><thead><tr><th>Date</th><th>Commande</th><th>Client</th><th>Note</th><th>Commentaire</th></tr></thead><tbody>
  ${rv.map(o=>`<tr><td>${fmtDT(o.review.at)}</td><td>${esc(o.id)}</td><td>${esc(acct(o.acc)?.name||'')}</td><td style="color:#E0A800;white-space:nowrap">${'★'.repeat(o.review.stars)}<span style="color:#D4D9D2">${'★'.repeat(5-o.review.stars)}</span></td><td>${esc(o.review.text)||'<span class="muted">—</span>'}</td></tr>`).join('')}
  </tbody></table></div>`:'<div class="panel"><p class="muted">Aucun avis pour l\'instant.</p></div>'}`;
}
function adProduits(){
  return `<p class="small muted">Les prix d'achat sont rangés à part : seuls les administrateurs les voient, jamais les clients. Prix de vente : exemples. Origines : à saisir d'après vos fournisseurs.</p>
    <p class="small"><b>Au poids et à la pièce :</b> le client peut choisir dès qu'un produit est vendu des deux façons. À la pièce, deux possibilités : un <b>prix fixe</b> (« Vente €/pièce »), ou, si cette case est vide, une <b>pièce pesée</b> : le client voit un prix estimé (prix au kilo × poids moyen) et le livreur pèse à la livraison ; le client paie le poids réel. Les poids moyens sont des estimations, à corriger selon tes produits. Vide le poids moyen pour ne pas proposer un produit à la pièce.${(()=>{const n=S.products.filter(p=>!hasPc(p)).length, k=S.products.filter(p=>!hasKg(p)).length; return (n?` <span class="todo">${n} produit${n>1?'s':''} sans prix à la pièce</span>`:'')+(k?` <span class="todo">${k} produit${k>1?'s':''} sans prix au kilo</span>`:'')})()}</p>
    ${(()=>{ const nop=S.products.filter(x=>modesOf(x).length===0), tmp=S.products.filter(x=>x.tmp);
      return (nop.length?`<div class="panel"><h3>${nop.length} produit${nop.length>1?'s':''} sans prix (cachés aux clients)</h3><p class="small">Met un prix provisoire pour les afficher tout de suite : <b>2,00 €/kg</b> au kilo, <b>1,00 €</b> à la pièce. Chaque produit est marqué « prix provisoire » jusqu'à ce que vous changiez son prix. Pensez à mettre les vrais prix avant le lancement.</p>
        <button class="btn ghost sm" type="button" data-act="tmpPrices">Mettre des prix provisoires</button></div>`:'')
      +(tmp.length?`<div class="panel"><p class="small"><span class="pill off">${tmp.length} prix provisoire${tmp.length>1?'s':''}</span> à remplacer par les vrais prix : ${tmp.map(x=>esc(x.name)).join(', ')}.</p></div>`:'') })()}
    ${(()=>{ const ids=new Set(S.products.map(x=>x.id)), miss=NOUVEAU_CATALOGUE.filter(x=>!ids.has(x.id)), inst=NOUVEAU_CATALOGUE.some(x=>ids.has(x.id));
      if(inst&&!miss.length) return '';
      if(inst) return `<div class="panel"><h3>Nouveaux produits à ajouter (${miss.length})</h3><p class="small">${miss.map(x=>esc(x.name)).join(', ')}. Vos produits et vos prix actuels ne changent pas. Sans prix, ces produits restent cachés aux clients.</p>
        <button class="btn ghost sm" type="button" data-act="catadd">Ajouter ces ${miss.length} produits</button></div>`;
      return `<div class="panel"><h3>Nouveau catalogue FRUWA (${NOUVEAU_CATALOGUE.length} produits dessinés)</h3><p class="small">Remplace <b>tous</b> les produits actuels par votre nouvelle liste (pommes Golden, Fuji, Royal Gala, poires, kakis, dattes…), avec leurs dessins. Les nouveaux produits n'ont <b>aucun prix</b> : ils restent cachés aux clients jusqu'à ce que vous saisissiez leur prix ci-dessous. Les commandes déjà passées ne changent pas.</p>
      <button class="btn ${S.confirmCat?'danger':'ghost'} sm" type="button" data-act="catnew">${S.confirmCat?`Confirmer : supprimer les produits actuels et installer les ${NOUVEAU_CATALOGUE.length}`:'Installer le nouveau catalogue'}</button>${S.confirmCat?' <button class="link small" type="button" data-act="catnewno">Annuler</button>':''}</div>` })()}
    <datalist id="sublist">${[...new Set(Object.values(SUB).concat(S.products.map(p=>p.sub).filter(Boolean)))].map(s=>`<option value="${esc(s)}">`).join('')}</datalist>
    <form class="panel" data-form="addProd" novalidate><h3>Ajouter un produit</h3><div class="grid3">
      <label class="f" for="np-name">Nom<input type="text" id="np-name" name="name" placeholder="Ex. Navets"></label>
      <label class="f" for="np-cat">Catalogue<select id="np-cat" name="cat">${cats().map(c=>`<option value="${c.id}" ${c.id===S.newCat?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="f" for="np-sub">Sous-catégorie<input type="text" id="np-sub" name="sub" list="sublist" placeholder="Ex. Racines et tubercules"></label>
      <label class="f" for="np-origin">Origine<input type="text" id="np-origin" name="origin" placeholder="Ex. France, Var"></label>
      <label class="f" for="np-shape">Visuel temporaire<select id="np-shape" name="shape"><option value="round">Rond</option><option value="oval">Ovale</option><option value="small">Petits fruits</option><option value="long">Allongé</option><option value="nut">Fruit sec</option><option value="olive">Olives</option><option value="grape">Grappe</option></select></label>
      <label class="f" for="np-color">Couleur du visuel<input type="color" id="np-color" name="color" value="#9C7650" style="height:46px;padding:4px;width:100%"></label>
      <label class="f" for="np-pk">Prix de vente au kilo (€)<input type="text" inputmode="decimal" id="np-pk" name="pk" step="0.01" min="0" placeholder="vide = pas au poids"></label>
      <label class="f" for="np-pp">Prix de vente à la pièce (€)<input type="text" inputmode="decimal" id="np-pp" name="pp" step="0.01" min="0" placeholder="vide = pas à la pièce"></label>
      <label class="f" for="np-buy">Prix d'achat au kilo (€)<input type="text" inputmode="decimal" id="np-buy" name="buy" step="0.01" min="0"></label>
      <label class="f" for="np-buyp">Prix d'achat à la pièce (€)<input type="text" inputmode="decimal" id="np-buyp" name="buyp" step="0.01" min="0"></label>
    </div><div class="err" data-err aria-live="polite"></div><button class="btn green sm" type="submit" style="justify-self:start">Ajouter le produit</button></form>
    <div class="tablewrap"><table><thead><tr><th>Produit</th><th>Photo</th><th>Catalogue</th><th>Sous-catégorie</th><th>Origine</th><th>Achat €/kg</th><th>Vente €/kg</th><th>Achat €/pièce</th><th>Vente €/pièce</th><th>Poids moyen d'une pièce (g)</th><th>Marge brute</th><th>Affiché d'abord</th><th>Visible</th><th>Épuisé</th><th>Max par jour de livraison</th><th>En avant</th><th></th></tr></thead><tbody>
    ${S.products.map(p=>{const buy=S.costs[p.id], buyp=S.costs[p.id+PC], money=c=>c!=null?(c/100).toFixed(2):'', mg=(sell,b,u)=>sell>0&&b!=null?`${eur(sell-b)}/${u} · ${Math.round((sell-b)/sell*100)} %`:'';
      const marg=[mg(p.pk,buy,'kg'),mg(p.pp,buyp,'pièce')].filter(Boolean).join('<br>');return `<tr><td>${esc(p.name)}${p.tmp?'<br><span class="pill off">prix provisoire</span>':''}</td>
      <td><div class="adm-photo"><span class="th">${pic(p,36)}</span><label class="btn ghost sm" for="img-${p.id}">${S.imgBusy===p.id?'Envoi…':okImg(p.img)?'Changer':'Ajouter une photo'}<input type="file" id="img-${p.id}" accept="image/*" data-act="pimg" data-id="${p.id}" hidden ${S.imgBusy?'disabled':''}></label>${okImg(p.img)?`<button class="link small danger" type="button" data-act="pimgdel" data-id="${p.id}">Retirer</button>`:''}</div></td>
      <td><select id="cat-${p.id}" data-act="pcat" data-id="${p.id}" aria-label="Catégorie ${esc(p.name)}">${cats().map(c=>`<option value="${c.id}" ${c.id===p.cat?'selected':''}>${esc(c.name)}</option>`).join('')}</select></td>
      <td><input type="text" list="sublist" id="sub-${p.id}" data-act="psub" data-id="${p.id}" value="${esc(p.sub)}" style="width:170px" aria-label="Sous-catégorie ${esc(p.name)}"></td>
      <td><input type="text" id="or-${p.id}" data-act="porigin" data-id="${p.id}" value="${esc(p.origin)}" placeholder="à renseigner" style="width:140px" aria-label="Origine ${esc(p.name)}"></td>
      <td><input type="text" inputmode="decimal" step="0.01" min="0" id="buy-${p.id}" data-act="pbuy" data-id="${p.id}" value="${money(buy)}" placeholder="à saisir" aria-label="Prix d'achat au kilo ${esc(p.name)}"></td>
      <td><input type="text" inputmode="decimal" step="0.01" min="0" id="pk-${p.id}" data-act="ppk" data-id="${p.id}" value="${p.pk>0?money(p.pk):''}" placeholder="pas au poids" aria-label="Prix de vente au kilo ${esc(p.name)}"></td>
      <td><input type="text" inputmode="decimal" step="0.01" min="0" id="buyp-${p.id}" data-act="pbuy" data-id="${p.id}${PC}" value="${money(buyp)}" placeholder="à saisir" aria-label="Prix d'achat à la pièce ${esc(p.name)}"></td>
      <td><input type="text" inputmode="decimal" step="0.01" min="0" id="pp-${p.id}" data-act="ppp" data-id="${p.id}" value="${p.pp>0?money(p.pp):''}" placeholder="pas à la pièce" aria-label="Prix de vente à la pièce ${esc(p.name)}"></td>
      <td><input type="number" step="1" min="0" id="pw-${p.id}" data-act="ppw" data-id="${p.id}" value="${p.pw>0?p.pw:''}" placeholder="—" style="width:80px" aria-label="Poids moyen d'une pièce de ${esc(p.name)} en grammes"></td>
      <td class="num small">${marg||'<span class="muted">—</span>'}</td>
      <td><select id="un-${p.id}" data-act="punit" data-id="${p.id}" aria-label="Mode affiché d'abord pour ${esc(p.name)}" ${modesOf(p).length<2?'disabled':''}><option value="kg" ${defMode(p)==='kg'?'selected':''}>au poids</option><option value="piece" ${defMode(p)==='piece'?'selected':''}>à la pièce</option></select></td>
      <td><input type="checkbox" id="vis-${p.id}" data-act="pvis" data-id="${p.id}" ${p.visible!==false?'checked':''} aria-label="Visible"></td>
      <td><input type="checkbox" id="out-${p.id}" data-act="pout" data-id="${p.id}" ${p.out?'checked':''} aria-label="Épuisé"></td>
      <td><input type="number" step="${limKg(p)?'0.5':'1'}" min="0" id="dm-${p.id}" data-act="pmax" data-id="${p.id}" value="${p.dayMax>0?(limKg(p)?String(p.dayMax/1000):p.dayMax):''}" placeholder="illimité" style="width:90px" aria-label="Maximum par jour de livraison pour ${esc(p.name)}"> <span class="small muted">${limKg(p)?'kg':'pièces'}</span></td>
      <td><input type="checkbox" id="fe-${p.id}" data-act="pfeat" data-id="${p.id}" ${p.featured?'checked':''} aria-label="Mis en avant sur l'accueil"></td>
      <td><button class="link small danger" data-act="pdel" data-id="${p.id}">${S.confirmDel===p.id?'Confirmer':'Supprimer'}</button></td></tr>`}).join('')}
    </tbody></table></div>
    <p class="small muted">« Épuisé » : le produit reste affiché mais ne peut plus être commandé. « Max par jour de livraison » : la quantité que vous pouvez fournir pour une même livraison (vide = sans limite) ; une fois atteinte, ce jour-là n'accepte plus ce produit (le client peut choisir un autre jour). « En avant » : il apparaît dans « En ce moment » sur l'accueil du site et de l'application (arrivages, produits de saison).</p>`;
}
function adPromos(){
  const list=S.promos.slice().sort((a,b)=>a.code.localeCompare(b.code));
  return `<p class="small muted">Les codes s'appliquent aux produits, jamais aux frais de livraison (sauf le type « Livraison offerte »). Le client les saisit dans son panier, sur le site comme dans l'application.</p>
  <form class="panel" data-form="addPromo" novalidate><h3>Créer un code promo</h3>
    <div class="grid4">
      <label class="f" for="pr-code">Code<input type="text" id="pr-code" name="code" placeholder="Ex. PRINTEMPS" style="text-transform:uppercase"></label>
      <label class="f" for="pr-type">Type<select id="pr-type" name="type"><option value="percent">Pourcentage</option><option value="amount">Montant en €</option><option value="freeship">Livraison offerte</option></select></label>
      <label class="f" for="pr-value">Valeur (% ou €)<input type="text" inputmode="decimal" id="pr-value" name="value" step="0.01" min="0"></label>
      <label class="f" for="pr-min">Minimum de produits (€)<input type="text" inputmode="decimal" id="pr-min" name="min" step="0.01" min="0" placeholder="aucun"></label>
      <label class="f" for="pr-start">Début<input type="date" id="pr-start" name="start"></label>
      <label class="f" for="pr-end">Fin<input type="date" id="pr-end" name="end"></label>
      <label class="f" for="pr-max">Utilisations max (total)<input type="number" id="pr-max" name="maxUses" step="1" min="0" placeholder="illimité"></label>
      <label class="f" for="pr-per">Par client<input type="number" id="pr-per" name="perClient" step="1" min="0" value="1"></label>
    </div>
    <div class="share"><label class="cb" for="pr-first"><input type="checkbox" id="pr-first" name="firstOrder"> Première commande uniquement</label>
      <label class="cb" for="pr-cumul"><input type="checkbox" id="pr-cumul" name="cumul"> Cumulable avec les Fruwies et la réduction de bienvenue</label>
      <label class="cb" for="pr-active"><input type="checkbox" id="pr-active" name="active" checked> Actif</label></div>
    <label class="f" for="pr-note">Note interne<input type="text" id="pr-note" name="note" placeholder="Ex. offre fête des mères"></label>
    <div class="err" data-err aria-live="polite"></div>
    <button class="btn green sm" type="submit" style="justify-self:start">Créer le code</button>
  </form>
  ${list.length?`<div class="tablewrap"><table><thead><tr><th>Code</th><th>Avantage</th><th>Conditions</th><th>Validité</th><th>Utilisations</th><th>Actif</th><th></th></tr></thead><tbody>
    ${list.map(p=>`<tr><td><b>${esc(p.code)}</b>${p.note?`<br><span class="small muted">${esc(p.note)}</span>`:''}</td><td>${promoLabel(p)}</td>
    <td class="small">${[p.min?`dès ${eur(p.min)}`:'',p.firstOrder?'1re commande':'',p.perClient?`${p.perClient}× par client`:'',p.cumul?'cumulable':'non cumulable'].filter(Boolean).join(' · ')}</td>
    <td class="small">${p.start||p.end?`${p.start?'du '+fmtShort(p.start):''} ${p.end?'au '+fmtShort(p.end):''}`:'sans limite'}</td>
    <td class="num">${promoUses(p.code)}${p.maxUses?' / '+p.maxUses:''}</td>
    <td><input type="checkbox" id="pa-${esc(p.code)}" data-act="promoActive" data-id="${esc(p.code)}" ${p.active?'checked':''} aria-label="Actif"></td>
    <td><button class="link small danger" data-act="promoDel" data-id="${esc(p.code)}">${S.confirmDel==='promo:'+p.code?'Confirmer':'Supprimer'}</button></td></tr>`).join('')}
  </tbody></table></div>`:'<p class="muted">Aucun code promo pour l\'instant.</p>'}
  <p class="small muted">Dans cette maquette, le nombre d'utilisations est compté sur les commandes de ce navigateur. Le vrai site les comptera sur le serveur, pour tous les clients.</p>`;
}
function adClients(){
  const sel=acct(S.adminAcc)||S.accounts[0], hist=sel?S.ledger.filter(t=>t.acc===sel.id).slice().reverse():[], alerts=unusual();
  return `<h2>Comptes clients</h2>
  <div class="tablewrap"><table><thead><tr><th>Client</th><th>E-mail</th><th>Téléphone</th><th>Inscrit le</th><th>Commandes</th><th>Dépensé</th><th>Solde Fruwies</th><th>Parrain</th><th></th></tr></thead><tbody>
    ${S.accounts.map(a=>{const os=activeOrders(a.id);return `<tr class="${a.id===sel?.id?'sel':''}"><td>${esc(a.name)}${a.deleted?` <span class="small muted">le ${fmtShort(iso(new Date(a.deletedAt)))}</span>`:''}</td><td>${esc(a.email)}</td><td>${esc(a.phone)}</td><td>${fmtShort(a.created)}</td><td class="num">${os.length}</td><td class="num">${eur(os.reduce((s,o)=>s+paidProducts(o),0))}</td><td class="num ${balance(a.id)<0?'minus':''}">${balance(a.id)}</td><td>${a.referredBy?esc(acct(a.referredBy)?.name):'—'}</td><td><button class="link small" data-act="adminAcc" data-id="${a.id}">Détails</button></td></tr>`}).join('')}
  </tbody></table></div>
  <h2>Gestion FRUWIES</h2>
  ${alerts.length?`<div class="panel"><h3>Opérations inhabituelles</h3>${alerts.map(x=>`<p class="alert">${esc(x)}</p>`).join('')}</div>`:`<p class="small muted">Aucune opération inhabituelle détectée.</p>`}
  <div class="two">
    <div class="panel"><h3>Historique · ${esc(sel?.name||'')}</h3>
      ${hist.length?`<div class="tablewrap" style="border:0"><table><thead><tr><th>N°</th><th>Date</th><th>Type</th><th>Fruwies</th><th>Solde après</th><th>Commande</th><th>Motif</th><th>Par</th></tr></thead><tbody>
      ${hist.map(t=>`<tr><td>${t.id}</td><td>${fmtDT(t.date)}</td><td>${esc(t.type)}</td><td class="num ${t.delta>=0?'plus':'minus'}">${t.delta>=0?'+':''}${t.delta}</td><td class="num">${t.after}</td><td>${esc(t.order||'—')}</td><td>${esc(t.reason)}</td><td>${esc(t.by)}</td></tr>`).join('')}
      </tbody></table></div>`:'<p class="muted">Aucune opération.</p>'}
    </div>
    <form class="panel" data-form="adjust" novalidate>
      <h3>Correction manuelle</h3>
      <label class="f" for="adj-acc">Client<select id="adj-acc" name="acc">${S.accounts.map(a=>`<option value="${a.id}" ${a.id===sel?.id?'selected':''}>${esc(a.name)} (${balance(a.id)})</option>`).join('')}</select></label>
      <label class="f" for="adj-n">Fruwies (+ pour ajouter, − pour retirer)<input type="number" id="adj-n" name="n" step="1" placeholder="Ex. 20 ou -20"></label>
      <label class="f" for="adj-r">Motif (obligatoire)<input type="text" id="adj-r" name="r" placeholder="Ex. geste commercial"></label>
      <div class="err" data-err aria-live="polite"></div>
      <button class="btn green sm" type="submit" style="justify-self:start">Enregistrer</button>
      <p class="small muted">Chaque correction est tracée avec la date et « ${ADMIN_NAME} ».</p>
    </form>
  </div>
  <div class="share"><button class="btn ghost sm" data-act="exportFw">Copier l'historique FRUWIES (CSV)</button>
    <span class="small ${checkConsistency()?'good':'minus'}">${checkConsistency()?'✓ Soldes et historique cohérents':'✗ Incohérence détectée'}</span></div>`;
}
function adPaniers(){
  const row=b=>`<tr><td><b>${bName(b)}</b>${b.set?'':'<br><span class="ex">EX.</span> <span class="small muted">valeurs d\'exemple</span>'}</td>
    <td><input type="text" inputmode="decimal" step="0.01" min="0" id="bkpc-${b.id}" data-act="bkPc" data-id="${b.id}" value="${(b.pc/100).toFixed(2)}" style="width:90px" aria-label="Prix de ${esc(bName(b))} en euros"></td>
    <td><input type="text" inputmode="decimal" step="0.1" min="0" id="bkkg-${b.id}" data-act="bkKg" data-id="${b.id}" value="${b.kg}" style="width:80px" aria-label="Poids de ${esc(bName(b))} en kg"></td>
    <td><input type="text" maxlength="300" id="bkcomp-${b.id}" data-act="bkComp" data-id="${b.id}" value="${esc(b.comp||'')}" placeholder="ex. pommes, bananes, oranges…" style="min-width:260px" aria-label="Composition de ${esc(bName(b))}"></td>
    <td><input type="checkbox" data-act="bkVis" data-id="${b.id}" ${b.visible!==false?'checked':''} aria-label="${esc(bName(b))} visible"></td></tr>`;
  return `<p class="small muted">Modifiez le prix, le poids et la composition de chaque panier. Chaque changement est enregistré dès que vous quittez la case, sur le site et dans l'application. Un panier décoché n'est plus proposé (il disparaît aussi des paniers en cours des clients). La mention « EX. » disparaît dès que vous modifiez le panier.</p>
  <div class="tablewrap"><table><thead><tr><th>Panier</th><th>Prix (€)</th><th>Poids (kg)</th><th>Composition</th><th>Visible</th></tr></thead><tbody>
  <tr><th colspan="5">100 % fruits</th></tr>${BASKETS.filter(b=>b.cat==='fruits').map(row).join('')}
  <tr><th colspan="5">Fruits et légumes</th></tr>${BASKETS.filter(b=>b.cat==='mixte').map(row).join('')}
  </tbody></table></div>`;
}
function adReglages(){
  const s=S.settings;
  const oa=openAtMs(), pre=prelaunch(), loc=oa?(d=>{ const z=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}` })(new Date(oa)):'';
  return `<div class="panel"><h3>Ouverture du site</h3>
    <p class="small">${pre?`<span class="pill">Écran d'attente affiché</span> Avant cette date, les visiteurs du site et de l'appli voient seulement l'écran « Ouverture ${esc(gateDay())} » avec le compte à rebours. Personne ne peut créer de compte ni commander. Vous (connecté à l'Espace pro) voyez le site normal. La boutique s'ouvre toute seule à l'heure indiquée.`:`<span class="pill on">Site ouvert</span> Les clients peuvent commander. Pour réafficher l'écran d'attente, choisissez une date à venir.`}</p>
    <label class="f" for="oa-dt">Date et heure d'ouverture<input type="datetime-local" id="oa-dt" value="${esc(loc)}"></label>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn green sm" type="button" data-act="openAtSave">Enregistrer la date</button>${pre?'<button class="btn ghost sm" type="button" data-act="openNow">Ouvrir maintenant</button>':''}</div></div>
  <div class="panel"><h3>Annonce sur l'accueil de l'appli</h3><p class="small">Un message affiché en haut de l'accueil, pour tous les clients (lancement, fermeture exceptionnelle, nouveauté…). Laissez vide pour ne rien afficher.</p>
    <label class="f" for="an-txt">Message (160 caractères maximum)<input type="text" id="an-txt" maxlength="160" value="${esc(s.announce||'')}" placeholder="Ex. Lancement lundi 11 janvier : premières livraisons !"></label>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn green sm" type="button" data-act="announceSave">Afficher</button>${s.announce?'<button class="btn ghost sm" type="button" data-act="announceOff">Retirer l\'annonce</button>':''}</div></div>
  <div class="panel"><h3>Remise à zéro avant le lancement</h3><p class="small">Efface <b>toutes</b> les commandes (${S.orders.length}), leurs avis et leurs codes, et le chiffre d'affaires qui va avec. Les numéros repartent à F-1001. Les clients, produits et réglages ne changent pas. À utiliser pour les commandes de test, <b>avant</b> le lancement : les vraies ventes doivent être gardées 10 ans.</p>
    <label class="f" for="rz-ok">Pour confirmer, tapez EFFACER<input type="text" id="rz-ok" autocomplete="off" autocapitalize="characters"></label>
    <button class="btn danger sm" type="button" data-act="resetOrders" ${S.rzBusy?'disabled':''}>${S.rzBusy?'Effacement…':'Effacer toutes les commandes'}</button></div>
  <form class="panel" data-form="settings" novalidate><h3>Règles de commande</h3>
    <div class="grid4">
      <label class="f" for="st-min">Commande minimum (€, 0 = aucun)<input type="text" inputmode="decimal" id="st-min" name="minOrder" step="0.5" min="0" value="${s.minOrder/100}"></label>
      <label class="f" for="st-free">Livraison offerte dès (€, 0 = jamais)<input type="text" inputmode="decimal" id="st-free" name="freeFrom" step="0.5" min="0" value="${s.freeFrom/100}"></label>
      <label class="f" for="st-cut">Heure limite (la veille)<input type="number" id="st-cut" name="cutoff" step="1" min="0" max="23" value="${s.cutoff}"></label>
      <label class="f" for="st-cap">Commandes max par jour<input type="number" id="st-cap" name="capacity" step="1" min="1" value="${s.capacity}"></label>
    </div>
    <h3>Limite par jour de la semaine</h3>
    <p class="small muted">Nombre de livraisons pour chaque jour : laisse vide pour la règle générale (${s.capacity}), mets <b>0</b> pour ne pas livrer ce jour-là (cours), ou un nombre plus grand pour livrer plus ce jour-là.</p>
    <div class="grid4" style="grid-template-columns:repeat(auto-fill,minmax(88px,1fr))">${[1,2,3,4,5,6,0].map(i=>`<label class="f" for="st-dc${i}">${cap(DAYS[i])}<input type="number" id="st-dc${i}" name="dc${i}" step="1" min="0" inputmode="numeric" value="${(s.dayCaps||[])[i]??''}" placeholder="${s.capacity}"></label>`).join('')}</div>
    <h3>Tarifs de livraison</h3>
    <div class="choices" role="radiogroup" aria-label="Mode de calcul">
      <label class="choice"><input type="radio" name="feeMode" value="flat" data-act="feeMode" ${s.feeMode==='flat'?'checked':''}><span><b>Tarif unique</b><small>Le même prix partout</small></span></label>
      <label class="choice"><input type="radio" name="feeMode" value="km" data-act="feeMode" ${s.feeMode!=='flat'?'checked':''}><span><b>Au kilomètre</b><small>Base + prix par km</small></span></label>
    </div>
    <div class="grid4 fee-flat" ${s.feeMode==='flat'?'':'hidden'}>
      <label class="f" for="st-flat">Tarif unique (€)<input type="text" inputmode="decimal" id="st-flat" name="flatFee" step="0.01" min="0" value="${isSet(s.flatFee)?(s.flatFee/100).toFixed(2):''}" placeholder="ex. 4,90"></label>
    </div>
    <div class="grid4 fee-km" ${s.feeMode==='flat'?'hidden':''}>
      <label class="f" for="st-base">Prix de base (€)<input type="text" inputmode="decimal" id="st-base" name="baseFee" step="0.01" min="0" value="${(s.baseFee/100).toFixed(2)}"></label>
      <label class="f" for="st-km">Prix par km (€)<input type="text" inputmode="decimal" id="st-km" name="perKm" step="0.01" min="0" value="${(s.perKm/100).toFixed(2)}"></label>
      <label class="f" for="st-max">Frais maximum (€, vide = aucun)<input type="text" inputmode="decimal" id="st-max" name="maxFee" step="0.01" min="0" value="${s.maxFee>0?(s.maxFee/100).toFixed(2):''}" placeholder="aucun"></label>
      <label class="f" for="st-origin">Ville de départ<input type="text" id="st-origin" name="origin" value="${esc(s.origin)}"></label>
    </div>
    <p class="small muted">${s.feeMode==='flat'?'Le tarif unique s\'applique à toutes les communes, sauf celles qui ont leur propre tarif fixe dans le tableau ci-dessous.':'Formule : prix de base + prix par km × distance routière (aller simple). Une commune avec un tarif fixe ignore la formule.'} ${s.freeFrom>0?`La livraison reste offerte dès ${eur(s.freeFrom)} de produits.`:'Livraison jamais offerte d\'office (sauf code promo).'}</p>
    <div class="err" data-err aria-live="polite"></div>
    <button class="btn green sm" type="submit" style="justify-self:start">Enregistrer les règles et les tarifs</button></form>
  <div class="panel"><h3>Réductions à la livraison</h3>
    <p class="small muted">Le livreur peut en appliquer une au moment de la remise (par exemple « Étudiant », sur présentation de la carte). Elle s'applique sur les produits, après les autres réductions. Les montants sont recalculés par le serveur.</p>
    ${cleanDD(s.deliveryDiscounts).length?`<div style="display:flex;flex-wrap:wrap;gap:8px">${cleanDD(s.deliveryDiscounts).map(x=>`<span class="tag">${esc(x.name)} · −${x.pct} % <button class="link small danger" data-act="ddDel" data-id="${esc(x.id)}" aria-label="Supprimer ${esc(x.name)}">✕</button></span>`).join('')}</div>`:'<p class="small muted">Aucune réduction pour l\'instant.</p>'}
    <form data-form="addDD" class="row" novalidate style="flex-wrap:wrap;gap:10px;align-items:end">
      <label class="f" for="dd-name">Nom<input type="text" id="dd-name" name="name" maxlength="40" placeholder="ex. Étudiant"></label>
      <label class="f" for="dd-pct">Réduction (%)<input type="number" id="dd-pct" name="pct" min="1" max="100" step="1" style="width:110px"></label>
      <button class="btn ghost sm" type="submit">Ajouter</button>
      <div class="err" data-err aria-live="polite" style="flex-basis:100%"></div>
    </form>
  </div>
  <div class="panel"><h3>Créneaux de livraison</h3>
    <p class="small muted">Le client choisit un créneau après le jour. Sans créneau, il choisit seulement le jour. « Max » = nombre de commandes au plus dans ce créneau (vide = pas de limite propre, seule la limite du jour compte).</p>
    ${cleanSlots(s.slots).length?`<div class="tablewrap" style="border:0"><table><thead><tr><th>Horaire</th><th>Jours</th><th>Max</th></tr></thead><tbody>${cleanSlots(s.slots).map(x=>`<tr><td><b>${esc(slotTxt(slotKey(x)))}</b><br><button class="btn ghost sm danger" data-act="slotDel" data-id="${esc(slotKey(x))}" style="margin-top:6px">${S.confirmDel==='slot:'+slotKey(x)?'Confirmer la suppression':'🗑 Supprimer'}</button></td><td>${x.days.length?[...x.days].sort((p,q)=>(p+6)%7-(q+6)%7).map(n=>WD[(n+6)%7]).join(', '):'Tous les jours'}</td><td class="num">${x.cap??'—'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">Aucun créneau : le client choisit seulement le jour.</p>'}
    <form data-form="addSlot" novalidate style="display:grid;gap:10px">
      <div class="row" style="flex-wrap:wrap;gap:10px">
        <label class="f" for="sl-from">De<input type="time" id="sl-from" name="from" step="900"></label>
        <label class="f" for="sl-to">À<input type="time" id="sl-to" name="to" step="900"></label>
        <label class="f" for="sl-cap">Max (facultatif)<input type="number" id="sl-cap" name="cap" min="1" step="1" placeholder="illimité" style="width:110px"></label>
      </div>
      <div class="row" style="flex-wrap:wrap;gap:12px" role="group" aria-label="Jours du créneau">${WD.map((n,i)=>`<label class="small"><input type="checkbox" name="sd" value="${(i+1)%7}"> ${n}</label>`).join('')}<span class="small muted">(aucun coché = tous les jours)</span></div>
      <div class="err" data-err aria-live="polite"></div>
      <button class="btn ghost sm" type="submit" style="justify-self:start">Ajouter le créneau</button>
    </form>
  </div>
  <div class="panel"><h3>Jours sans livraison</h3>
    <p class="small muted">Examens, vacances, journée chargée… Ces jours n'apparaissent plus aux clients. Les commandes déjà passées pour ce jour restent à livrer.</p>
    <div class="row"><input type="date" id="st-closed" min="${iso(new Date())}" aria-label="Jour sans livraison"><button class="btn ghost sm" type="button" data-act="closedAdd">Fermer ce jour</button></div>
    ${(s.closed||[]).filter(k=>k>=iso(new Date())).length?`<div style="display:flex;flex-wrap:wrap;gap:8px">${(s.closed||[]).filter(k=>k>=iso(new Date())).map(k=>`<span class="tag">${cap(fmtDate(fromIso(k)))} <button class="link small danger" data-act="closedDel" data-id="${esc(k)}" aria-label="Rouvrir le ${esc(fmtDate(fromIso(k)))}">✕</button></span>`).join('')}</div>`:'<p class="small muted">Aucun jour fermé.</p>'}
  </div>
  <div class="panel"><h3>Zones de livraison</h3>
    <div class="tablewrap" style="border:0"><table><thead><tr><th>Commune</th><th>Codes postaux</th><th>${s.feeMode==='flat'?'Distance (non utilisée)':`Distance depuis ${esc(s.origin)} (km)`}</th><th>Tarif fixe (€)</th><th>Frais appliqués</th></tr></thead><tbody>
    ${s.zones.map((z,i)=>{const f=deliveryFee(z.name,0,false);return `<tr><td><b>${esc(z.name)}</b><br><button class="btn ghost sm danger" data-act="zoneDel" data-id="${esc(z.name)}" style="margin-top:6px">${S.confirmDel==='zone:'+z.name?'Confirmer la suppression':'🗑 Supprimer'}</button></td><td>${esc(z.cps.join(', '))}</td>
      <td><input type="text" inputmode="decimal" step="0.1" min="0" id="zk-${i}" data-act="zoneKm" data-id="${i}" value="${isSet(z.km)?z.km:''}" placeholder="à renseigner" style="width:110px" aria-label="Distance ${esc(z.name)}"></td>
      <td><input type="text" inputmode="decimal" step="0.01" min="0" id="zf-${i}" data-act="zoneFee" data-id="${i}" value="${isSet(z.fee)?(z.fee/100).toFixed(2):''}" placeholder="auto" style="width:100px" aria-label="Tarif fixe ${esc(z.name)}"></td>
      <td class="num">${f==null?'<span class="muted">à confirmer</span>':`<b>${eur(f)}</b>${isSet(z.fee)?' <span class="small muted">fixe</span>':''}`}</td></tr>`}).join('')}</tbody></table></div>
    <form data-form="addZone" class="grid3" novalidate>
      <label class="f" for="zn-name">Commune<input type="text" id="zn-name" name="name"></label>
      <label class="f" for="zn-cps">Codes postaux (séparés par des virgules)<input type="text" id="zn-cps" name="cps" inputmode="numeric"></label>
      <button class="btn ghost sm" type="submit">Ajouter la zone</button>
      <div class="err" data-err aria-live="polite" style="grid-column:1/-1"></div>
    </form></div>
  <button class="link small" data-act="reset" style="justify-self:start">Réinitialiser les commandes et comptes de ce navigateur</button>`;
}

/* ================= ESPACE PRO : livreurs et administrateur ================= */
async function staffLogin(email,pw){ const w=loginWait(); if(w) return {ok:false,err:w}; return loginFailed(await staffLoginOnce(email,pw)) }
async function staffLoginOnce(email,pw){
  if(typeof CL!=='undefined'&&CL.on){
    const {data,error}=await CL.sb.auth.signInWithPassword({email:(email||'').trim().toLowerCase(),password:pw||''}); if(error) return {ok:false,err:cloudErr(error)};
    await cloudAttach(data.user);
    if(!CL.role) return {ok:false,err:'Ce compte n\'a pas accès à l\'Espace pro. Demandez à l\'administrateur de vous ajouter.'};
    const m=S.staff.find(x=>x.id===data.user.id); S.staffSession=m.id; return {ok:true,s:m};
  }
  const m=S.staff.find(x=>x.email===(email||'').trim().toLowerCase());
  if(!m || m.pw!==await hashPw(pw||'')) return {ok:false,err:'E-mail ou mot de passe incorrect.'};
  if(m.role==='admin' && SH.user && !SH.canAdmin) return {ok:false,err:'Ce compte administrateur ne peut être utilisé que par le propriétaire de FRUWA.'};
  S.staffSession=m.id; return {ok:true,s:m};
}
/* Code de livraison : le client le donne au livreur, qui le tape pour pouvoir passer la commande « Livrée » */
const dcodeOf=o=>S.dcodes?.[o.id]||'';
function codeBox(o){ const c=dcodeOf(o); if(!c||o.codeOk||o.status==='Livrée'||o.status==='Annulée') return '';
  return `<div class="dcode"><span class="small">Code de livraison</span><b class="num">${esc(c)}</b><span class="small muted">À donner au livreur quand il vous remet la commande, et à personne d'autre.</span></div>` }
function codeOkTxt(o){ return o.codeOk?.by==='admin'?'Commande débloquée par l\'administration (sans code)':'Code de livraison validé' }
async function checkCode(o,raw){ const c=String(raw||'').replace(/\D/g,'');
  if(c.length!==4) return {ok:false,err:'Tapez le code de livraison à 4 chiffres donné par le client.'};
  const blocked='Trop de codes faux : la commande est bloquée. Contactez l\'administrateur pour la débloquer.';
  if(typeof CL!=='undefined'&&CL.on&&o.rid){
    try{ const {data,error}=await CL.sb.rpc('check_delivery_code',{oid:o.rid,c});
      if(error&&(error.code==='PGRST202'||/could not find the function/i.test(error.message||''))) return {ok:true};   // base pas encore à jour (fichier 16 pas lancé) : pas de code exigé
      if(error) throw error;
      if(!data.ok) return {ok:false,err:data.left>0?`Code incorrect. Encore ${data.left} essai${data.left>1?'s':''}.`:blocked};
      o.codeOk=data.codeOk; if(data.log) (o.log||(o.log=[])).push(data.log); pushCall({action:'code',order_id:o.rid}); return {ok:true} }
    catch(e){ return {ok:false,err:cloudErr(e)} } }
  const T=(S.dtries||(S.dtries={})), n=T[o.id]||0;
  if(!dcodeOf(o)) return {ok:false,err:'Pas de code pour cette commande : demandez à l\'administrateur de la débloquer.'};
  if(n>=5) return {ok:false,err:blocked};
  if(c!==dcodeOf(o)){ T[o.id]=n+1; return {ok:false,err:4-n>0?`Code incorrect. Encore ${4-n} essai${4-n>1?'s':''}.`:blocked} }
  o.codeOk={by:'code',name:staffMe()?.name||'Livreur',at:new Date().toISOString()}; logOrder(o,'Code de livraison validé'); return {ok:true} }
async function unlockDelivery(o){
  if(!isStaffAdmin()) return {ok:false,err:'Réservé à l\'administrateur.'};
  if(!o||o.status==='Livrée'||o.status==='Annulée') return {ok:false,err:'Commande déjà terminée.'};
  if(o.codeOk) return {ok:true};
  if(typeof CL!=='undefined'&&CL.on&&o.rid){
    try{ const {data,error}=await CL.sb.rpc('unlock_delivery',{oid:o.rid}); if(error) throw error; o.codeOk=data.codeOk; if(data.log) (o.log||(o.log=[])).push(data.log); return {ok:true} }
    catch(e){ return {ok:false,err:cloudErr(e)} } }
  o.codeOk={by:'admin',name:'Administration',at:new Date().toISOString()}; logOrder(o,'Commande débloquée par l\'administrateur (sans code)'); return {ok:true} }
/* À la livraison : retirer un produit (abîmé, manquant, refusé), réduction créée par l'administrateur (étudiant…) */
const cleanDD=a=>(Array.isArray(a)?a:[]).filter(x=>x&&x.id&&x.name&&+x.pct>=1&&+x.pct<=100).map(x=>({id:String(x.id),name:String(x.name).slice(0,40),pct:Math.round(+x.pct)}));
const RM_WHY=['Abîmé','Manquant','Refusé par le client'];
const lineTxt=l=>esc(l.label)+(l.rm?` <span class="minus small">· retiré (${esc(l.rm)})</span>`:'');
function recalcLocal(o){ const b=o.base0||(o.base0={welcome:o.welcome||0,promoDisc:o.promoDisc||0,fwDisc:o.fwDisc||0});
  const n=(o.items||[]).length; o.sub=(o.items||[]).reduce((t,it)=>t+(it.c||0),0)+(o.lines||[]).slice(n).reduce((t,l)=>t+(l.c||0),0);
  o.welcome=Math.min(b.welcome,o.sub);
  o.promoDisc=Math.max(0,Math.min(o.promoPct?Math.round(o.sub*o.promoPct/100):b.promoDisc,o.sub-o.welcome));
  o.fwDisc=Math.max(0,Math.min(b.fwDisc,o.sub-o.welcome-o.promoDisc));
  if(o.dd) o.ddDisc=Math.round(Math.max(0,o.sub-o.welcome-o.promoDisc-o.fwDisc)*o.dd.pct/100); else delete o.ddDisc }
function mergeServer(o,d){ const keep={rid:o.rid,id:o.id,acc:o.acc,status:o.status,review:o.review}; Object.keys(o).forEach(k=>delete o[k]); Object.assign(o,d,keep); if(keep.review===undefined) delete o.review;
  if(typeof CL!=='undefined'&&o.rid) CL.sent[o.rid]=JSON.stringify(o) }
const deliveryEditable=o=>o&&o.status!=='Livrée'&&o.status!=='Annulée'&&o.payment!=='Confirmé';
async function removeItem(o,i,why){
  if(!deliveryEditable(o)) return {ok:false,err:'Commande déjà encaissée ou terminée.'};
  const it=o.items?.[i]; if(!it) return {ok:false,err:'Produit introuvable.'};
  if(typeof CL!=='undefined'&&CL.on&&o.rid){ try{ const {data,error}=await CL.sb.rpc('remove_item',{oid:o.rid,i,why:why||''}); if(error&&(error.code==='PGRST202'||/could not find the function/i.test(error.message||''))) return {ok:false,err:'Fonction pas encore activée : l\'administrateur doit lancer le fichier 18 dans Supabase.'}; if(error) throw error; mergeServer(o,data); return {ok:true} }catch(e){ return {ok:false,err:cloudErr(e)} } }
  const l=o.lines[i]||(o.lines[i]={label:it.name,c:it.c});
  if(why){ if(it.rm) return {ok:true}; it.c0=it.c; it.c=0; it.rm=why; l.c0=l.c; l.c=0; l.rm=why; logOrder(o,`Produit retiré : ${it.name} (${why})`) }
  else { if(!it.rm) return {ok:true}; it.c=it.c0; delete it.c0; delete it.rm; l.c=l.c0; delete l.c0; delete l.rm; logOrder(o,`Produit remis : ${it.name}`) }
  recalcLocal(o); return {ok:true} }
async function applyDD(o,did){
  if(!deliveryEditable(o)) return {ok:false,err:'Commande déjà encaissée ou terminée.'};
  const x=cleanDD(S.settings.deliveryDiscounts).find(d=>d.id===did); if(did&&!x) return {ok:false,err:'Cette réduction n\'existe plus.'};
  if(typeof CL!=='undefined'&&CL.on&&o.rid){ try{ const {data,error}=await CL.sb.rpc('apply_delivery_discount',{oid:o.rid,did:did||''}); if(error&&(error.code==='PGRST202'||/could not find the function/i.test(error.message||''))) return {ok:false,err:'Fonction pas encore activée : l\'administrateur doit lancer le fichier 18 dans Supabase.'}; if(error) throw error; mergeServer(o,data); return {ok:true} }catch(e){ return {ok:false,err:cloudErr(e)} } }
  if(x){ o.dd={id:x.id,name:x.name,pct:x.pct}; logOrder(o,`Réduction à la livraison : ${x.name} (−${x.pct} %)`) } else if(o.dd){ logOrder(o,`Réduction à la livraison retirée : ${o.dd.name}`); delete o.dd }
  recalcLocal(o); return {ok:true} }
function deliveryAdjustHTML(o){ if(!deliveryEditable(o)) return '';
  const dds=cleanDD(S.settings.deliveryDiscounts);
  return `<div style="display:grid;gap:10px"><b>Produits de la commande</b>
    ${(o.items||[]).map((it,i)=>{ const l=o.lines?.[i]||{label:it.name,c:it.c}; return `<div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap;${it.rm?'opacity:.75':''}"><span>${it.rm?`<s>${esc(l.label)}</s> <span class="minus small">retiré (${esc(it.rm)})</span>`:esc(l.label)}</span>
      ${it.rm?`<button class="btn ghost sm" type="button" data-act="itemBack" data-id="${i}">Remettre</button>`:`<span class="row" style="gap:6px"><span class="num small">${eur(it.c)}</span><select id="rmw-${i}" aria-label="Raison du retrait de ${esc(it.name)}">${RM_WHY.map(w=>`<option>${esc(w)}</option>`).join('')}</select><button class="btn ghost sm" type="button" data-act="itemRm" data-id="${i}">Retirer</button></span>`}</div>` }).join('')}
    <p class="small muted">Un produit retiré n'est pas payé par le client.</p>
    ${dds.length?`<label class="f" for="pro-dd">Réduction à la livraison<span class="row" style="gap:8px"><select id="pro-dd" aria-label="Réduction à la livraison"><option value="">Aucune</option>${dds.map(d=>`<option value="${esc(d.id)}" ${o.dd?.id===d.id?'selected':''}>${esc(d.name)} (−${d.pct} %)</option>`).join('')}</select><button class="btn ghost sm" type="button" data-act="ddApply">Appliquer</button></span></label>
    ${o.ddDisc?`<p class="small"><b class="good">${esc(o.dd.name)} : −${eur(o.ddDisc)}</b></p>`:''}`:''}</div>` }
function logOrder(o,text){ (o.log||(o.log=[])).push({at:new Date().toISOString(),by:staffMe()?.name||'Administration',text}) }
function amountDue(o){ const prodDue=paidProducts(o)-o.refunded, free=freeBy(o.sub)||o.freeShip, fee=free?0:(o.fee??null); return {prod:prodDue,fee,total:prodDue+(fee||0)} }
function ticketHTML(o){
  const c=acct(o.acc), d=amountDue(o), done=o.payment==='Confirmé';
  const row=(l,v,cls='')=>`<div class="tk-row ${cls}"><span>${l}</span><span>${v}</span></div>`;
  return `<div class="ticket" aria-label="Ticket de la commande ${esc(o.id)}">
    <div class="tk-head"><b>FRUWA</b><span>Ticket ${esc(o.id)}</span></div>
    <div class="tk-sec"><b>${esc(c?.name||'Client')}</b><span>${esc(o.address)}, ${esc(o.cp||'')} ${esc(o.city)}</span><span>Tél. ${telLink(o)}</span><span>Livraison ${whenTxt(o)}</span>${o.notes?`<span><b>À savoir : ${esc(o.notes)}</b></span>`:''}${o.repl?`<span>Si un produit manque : ${esc(o.repl)}</span>`:''}</div>
    <div class="tk-sec">${o.lines.map(l=>row(lineTxt(l),eur(l.c))).join('')}</div>
    <div class="tk-sec">${row('Sous-total produits',eur(o.sub))}
      ${o.welcome?row('Bienvenue','−'+eur(o.welcome),'disc'):''}${o.promoDisc?row('Code '+esc(o.promo),'−'+eur(o.promoDisc),'disc'):''}${o.fwDisc?row(`Fruwies (${o.fwUse})`,'−'+eur(o.fwDisc),'disc'):''}${o.ddDisc?row(`${esc(o.dd?.name||'Réduction')} (−${o.dd?.pct} %)`,'−'+eur(o.ddDisc),'disc'):''}${o.refunded?row('Remboursé','−'+eur(o.refunded),'disc'):''}
      ${row('Livraison',d.fee==null?'à confirmer':d.fee?eur(d.fee):'offerte')}</div>
    <div class="tk-total"><span>${done?'Encaissé':'À encaisser'}</span><b>${done&&o.collected?eur(o.collected.amount):d.fee==null?eur(d.prod)+' + livraison':eur(d.total)}</b></div>
    <div class="tk-sec small"><span>Paiement : ${esc(o.pay)}${done?' · <b class="good">réglé</b>':' · en attente'}</span><span>Statut : <b>${esc(o.status)}</b></span>
      ${done&&o.collected?`<span>Encaissé par ${esc(o.collected.by)} le ${fmtDT(o.collected.at)}</span>`:''}</div>
    ${o.log?.length?`<div class="tk-sec small"><b>Historique</b>${o.log.map(l=>`<span>${fmtDT(l.at)} · ${esc(l.by)} · ${esc(l.text)}</span>`).join('')}</div>`:''}
  </div>`;
}
function proCall(o){ const t=String(o?.phone||acct(o?.acc)?.phone||'').trim();
  return t?`<a class="btn green" href="tel:${esc(t.replace(/[^0-9+]/g,''))}" style="font-size:1.1rem">📞 Appeler ${esc(acct(o.acc)?.name?.split(' ')[0]||'le client')} · ${esc(t)}</a>`:'<p class="msg ko">Pas de numéro de téléphone pour ce client.</p>' }
function proActions(o){
  if(o.status==='Annulée') return `<p class="msg ko">Commande annulée : rien à livrer ni à encaisser.</p>`;
  if(o.status==='Livrée' && o.payment==='Confirmé') return `<p class="msg ok">Commande livrée et encaissée. Les Fruwies du client sont crédités.</p>`;
  const d=amountDue(o);
  return `${o.status!=='En livraison'&&o.status!=='Livrée'?`<button class="btn ghost" data-act="proStart">Je pars livrer (passer « En livraison »)</button>`:''}
  ${o.status==='En livraison'?`<button class="btn ghost" data-act="proArrive">📍 Prévenir le client : « J'arrive dans quelques minutes »</button>${S.arrived?.[o.id]?`<p class="small muted">Client prévenu à ${new Date(S.arrived[o.id]).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}.</p>`:''}`:''}
  <form class="panel" data-form="collect" novalidate style="border-color:var(--green)">
    <h3>Livraison et encaissement</h3>
    ${deliveryAdjustHTML(o)}
    ${(o.items||[]).some(it=>it.est&&!it.rm)?`<div style="display:grid;gap:10px"><b>Pesée des produits à la pièce</b>${o.items.map((it,i)=>it.est&&!it.rm?`<label class="f" for="wr-${i}">${esc(it.name)} · ${it.q} pièce${it.q>1?'s':''} (≈ ${kg(it.pw*it.q)} prévus, ${eur(it.pkg)}/kg) : poids réel en grammes<input type="number" id="wr-${i}" name="wr-${i}" min="1" step="1" inputmode="numeric" value="${it.wr||''}" placeholder="ex. ${it.pw*it.q}"></label>`:'').join('')}<button class="btn ghost sm" type="button" data-act="proWeigh" style="justify-self:start">Calculer le prix réel</button></div>`:''}
    ${d.fee==null?`<label class="f" for="pro-fee">Frais de livraison (€)<input type="text" inputmode="decimal" id="pro-fee" name="fee" step="0.01" min="0"></label><p class="small muted">Sur le vrai site, ils seront calculés automatiquement selon la distance.</p>`:''}
    <div class="choices" role="radiogroup" aria-label="Moyen de paiement">
      <label class="choice"><input type="radio" name="method" value="Espèces" ${o.pay==='Espèces'?'checked':''}><span><b>Espèces</b></span></label>
      <label class="choice"><input type="radio" name="method" value="Carte (terminal)" ${o.pay!=='Espèces'?'checked':''}><span><b>Carte (terminal)</b></span></label>
    </div>
    <p style="font-size:1.1rem">Montant à encaisser : <b id="pro-due" class="num">${d.fee==null?eur(d.prod)+' + livraison':eur(d.total)}</b></p>
    ${o.codeOk?`<p class="msg ok">✓ ${codeOkTxt(o)}</p>`:`<label class="f" for="pro-dcode">Code de livraison donné par le client<input type="text" id="pro-dcode" name="dcode" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="4 chiffres" style="font-size:1.4rem;letter-spacing:.3em;max-width:180px"></label>
    <p class="small muted">Le client trouve son code dans « Mes commandes ». S'il ne l'a pas, appelez l'administrateur : il peut débloquer la commande.</p>
    ${isStaffAdmin()?`<button class="btn ghost sm" type="button" data-act="unlock" data-id="${esc(o.id)}" style="justify-self:start">🔓 Débloquer sans code (administrateur)</button>`:''}`}
    <label class="cb" for="pro-handed"><input type="checkbox" id="pro-handed" name="handed"> La commande a été remise au client</label>
    <div class="err" data-err aria-live="polite"></div>
    <button class="btn go" type="submit">Valider la livraison et l'encaissement</button>
  </form>
  <form class="panel" data-form="proIssue" novalidate>
    <h3>Signaler un problème</h3>
    <select id="pro-why" name="why" aria-label="Problème"><option value="">Choisir…</option><option>Client absent</option><option>Adresse introuvable</option><option>Produit manquant ou abîmé</option><option>Paiement refusé</option><option>Autre</option></select>
    <input type="text" id="pro-note" name="note" placeholder="Précision (facultatif)" aria-label="Précision">
    <div class="err" data-err aria-live="polite"></div>
    <button class="btn ghost sm" type="submit" style="justify-self:start">Signaler</button>
  </form>`;
}
function proTool(){
  const o=S.orders.find(x=>x.id===S.proOrder), today=iso(new Date());
  const tour=S.orders.filter(x=>x.status!=='Annulée'&&x.date>=today&&!(x.status==='Livrée'&&x.payment==='Confirmé')).sort((a,b)=>a.date.localeCompare(b.date)||a.city.localeCompare(b.city));
  return `<form class="panel" data-form="findOrder" novalidate><h3>Rechercher une commande</h3>
      <div class="row"><input type="text" id="pro-num" name="num" placeholder="N° de commande, ex. F-1001 ou 1001" autocomplete="off" aria-label="Numéro de commande"><button class="btn green sm" type="submit">Afficher</button></div>
      <div class="err" data-err aria-live="polite"></div></form>
    ${o?`<div class="two">${ticketHTML(o)}<div style="display:grid;gap:14px;align-content:start">${proCall(o)}${proActions(o)}<button class="link small" data-act="proClose" style="justify-self:start">Fermer ce ticket</button></div></div>`:''}
    <h3>Livraisons à faire</h3>
    ${tour.length?`<div class="tablewrap"><table><thead><tr><th>N°</th><th>Livraison</th><th>Commune</th><th>Client</th><th>Téléphone</th><th>Statut</th><th>À encaisser</th><th></th></tr></thead><tbody>
      ${tour.map(x=>{const d=amountDue(x);return `<tr class="${x.id===S.proOrder?'sel':''}"><td>${esc(x.id)}</td><td>${whenTxt(x)}</td><td>${esc(x.city)}</td><td>${esc(acct(x.acc)?.name)}</td><td class="small">${telLink(x)}</td><td>${esc(x.status)}</td><td class="num">${d.fee==null?eur(d.prod)+' + livr.':eur(d.total)}</td><td><button class="btn ghost sm" data-act="proOpen" data-id="${esc(x.id)}">Ouvrir</button></td></tr>`}).join('')}
    </tbody></table></div>`:'<p class="muted">Aucune livraison en attente.</p>'}
    ${typeof CL!=='undefined'&&CL.on?'':'<p class="small muted">Maquette : seules les commandes passées dans ce navigateur apparaissent. Sur le vrai site, chaque livreur verra les commandes de tous les clients sur son téléphone.</p>'}`;
}
V.pro=()=>{
  const m=staffMe();
  if(!m) return `<div class="block narrow">${H1('Espace pro FRUWA')}<p class="muted">Réservé à l'équipe : livreurs et administration.</p>
    <form class="panel" data-form="staffLogin" novalidate>
      <label class="f" for="st-email">E-mail professionnel<input type="email" id="st-email" name="email" autocomplete="username"></label>
      <label class="f" for="st-pw">Mot de passe<input type="password" id="st-pw" name="pw" autocomplete="current-password"></label>
      <div class="err" data-err aria-live="polite"></div>
      <button class="btn green" type="submit">Se connecter</button>
    </form></div>`;
  return `<div class="block">
    <div style="display:flex;justify-content:space-between;align-items:end;gap:12px;flex-wrap:wrap"><div><span class="tag ${m.role==='admin'?'or':''}">${m.role==='admin'?'Administrateur':'Livreur'}</span>${H1('Bonjour '+esc(m.name.split(' ')[0]))}</div>
      <div class="share">${m.role==='admin'?'<a class="btn go sm" href="#admin">Gestion complète</a>':''}<button class="btn ghost sm" data-act="staffLogout">Se déconnecter</button></div></div>
    ${proTool()}</div>`;
};
async function addCatalog(name){
  name=(name||'').trim(); if(!name) return {ok:false,err:'Indiquez le nom du catalogue.'};
  if(S.cats.some(c=>norm(c.name)===norm(name))) return {ok:false,err:'Ce catalogue existe déjà.'};
  let id=norm(name).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30)||'cat'; while(S.cats.some(c=>c.id===id)) id+='-2';
  S.cats.push({id,name,order:Math.max(-1,...S.cats.map(c=>c.order??0))+1,active:true}); S.newCat=id; render(true);
  if(await saveAllCats()) toast(`Catalogue « ${name} » créé : ajoutez-y des produits dans l'onglet Produits`); return {ok:true};
}
function adCatalogues(){
  const list=cats(), sugg=['Fruits secs','Olives'].filter(n=>!S.cats.some(c=>norm(c.name)===norm(n)));
  return `<p class="small muted">Un catalogue regroupe des produits (par exemple Fruits secs ou Olives). Dès qu'il est visible, il apparaît dans le menu du site et dans l'application.</p>
  <form class="panel" data-form="addCat" novalidate><h3>Ajouter un catalogue</h3>
    <div class="row"><input type="text" id="cat-name" name="name" placeholder="Ex. Fruits secs" aria-label="Nom du catalogue"><button class="btn green sm" type="submit">Ajouter</button></div>
    ${sugg.length?`<div class="share"><span class="small muted">Ajout rapide :</span>${sugg.map(n=>`<button class="btn ghost sm" type="button" data-act="quickCat" data-id="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>`:''}
    <div class="err" data-err aria-live="polite"></div></form>
  <div class="tablewrap"><table><thead><tr><th>Catalogue</th><th>Produits</th><th>Visible</th><th>Ordre</th><th></th></tr></thead><tbody>
  ${list.map((c,i)=>{const n=S.products.filter(p=>p.cat===c.id).length;return `<tr><td><input type="text" id="cn-${c.id}" data-act="catRename" data-id="${c.id}" value="${esc(c.name)}" style="width:180px" aria-label="Nom du catalogue"></td><td class="num">${n}</td>
    <td><input type="checkbox" id="ca-${c.id}" data-act="catActive" data-id="${c.id}" ${c.active!==false?'checked':''} aria-label="Visible"></td>
    <td><button class="btn ghost sm" data-act="catUp" data-id="${c.id}" ${i===0?'disabled':''} aria-label="Monter">↑</button> <button class="btn ghost sm" data-act="catDown" data-id="${c.id}" ${i===list.length-1?'disabled':''} aria-label="Descendre">↓</button></td>
    <td><button class="link small danger" data-act="catDel" data-id="${c.id}">${S.confirmDel==='cat:'+c.id?`Confirmer : supprimer aussi ${n} produit${n>1?'s':''}`:'Supprimer'}</button></td></tr>`}).join('')}
  </tbody></table></div>
  <p class="small muted">Masquer un catalogue le retire du site et de l'application sans rien effacer. Supprimer un catalogue efface aussi ses produits.</p>`;
}
function adEquipe(){
  return `<p class="small muted">Les comptes de l'équipe ouvrent l'Espace pro. Un livreur recherche une commande, voit le ticket, met à jour la livraison et valide l'encaissement. Un administrateur fait la même chose et gère tout le reste.</p>
  <div class="tablewrap"><table><thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th></th></tr></thead><tbody>
  ${S.staff.map(m=>`<tr><td>${esc(m.name)}${m.id===S.staffSession?' <span class="pill on">vous</span>':''}</td><td>${esc(m.email)}</td><td>${m.role==='admin'?'Administrateur':'Livreur'}</td><td>${m.id===S.staffSession?'':`<button class="link small danger" data-act="staffDel" data-id="${m.id}">${S.confirmDel==='staff:'+m.id?'Confirmer':'Retirer'}</button>`}</td></tr>`).join('')}
  </tbody></table></div>
  <div class="two even">
    <form class="panel" data-form="addStaff" novalidate><h3>Ajouter un membre</h3>
      <label class="f" for="sf-name">Nom<input type="text" id="sf-name" name="name"></label>
      <label class="f" for="sf-email">E-mail<input type="email" id="sf-email" name="email"></label>
      <label class="f" for="sf-role">Rôle<select id="sf-role" name="role"><option value="livreur">Livreur</option><option value="admin">Administrateur</option></select></label>
      <label class="f" for="sf-pw">Mot de passe (8 caractères minimum)<input type="password" id="sf-pw" name="pw" autocomplete="new-password"></label>
      <div class="err" data-err aria-live="polite"></div><button class="btn green sm" type="submit" style="justify-self:start">Ajouter</button></form>
    <form class="panel" data-form="staffPw" novalidate><h3>Changer un mot de passe</h3>
      <label class="f" for="sp-who">Membre<select id="sp-who" name="who">${S.staff.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select></label>
      <label class="f" for="sp-pw">Nouveau mot de passe<input type="password" id="sp-pw" name="pw" autocomplete="new-password"></label>
      <div class="err" data-err aria-live="polite"></div><button class="btn green sm" type="submit" style="justify-self:start">Changer</button></form>
  </div>
  ${typeof CL!=='undefined'&&CL.on?'':'<p class="small muted">Maquette : l\'équipe est enregistrée dans ce navigateur. Sur le vrai site, chaque livreur se connectera depuis son propre téléphone.</p>'}`;
}

/* ================= APPLICATION MOBILE (même données, mêmes règles) ================= */
const APPICON={
  home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  shop:'<path d="M4 8h16l-1.5 11a2 2 0 0 1-2 1.7h-9A2 2 0 0 1 5.5 19z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 8c0-3 2-5 5-5-.5 3-2 5-5 5z" fill="currentColor"/>',
  cart:'<path d="M3 4h2l2.4 11h11l2-8H6.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="9" cy="19.5" r="1.6" fill="currentColor"/><circle cx="17" cy="19.5" r="1.6" fill="currentColor"/>',
  orders:'<rect x="5" y="3" width="14" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 8h6M9 12h6M9 16h4" stroke="currentColor" stroke-width="2"/>',
  account:'<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-4.5 4.5-6.5 8-6.5s7 2 8 6.5" fill="none" stroke="currentColor" stroke-width="2"/>',
  fruwies:'<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.2l1.4 2.9 3.2.4-2.3 2.2.6 3.2-2.9-1.5-2.9 1.5.6-3.2-2.3-2.2 3.2-.4z" fill="currentColor"/>',
  search:'<circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l5 5" stroke="currentColor" stroke-width="2"/>',
};
const aicon=(n,s=24)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${APPICON[n]}</svg>`;
const AP=()=>S.app||(S.app={tab:'home',cat:'fruits',sub:'',q:'',sheet:null,pick:500});
const AV={};
AV.home=()=>{ const a=me(), d=openDates()[0]||deliveryDates()[0], fav=a&&S.fav[a.id];
  return `<div class="ap-awning" aria-hidden="true"></div><div class="ap-top"><div><div class="ap-logo">FRU<span>WA</span><small class="bw"><i>by</i> BW</small></div><div class="ap-hand">${a?'Bonjour '+esc(a.name.split(' ')[0])+' !':'La fraîcheur chez vous.'}</div></div></div>
  ${S.settings.announce?`<div class="ap-announce" role="status">📣 ${esc(S.settings.announce)}</div>`:''}
  <div class="ap-banner ${S.settings.open?'':'closed'}">${S.settings.open?`Commandez avant <b>${CUTOFF_H}h</b><br>Livré ${fmtDate(d)}`:'Commandes fermées pour le moment.'}</div>
  <button class="ap-search" data-act="a-tab" data-id="shop">${aicon('search',18)} Rechercher un fruit ou un légume</button>
  <div class="ap-tiles">${activeCats().map(c=>{const p=visibleProducts().find(x=>x.cat===c.id);return `<button class="ap-tile" data-act="a-cat" data-id="${c.id}">${p?shape(p,48):''}${esc(c.name)}</button>`}).join('')}<button class="ap-tile" data-act="a-tab" data-id="fruwies"><svg viewBox="0 0 100 100" width="34" height="34" aria-hidden="true"><circle cx="50" cy="54" r="30" fill="var(--orange)"/><path d="M50 24c4-9 12-12 19-11-2 8-9 13-19 11z" fill="#3E8E41"/></svg>Fruwies</button></div>
  ${a?`<button class="ap-fw" data-act="a-tab" data-id="fruwies"><span><span class="small muted">Mes Fruwies</span><br><b class="num">${nfw(balance(a.id))}</b></span><span style="font-weight:700">= ${eur(valueOf(Math.max(0,balance(a.id))))} ›</span></button>`:`<button class="ap-btn green" data-act="a-tab" data-id="account">Se connecter ou créer un compte</button>`}
  ${fav?`<div class="ap-card"><b>Mon panier favori</b><span class="small muted">${linesFrom(fav).ps.map(l=>esc(l.p.name)).join(', ')}</span><button class="ap-btn ghost" data-act="favOrder">Le recommander</button></div>`:''}
  ${(()=>{const hl=visibleProducts().filter(p=>p.featured&&!p.out);return hl.length?`<div class="ap-sec"><h3>En ce moment</h3></div><div class="ap-hs">${hl.map(p=>`<button class="ap-mini" data-act="a-open" data-id="${p.id}"><div class="ph" style="--pc:${p.color}">${pic(p,72)}</div><b>${esc(p.name)}</b><span class="num">${priceShort(p)}</span></button>`).join('')}</div>`:''})()}
  <div class="ap-sec"><h3>Nos produits</h3><button data-act="a-tab" data-id="shop">Tout voir</button></div>
  <div class="ap-hs">${visibleProducts().slice(0,10).map(p=>`<button class="ap-mini" data-act="a-open" data-id="${p.id}"><div class="ph" style="--pc:${p.color}">${pic(p,72)}</div><b>${esc(p.name)}</b><span class="num">${priceShort(p)}</span></button>`).join('')}</div>`};
AV.shop=()=>{ const A=AP(); if(!catActive(A.cat)) A.cat=activeCats()[0]?.id||''; const q=norm(A.q), subs=[...new Set(visibleProducts().filter(p=>p.cat===A.cat&&p.sub).map(p=>p.sub))];
  const list=visibleProducts().filter(p=>q?norm(p.name+' '+p.sub+' '+(p.origin||'')).includes(q):(p.cat===A.cat&&(!A.sub||p.sub===A.sub)));
  return `<h2 style="font-size:1.6rem">Boutique</h2>
  <label class="ap-search">${aicon('search',18)}<input id="ap-q" type="search" placeholder="Rechercher" value="${esc(A.q)}" aria-label="Rechercher"></label>
  ${q?'':`<div class="ap-chips">${activeCats().map(c=>`<button data-act="a-cat" data-id="${c.id}" aria-pressed="${A.cat===c.id}" style="font-size:.9rem;padding:7px 14px">${esc(c.name)}</button>`).join('')}</div>
  <div class="ap-chips"><button data-act="a-sub" data-id="" aria-pressed="${!A.sub}">Tout</button>${subs.map(s=>`<button data-act="a-sub" data-id="${esc(s)}" aria-pressed="${A.sub===s}">${esc(s)}</button>`).join('')}</div>`}
  <div id="ap-list" class="ap-grid">${list.map(p=>`<div class="ap-card2 ${p.out?'out':''}" data-act="a-open" data-id="${p.id}"><div class="ph" style="--pc:${p.color}">${pic(p,86)}</div><small>${esc(p.sub)}${p.origin?' · '+esc(p.origin):''}</small><b>${esc(p.name)}</b>${modesOf(p).length>1?'<small class="both">Au poids ou à la pièce</small>':''}
    <div class="pr"><span class="price num">${p.out?'Épuisé':priceShort(p)}</span>${p.out?'':cartTxt(p)?`<button class="ap-plus in" data-act="a-open" data-id="${p.id}">${cartTxt(p)}</button>`:`<button class="ap-plus" data-act="a-open" data-id="${p.id}" aria-label="Ajouter ${esc(p.name)}">+</button>`}</div></div>`).join('')||'<p class="muted">Aucun produit trouvé.</p>'}</div>`};
AV.cart=()=>{ const t=totals(); if(!t.count) return `<div style="text-align:center;display:grid;gap:12px;padding-top:40px"><h2>Panier vide</h2><p class="muted">Ajoutez des fruits et légumes au poids.</p><button class="ap-btn go" data-act="a-tab" data-id="shop">Voir la boutique</button></div>`;
  const pz=pricing(S.session,t,{promoCode:S.promoApplied});
  return `<h2 style="font-size:1.6rem">${S.editing?'Modifier ma commande':'Mon panier'}</h2>${editBanner(true)}
  <div>${t.ps.map(({p,g,c})=>`<div class="ap-row" style="cursor:default"><div class="ph">${pic(p,44)}</div><div class="meta"><b>${esc(p.name)}${p.out?' <span class="minus small">Épuisé</span>':''}</b><span class="num">${p.est?`${eur(p.pkg)} / kg`:eur(c)}</span><small class="num">${p.est?'pesé à la livraison, vous payez le poids réel':unitPriceTxt(p)}</small></div>
    ${qtyBox(p,g,{cls:'ap-step',idp:'a'})}</div>`).join('')}
    ${t.bs.map(({b,q,c})=>`<div class="ap-row" style="cursor:default"><div class="ph">${crate(b,44)}</div><div class="meta"><b>${bName(b)}</b><span class="num">${eur(c)}</span></div><div class="ap-step"><button data-act="bdec" data-id="${b.id}">−</button><output>${q}</output><button data-act="binc" data-id="${b.id}">+</button></div></div>`).join('')}</div>
  ${promoBox('ap-',pz)}
  <div class="ap-sum"><div><span>Produits · ${weightTxt(t)}</span><span class="num">${eur(t.sub)}</span></div>
    ${pz.welcome?`<div class="disc"><span>Bienvenue</span><span>−${eur(pz.welcome)}</span></div>`:''}${pz.promoDisc?`<div class="disc"><span>Code ${esc(pz.promo.promo.code)}</span><span>−${eur(pz.promoDisc)}</span></div>`:''}
    <div><span>Livraison</span><span class="muted">${pz.free?'Offerte':'Selon l\'adresse'}</span></div>
    <div class="tot"><span>Produits à payer</span><span class="num">${eur(pz.after)}</span></div></div>
  <button class="ap-btn go" data-act="a-tab" data-id="checkout" ${t.sub<MIN_ORDER?'disabled':''}>${t.sub<MIN_ORDER?`Minimum ${eur(MIN_ORDER)} de produits`:'Continuer'}</button>`};
AV.checkout=()=>{ const a=me(), t=totals();
  if(!a) return `<h2 style="font-size:1.4rem">Connectez-vous pour commander</h2><p class="small muted">Votre panier est gardé.</p>${authForms('ap-')}`;
  if(!t.count) return AV.cart();
  if(!S.settings.open) return `<p class="msg ko">Les commandes sont fermées pour le moment.</p>`;
  const pz=pricing(a.id,t,{promoCode:S.promoApplied,fwUse:S.fwUse||0}), ad=a.addresses[0]||{}, dates=checkoutDates().slice(0,S.editing?6:4), first=preDate(dates), eo=editingOrder();
  const apSel=a.addresses.length?(S.apAddr||a.addresses[0].id):'new', apCity=apSel!=='new'?a.addresses.find(x=>x.id===apSel)?.city:'', apFee=pz.free?0:(apCity?deliveryFee(apCity,t.sub,false):null);
  return `<h2 style="font-size:1.4rem">${eo?`Modifier la commande ${esc(eo.id)}`:'Valider ma commande'}</h2>${editBanner(true)}
  <form id="ap-checkout" data-form="appOrder" novalidate style="display:grid;gap:14px">
    <div class="ap-card"><b>Adresse</b>
      ${a.addresses.length?`<select name="addr" id="ap-addr" data-act="apAddr" aria-label="Adresse">${a.addresses.map(x=>`<option value="${x.id}" ${x.id===apSel?'selected':''}>${esc(x.address)}, ${esc(x.cp)} ${esc(x.city)}</option>`).join('')}<option value="new" ${apSel==='new'?'selected':''}>Nouvelle adresse…</option></select>`:''}
      <div ${apSel!=='new'?'hidden':''} id="ap-newaddr" style="display:grid;gap:8px"><input type="text" name="address" id="ap-address" placeholder="Adresse" aria-label="Adresse"><input type="text" name="cp" id="ap-cp" placeholder="Code postal" inputmode="numeric" maxlength="5" aria-label="Code postal"></div>
      <input type="text" name="notes" id="ap-notes" maxlength="200" placeholder="Indications : code portail, étage…" value="${esc(eo?(eo.notes||''):((apSel!=='new'&&a.addresses.find(x=>x.id===apSel)?.notes)||''))}" aria-label="Indications pour le livreur"></div>
    <div class="ap-card"><b>Mes Fruwies · ${nfw(balance(a.id))}</b>
      ${pz.max>0?`<select id="ap-fw" data-act="fwUse" aria-label="Fruwies">${Array.from({length:pz.max/FW.BLOCK+1},(_,k)=>k*FW.BLOCK).map(n=>`<option value="${n}" ${n===pz.fw?'selected':''}>${n?`${n} Fruwies = −${eur(valueOf(n))}`:'Ne pas utiliser'}</option>`).join('')}</select>`:`<span class="small muted">${pz.fwAllowed?'100 Fruwies minimum.':'Code promo non cumulable.'}</span>`}</div>
    <div class="ap-card"><b>Si un produit manque</b><select name="repl" id="ap-repl" aria-label="Si un produit manque">${REPL.map((r,i)=>`<option ${(eo&&REPL.includes(eo.repl)?r===eo.repl:i===2)?'selected':''}>${esc(r)}</option>`).join('')}</select></div>
    <div class="ap-card"><b>Paiement à la livraison</b><div class="ap-chipsel"><label><input type="radio" name="pay" value="Espèces" ${eo?.pay==='Carte (terminal)'?'':'checked'}><span>Espèces</span></label><label><input type="radio" name="pay" value="Carte (terminal)" ${eo?.pay==='Carte (terminal)'?'checked':''}><span>Carte bancaire</span></label></div></div>
    <div class="ap-sum"><div><span>Produits</span><span class="num">${eur(t.sub)}</span></div>
      ${pz.welcome?`<div class="disc"><span>Bienvenue</span><span>−${eur(pz.welcome)}</span></div>`:''}${pz.promoDisc?`<div class="disc"><span>Code ${esc(pz.promo.promo.code)}</span><span>−${eur(pz.promoDisc)}</span></div>`:''}${pz.fwDisc?`<div class="disc"><span>Fruwies</span><span>−${eur(pz.fwDisc)}</span></div>`:''}
      <div><span>Livraison</span><span class="${apFee!=null?'num':'muted'}">${pz.free?'Offerte':apFee!=null?eur(apFee):'À confirmer'}</span></div>
      <div class="tot"><span>À payer à la livraison</span><span class="num">${estCart(t).length?'≈ ':''}${eur(pz.after+(apFee||0))}${apFee==null?' + livr.':''}</span></div>${estBox(estCart(t),true)}
      <div class="small">+${fwFromCents(pz.after)} Fruwies après livraison</div></div>
    <div class="ap-card"><b>Jour de livraison</b><div class="ap-chipsel">${dates.length?'':'<span class="msg ko">Aucun jour de livraison disponible pour le moment.</span>'}${dates.map((d,i)=>{const full=dayFull(d);return `<label><input type="radio" name="date" value="${iso(d)}" ${i===first?'checked':''} ${full?'disabled':''}><span>${cap(DAYS[d.getDay()]).slice(0,3)}. ${d.getDate()}</span></label>`}).join('')}</div><div class="slot-box" style="display:grid;gap:6px;margin-top:8px">${first>=0?slotPicker(iso(dates[first]),true):''}</div></div>
    <div class="err" data-err aria-live="polite"></div>
    <button class="ap-btn go" type="submit">${eo?'Enregistrer les modifications':'Confirmer la commande'}</button>
  </form>`};
AV.orders=()=>{ const a=me(); if(!a) return `<p class="muted">Connectez-vous pour voir vos commandes.</p><button class="ap-btn green" data-act="a-tab" data-id="account">Se connecter</button>`;
  const os=S.orders.filter(o=>o.acc===a.id).slice().reverse();
  if(!os.length) return `<h2 style="font-size:1.6rem">Mes commandes</h2><p class="muted">Aucune commande pour l'instant.</p><button class="ap-btn go" data-act="a-tab" data-id="shop">Commander</button>`;
  const o=os[0], idx=o.status==='Annulée'?-1:STATUSES.indexOf(o.status);
  return `<h2 style="font-size:1.6rem">Mes commandes</h2>
  <div class="ap-card"><div style="display:flex;justify-content:space-between"><b>${esc(o.id)}</b><span class="small muted">${o.source==='app'?'via l\'application':'via le site'}</span></div><span>Livraison ${whenTxt(o)}</span>${o.status!=='Annulée'?estBox(estOrder(o),true):''}
    ${o.status==='Annulée'?'<p class="msg ko">Commande annulée</p>':`<ol class="ap-timeline">${STATUSES.map((s,i)=>`<li class="${i<idx||(i===idx&&s==='Livrée')?'done':i===idx?'now':''}"><span><b>${s==='En attente'?'Commande reçue':s}</b>${s==='Livrée'&&o.payment==='Confirmé'?'<br><small class="muted">Payée · Fruwies crédités</small>':''}</span></li>`).join('')}</ol>`}
    ${codeBox(o)}<span class="small muted">Le statut est mis à jour par FRUWA depuis l'administration.</span>${editBtn(o,true)}
    ${o.status==='Livrée'?`<span class="small"><b>Votre avis</b></span>${reviewBox(o)}`:''}
    ${o.items?`<button class="ap-btn ghost" data-act="reorder" data-id="${esc(o.id)}">Recommander la même chose</button>`:''}</div>
  ${os.slice(1).map(x=>`<div class="ap-card"><div style="display:flex;justify-content:space-between"><b>${esc(x.id)}</b><span>${esc(x.status)}</span></div><span class="small muted">${whenTxt(x)} · ${eur(paidProducts(x))}</span>${x.status==='Livrée'?reviewBox(x):''}${canEdit(x)?`<button class="link small" data-act="editOrder" data-id="${esc(x.id)}" style="justify-self:start">✏️ Modifier (jusqu'à ${editUntilTxt(x)})</button>`:''}${x.items?`<button class="link small" data-act="reorder" data-id="${esc(x.id)}" style="justify-self:start">Recommander</button>`:''}</div>`).join('')}`};
AV.fruwies=()=>{ const a=me(); if(!a) return `<p class="muted">Connectez-vous pour voir vos Fruwies.</p><button class="ap-btn green" data-act="a-tab" data-id="account">Se connecter</button>`;
  const b=balance(a.id), pct=b<0?0:b%100, hist=S.ledger.filter(t=>t.acc===a.id).slice().reverse();
  return `<h2 style="font-size:1.6rem">FRUWIES</h2>
  <div class="fwcard"><span class="small">Vous possédez</span><span class="big num" style="font-size:2.4rem">${nfw(b)}</span><span>= ${eur(valueOf(Math.max(0,b)))} de réduction</span>
    <div class="gauge"><i style="width:${pct}%"></i></div><span class="small">Encore ${100-pct} avant vos prochains 5 €.</span></div>
  <div class="ap-sec"><h3>Historique</h3></div>
  <div class="ap-list">${hist.map(t=>`<div style="cursor:default"><span class="small">${esc(t.type)}${t.order?' · '+esc(t.order):''}</span><span class="${t.delta>=0?'plus':'minus'} num">${t.delta>=0?'+':''}${t.delta}</span></div>`).join('')||'<div style="cursor:default"><span class="muted small">Aucune opération</span></div>'}</div>
  <div class="ap-sec"><h3>Parrainage</h3></div><span class="code" style="text-align:center">${esc(a.code)}</span><button class="ap-btn green" data-act="copyCode">Copier mon code</button>`};
const proLink=`<button class="link small" data-act="a-tab" data-id="pro" style="align-self:center;color:var(--muted);margin-top:8px">Espace pro (équipe FRUWA)</button>`;
/* Écran d'accueil obligatoire : sans compte, on ne peut pas entrer dans l'application */
AV.gate=()=>`<div style="text-align:center;display:grid;gap:6px;padding-top:18px">
    <div class="ap-logo" style="font-size:2.4rem">FRU<span>WA</span><small class="bw"><i>by</i> BW</small></div>
    <p class="muted">La fraîcheur chez vous.</p>
    <div style="display:flex;justify-content:center;gap:6px;margin-block:6px">${['tomate-ronde','tomate','orange-table','orange','banane','kaki-pomme','salade'].map(prod).filter(Boolean).slice(0,4).map(p=>`<span style="width:52px;height:52px;border-radius:14px;background:var(--soft);display:grid;place-items:center">${shape(p,38)}</span>`).join('')}</div>
    <p style="font-weight:600">Connectez-vous ou créez votre compte pour commander vos fruits et légumes.</p>
  </div>
  ${authForms('ap-')}
  <button class="ap-btn ghost" data-act="a-guest">Découvrir la boutique sans compte</button>
  <p class="small muted" style="text-align:center">Votre compte vous permet de commander, de suivre vos livraisons et de gagner des Fruwies. Il fonctionne aussi sur le site.</p>
  ${proLink}`;
const themeBox=()=>{ const m=S.theme||'auto'; return `<div style="display:grid;gap:6px"><b class="small">Apparence</b><div class="ap-seg three" role="group" aria-label="Apparence">${[['auto','Auto'],['day','Jour'],['night','Nuit']].map(([k,l])=>`<button data-act="a-theme" data-id="${k}" aria-pressed="${m===k}">${l}</button>`).join('')}</div><span class="small muted">Auto suit le réglage clair / sombre du téléphone.</span></div>` };
AV.account=()=>{ const a=me(); if(!a) return `<h2 style="font-size:1.6rem">Mon compte</h2>${authForms('ap-')}${themeBox()}${proLink}`;
  const notifs=S.notifs.filter(n=>n.acc===a.id).slice(-3).reverse();
  return `<div style="display:flex;gap:14px;align-items:center"><div style="width:56px;height:56px;border-radius:50%;background:var(--green);color:var(--green-ink);display:grid;place-items:center;font-family:var(--display);font-weight:800;font-size:1.2rem">${esc(a.name.split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase())}</div><div><h2 style="font-size:1.3rem">${esc(a.name)}</h2><span class="muted small">${esc(a.email)}</span></div></div>
  ${pushCard()}
  <div class="ap-list"><button data-act="a-tab" data-id="orders">Mes commandes <span>›</span></button><button data-act="a-tab" data-id="fruwies">FRUWIES et parrainage <span>›</span></button><div style="cursor:default">Adresses <span class="small muted">${a.addresses.length}</span></div><div style="cursor:default">Téléphone <span class="small muted">${esc(a.phone)}</span></div></div>
  ${notifs.length?`<div class="ap-sec"><h3>Notifications</h3></div>${notifs.map(n=>`<div class="notif small"><span>${esc(n.text)}</span></div>`).join('')}`:''}
  ${themeBox()}
  <button class="ap-btn ghost" data-act="logout">Se déconnecter</button>
  <div class="ap-list"><button data-act="a-legal" data-id="mentions">Mentions légales <span>›</span></button><button data-act="a-legal" data-id="cgv">Conditions de vente <span>›</span></button><button data-act="a-legal" data-id="confidentialite">Confidentialité <span>›</span></button></div>
  <button class="link small danger" data-act="delAccount" style="align-self:center">${S.confirmDel==='account'?'Confirmer : supprimer définitivement mon compte':'Supprimer mon compte'}</button>
  ${S.confirmDel==='account'?`<p class="small muted" style="text-align:center">Vos informations seront effacées et vos ${nfw(Math.max(0,balance(a.id)))} perdus.</p><button class="link small" data-act="cancelDel" style="align-self:center">Annuler</button>`:''}
  ${proLink}`};
/* Pages légales affichées dans l'appli (sans quitter l'appli pour le site) */
const LEGAL={mentions:'Mentions légales',cgv:'Conditions de vente',confidentialite:'Confidentialité'};
AV.legal=()=>{ const A=AP(), k=LEGAL[A.legal]?A.legal:'cgv', back=me()?'account':'home';
  const html=V[k]().replace(/<a href="#(mentions|cgv|confidentialite)"([^>]*)>/g,(m,id)=>`<a href="#app" data-act="a-legal" data-id="${id}">`);
  return `<button class="ap-btn ghost" data-act="a-tab" data-id="${back}" style="justify-self:start;width:auto;padding:8px 16px">‹ Retour</button><div class="ap-legal">${html}</div>` };
/* Administration complète, affichée dans l'application (sans passer sur le site) */
AV.admin=()=>{ if(!isStaffAdmin()){ AP().tab='pro'; return AV.pro() }
  const html=V.admin().replace(/<a href="#(mentions|cgv|confidentialite)"([^>]*)>/g,(m,id)=>`<a href="#app" data-act="a-legal" data-id="${id}">`)
    .replace(/<a href="#(pro|admin)"([^>]*)>/g,(m,id,rest)=>`<a href="#app" data-act="a-tab" data-id="${id}"${rest}>`);
  return `<button class="ap-btn ghost" data-act="a-tab" data-id="pro" style="justify-self:start;align-self:flex-start;width:auto;padding:8px 16px">‹ Espace pro</button><div class="ap-admin">${html}</div>` };
AV.pro=()=>{ const m=staffMe();
  if(!m) return `<button class="link small" data-act="a-tab" data-id="account" style="align-self:flex-start">‹ Retour</button>
    <h2 style="font-size:1.6rem">Espace pro</h2><p class="small muted">Réservé à l'équipe FRUWA : livreurs et administration.</p>
    <form class="panel" data-form="staffLogin" novalidate>
      <label class="f" for="ap-st-email">E-mail professionnel<input type="email" id="ap-st-email" name="email" autocomplete="username"></label>
      <label class="f" for="ap-st-pw">Mot de passe<input type="password" id="ap-st-pw" name="pw" autocomplete="current-password"></label>
      <div class="err" data-err aria-live="polite"></div>
      <button class="ap-btn green" type="submit">Se connecter</button>
    </form>`;
  const o=S.orders.find(x=>x.id===S.proOrder), today=iso(new Date());
  const tour=S.orders.filter(x=>x.status!=='Annulée'&&x.date>=today&&!(x.status==='Livrée'&&x.payment==='Confirmé')).sort((a,b)=>a.date.localeCompare(b.date)||a.city.localeCompare(b.city));
  return `<div class="ap-top"><div><span class="tag ${m.role==='admin'?'or':''}">${m.role==='admin'?'Administrateur':'Livreur'}</span><h2 style="font-size:1.4rem;margin-top:6px">Bonjour ${esc(m.name.split(' ')[0])}</h2></div><button class="link small" data-act="staffLogout">Déconnexion</button></div>
    ${m.role==='admin'?`<button class="ap-btn ghost" data-act="a-tab" data-id="admin">Gestion complète (administration)</button>`:''}
    <form data-form="findOrder" novalidate style="display:grid;gap:6px"><div class="row"><input type="text" id="ap-pro-num" name="num" placeholder="N° de commande" autocomplete="off" aria-label="Numéro de commande"><button class="btn green sm" type="submit">OK</button></div><div class="err" data-err aria-live="polite"></div></form>
    ${o?`${ticketHTML(o)}${proActions(o)}<button class="link small" data-act="proClose" style="align-self:flex-start">Fermer ce ticket</button>`:''}
    <div class="ap-sec"><h3>Livraisons à faire</h3></div>
    ${tour.length?`<div class="ap-list">${tour.map(x=>`<button data-act="proOpen" data-id="${esc(x.id)}"><span><b>${esc(x.id)}</b> · ${esc(x.city)}<br><span class="small muted">${whenTxt(x)} · ${esc(x.status)}</span></span><span>›</span></button>`).join('')}</div>`:'<p class="muted small">Aucune livraison en attente.</p>'}
    ${typeof CL!=='undefined'&&CL.on?'':'<p class="small muted">Maquette : seules les commandes passées dans ce navigateur apparaissent.</p>'}`};
function appSheet(){ const A=AP(), p=sprod(A.sheet); if(!p) return ''; const g=A.pick, bp=prod(p.pid);
  return `<div class="ap-shade" data-act="a-close"></div><div class="ap-sheet ${A.anim?'anim':''}" role="dialog" aria-label="${esc(p.name)}">
    <div class="grab"></div><div class="heroimg" style="--pc:${p.color}">${pic(p,110)}${picTag(p)}</div>
    <div><span class="small" style="color:var(--green);font-weight:700;text-transform:uppercase;letter-spacing:.05em">${esc(catName(p.cat))} · ${esc(p.sub)}</span><h2 style="font-size:1.6rem">${esc(p.name)}</h2></div>
    <div class="ap-facts">${modesOf(bp).filter((u,i,ms)=>!(u==='piece'&&vprod(bp,u).est&&ms.includes('kg'))).map(u=>{const v=vprod(bp,u);return `<div>${u==='piece'?(v.est?'À la pièce, pesé':'Prix à la pièce'):'Prix au kilo'}<b class="num">${v.est?`${eur(v.pkg)} / kg`:eur(v.pk)}</b></div>`}).join('')}${p.origin?`<div>Origine<b>${esc(p.origin)}</b></div>`:''}</div>
    ${p.out?`<p class="msg ko">Épuisé pour le moment. Revenez bientôt !</p>`:`${modeSwitch(bp,p.unit,'a-mode')}${qtyBox(p,g,{cls:'ap-bigstep',dec:'a-dec',inc:'a-inc',act:'aqty',idp:'s'})}
    ${p.est?`<p class="small muted" style="text-align:center;margin:0">${EST_NOTE} Prix : ${eur(p.pkg)} / kg.</p>`:''}<button class="ap-btn go" data-act="a-add">${S.cart.p[p.id]?'Mettre à jour':'Ajouter'}${p.est?'':` · ${eur(linePrice(p,g))}`}</button>`}
    ${S.cart.p[p.id]?'<button class="ap-btn ghost" data-act="a-remove">Retirer du panier</button>':''}
  </div>`}
function appStage(){ const A=AP(); if(!AV[A.tab]) A.tab='home'; const gate=!me() && !A.guest && A.tab!=='pro' && A.tab!=='legal' && A.tab!=='admin'; const n=totals().count;
  const tabs=[['home','Accueil','home'],['shop','Boutique','shop'],['cart','Panier','cart'],['fruwies','Fruwies','fruwies'],['orders','Commandes','orders'],['account','Compte','account']];
  const html=`<div class="stage"><div class="intro">
      <span class="tag or" style="justify-self:start">Aperçu de l'application</span>
      <h1>L'application FRU<span>WA</span></h1>
      <p>L'application et le site partagent <b>les mêmes données</b> : produits, prix, codes promo, comptes, commandes et Fruwies. Ce que vous changez dans l'administration apparaît ici tout de suite.</p>
      <ul><li>Changez un prix dans l'<a href="#admin">administration</a> : il change ici et sur le <a href="#produits">site</a>.</li><li>Commandez ici : la commande arrive dans l'administration.</li><li>Changez son statut dans l'administration : le suivi se met à jour ici.</li><li>Un compte créé sur le site fonctionne dans l'application.</li></ul>
      <p class="small muted">Astuce : ouvrez le site et l'application dans deux onglets côte à côte pour voir la mise à jour en direct.</p>
    </div>
    <div class="phone"><div class="screen">
      <div class="ap-status"><span>9:41</span><div class="island"></div><span class="ic"><i style="width:16px;height:9px"></i><i style="width:22px;height:11px;border-radius:3px"></i></span></div>
      <div class="ap-view" id="apView">${gate?AV.gate():AV[A.tab]()}</div>
      <nav ${gate?'hidden':''} class="ap-tabbar" aria-label="Navigation de l'application">${tabs.map(([k,l,i])=>`<button data-act="a-tab" data-id="${k}" ${A.tab===k||(k==='cart'&&A.tab==='checkout')||(k==='account'&&(A.tab==='pro'||A.tab==='legal'||A.tab==='admin'))?'aria-current="page"':''}>${aicon(i)}${l}${k==='cart'&&n?`<span class="ap-badge">${n}</span>`:''}</button>`).join('')}</nav>
      ${appSheet()}
      ${A.push&&Date.now()-(A.pushAt||0)<3500?`<div class="ap-push ${A.pushAnim?'anim':''}" role="status" data-act="a-push-close" style="cursor:pointer"><span class="ico">FRU</span><span><b>FRUWA</b><br>${esc(A.push)}</span></div>`:''}
    </div></div></div>`;
  A.anim=false; A.pushAnim=false; return html;
}
/* Bandeau de notification : disparaît après 3 s ou au toucher, et jamais gardé après une fermeture de l'appli */
function appPush(t){ const A=AP(); A.push=t; A.pushAt=Date.now(); A.pushAnim=true; clearTimeout(appPush.t); appPush.t=setTimeout(()=>{ A.push=null; if(route.cur==='app') render(true) },3200) }
document.addEventListener('visibilitychange',()=>{ const A=typeof S!=='undefined'&&S.app; if(!document.hidden&&A&&A.push&&Date.now()-(A.pushAt||0)>=3500){ A.push=null; if(route.cur==='app') render(true) } });

/* ================= NAVIGATION ================= */
function viewOf(){ const h=(location.hash||'#app').slice(1); if(h==='app') return ['app','app'];
  if(h==='produits'||h==='fruits'||h==='legumes') return ['produits',h]; if(h.startsWith('cat-')) return ['produits',h.slice(4)];
  return [V[h]?h:'accueil',h] }
function route(){}
/* ---- écran d'attente avant l'ouverture (settings.openAt) ---- */
function openAtMs(){ const t=Date.parse(S.settings.openAt||''); return isFinite(t)?t:0 }
function prelaunch(){ return Date.now()<openAtMs() }
function gateAllowed(v){ if(staffMe()) return true; if(v==='app'){ const t=AP().tab; return t==='pro'||t==='legal'||t==='admin' } return v==='pro'||v==='admin'||v==='mentions'||v==='cgv'||v==='confidentialite' }
function gateCount(){ const ms=Math.max(0,openAtMs()-Date.now()), d=Math.floor(ms/864e5), h=Math.floor(ms/36e5)%24, m=Math.floor(ms/6e4)%60, z=n=>String(n).padStart(2,'0');
  return `<div><b>${z(d)}</b><span>${d>1?'JOURS':'JOUR'}</span></div><div><b>${z(h)}</b><span>HEURES</span></div><div><b>${z(m)}</b><span>MIN</span></div>` }
function gateDay(){ const t=openAtMs(); try{ return new Date(t).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'Europe/Paris'}) }catch(e){ return '' } }
function gateView(){ const want=['golden','orange','tomate','batavia','carotte'], withImg=S.products.filter(p=>okImg(p.img));
  const picks=want.map(w=>withImg.find(p=>norm(p.name).includes(w))).filter(Boolean); const prods=(picks.length>=3?picks:withImg.slice(0,5)).slice(0,5);
  const day=gateDay(), isApp=route.cur==='app';
  return `<div class="gate-w">
    <img class="gate-logo" src="icones/fruwa-icone-512.png" alt="">
    <div class="gate-wm"><b>FRU</b><i>WA</i><small>by BW</small></div>
    <div class="gate-k">BIENTÔT</div>
    <h1>Ouverture<br><span>${esc(day)}</span></h1>
    <p class="gate-sub">La prise de commande ouvre le ${esc(day)}. Fruits et légumes frais, livrés chez vous à Toulon et ses alentours.</p>
    <div class="gate-cd" id="gateCd" aria-label="Temps restant avant l'ouverture">${gateCount()}</div>
    ${prods.length?`<div class="gate-prods" aria-hidden="true">${prods.map(p=>`<img src="${esc(p.img)}" alt="" loading="lazy">`).join('')}</div>`:''}
    <ul class="gate-card">
      <li><i>1</i><div>Commandez avant ${esc(String(CUTOFF_H))} h</div></li>
      <li><i>2</i><div>Livré le lendemain<small>selon les créneaux disponibles</small></div></li>
      <li><i>3</i><div>Paiement à la livraison<small>espèces ou carte</small></div></li>
    </ul>
    <p class="gate-soc">Suivez-nous : <b>@fruwa83</b> sur Instagram et TikTok</p>
    <p class="gate-pro">${isApp?'<button class="link" type="button" data-act="gatePro">Espace pro</button>':'<a href="#pro">Espace pro</a> · <a href="#mentions">Mentions légales</a>'}</p>
  </div>` }
setInterval(()=>{ if(!document.body.classList.contains('prelaunch')) return; if(!prelaunch()){ render(); return } const el=document.getElementById('gateCd'); if(el) el.innerHTML=gateCount() },20000);
function render(keepScroll){
  migrateAll();
  const [v,arg]=viewOf(); route.cur=v;
  const gated=prelaunch()&&!gateAllowed(v);
  document.body.classList.toggle('prelaunch',gated);
  if(gated){ document.body.classList.remove('appmode'); $('#siteHeader').hidden=true; $('#cutoffBar').hidden=true; $('#siteMain').hidden=true; $('#siteFooter').hidden=true;
    document.querySelectorAll('[data-view]').forEach(s=>{s.hidden=true;s.innerHTML=''}); $('#appStage').hidden=false; $('#appStage').innerHTML=gateView(); applyTheme(); return }
  const isApp=v==='app';
  document.body.classList.toggle('appmode',isApp);
  $('#siteHeader').hidden=isApp; $('#cutoffBar').hidden=isApp; $('#siteMain').hidden=isApp; $('#siteFooter').hidden=isApp;
  const y=scrollY, apY=$('#apView')?.scrollTop||0;
  if(isApp){ document.querySelectorAll('[data-view]').forEach(s=>{s.hidden=true;s.innerHTML=''}); $('#appStage').hidden=false; $('#appStage').innerHTML=appStage(); if(keepScroll&&$('#apView')) $('#apView').scrollTop=apY }
  else { $('#appStage').hidden=true; $('#appStage').innerHTML='';
    document.querySelectorAll('[data-view]').forEach(s=>{ const on=s.dataset.view===v; s.hidden=!on; s.innerHTML=on?V[v](arg):'' });
  }
  chrome(v); applyTheme();
  if(v==='commande') checkCp();
  if(keepScroll) scrollTo(0,y);
  if(S.focusId){ const el=document.getElementById(S.focusId); if(el){ el.focus(); try{ el.setSelectionRange(el.value.length,el.value.length) }catch(_){} } S.focusId=null }
}
function applyTheme(){ const m=S.theme||'auto', dark=matchMedia('(prefers-color-scheme: dark)').matches, night=m==='night'||(m==='auto'&&dark);
  document.body.classList.toggle('night',night);
  const tb=document.getElementById('themeBtn'); if(tb){ tb.innerHTML=night?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>'; tb.setAttribute('aria-label',night?'Passer en mode jour':'Passer en mode nuit') }
  document.querySelectorAll('meta[name="theme-color"]').forEach(x=>x.setAttribute('content',night?'#0F1A14':'#FFFFFF')) }
try{ matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>applyTheme()) }catch(e){}
['gesturestart','gesturechange','gestureend'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{ if(e.touches&&e.touches.length>1) e.preventDefault() },{passive:false});
function softRender(){ const ae=document.activeElement; if(ae && /INPUT|SELECT|TEXTAREA/.test(ae.tagName) && ae.type!=='checkbox' && ae.type!=='radio'){ SH.pending=true; chromeOnly(); return } render(true) }
document.addEventListener('focusout',()=>setTimeout(()=>{ if(SH.pending){ const ae=document.activeElement; if(!(ae && /INPUT|SELECT|TEXTAREA/.test(ae.tagName))){ SH.pending=false; render(true) } } },0));
function chromeOnly(){ chrome(route.cur) }
function chrome(v){
  const t=totals(), a=me();
  $('#cartCount').textContent=t.count;
  $('#acctLink').textContent=a?a.name.split(' ')[0]:'Connexion';
  const cur=location.hash||'#accueil', nav=full=>[['#produits',full?'Tous les produits':'Tous'],...activeCats().map(c=>[catHash(c.id),c.name]),['#paniers',full?'Nos paniers':'Paniers'],['#fruwies','FRUWIES']].map(([h,l])=>`<a href="${h}" ${h===cur?'aria-current="page"':''}>${esc(l)}</a>`).join('');
  $('#mainNav').innerHTML=nav(true); $('#mobNav').innerHTML=nav(false);
  const sy=$('#sync'); sy.textContent=SH.live?'Site et application synchronisés':SH.db?'Connexion à la base…':'Mode local'; sy.classList.toggle('on',SH.live); if(typeof CL!=='undefined'&&CL.on){ sy.textContent=CL.ok===false?'Hors ligne':'Commandes en ligne'; sy.classList.toggle('on',CL.ok!==false) }
  $('#bottombar').hidden=['commande','admin','confirmation','compte','app','pro','mentions','cgv','confidentialite'].includes(v);
  $('#cookieBar').hidden=!!S.cookieOk||v==='app';
  const btn=$('#bottomBtn');
  if(v==='panier'&&t.count){ btn.textContent=t.sub>=MIN_ORDER?`Commander · ${eur(t.sub)}`:`Minimum ${eur(MIN_ORDER)} de produits`; btn.href=t.sub>=MIN_ORDER?'#commande':'#produits' }
  else if(t.count){ btn.textContent=`Voir mon panier · ${eur(t.sub)}`; btn.href='#panier' }
  else { btn.textContent='Voir les produits'; btn.href='#produits' }
  const now=new Date(), cut=new Date(now); cut.setHours(CUTOFF_H,0,0,0); const d=openDates()[0]||deliveryDates()[0];
  $('#cutoffBar').classList.toggle('closed',!S.settings.open);
  $('#cutoff').innerHTML= !S.settings.open?'<b>Commandes fermées pour le moment.</b>' : now<cut ? (()=>{const m=Math.round((cut-now)/6e4);return `Commandez avant <b>${CUTOFF_H}h</b> (encore ${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}) pour être livré <b>${fmtDate(d)}</b>.`})()
    : `Commandes de ce soir livrées <b>${fmtDate(d)}</b>.`;
}
window.addEventListener('hashchange',()=>{ render(false); scrollTo(0,0) });
/* Plusieurs onglets ouverts (site + application) : ils se mettent à jour ensemble */
window.addEventListener('storage',e=>{ if(e.key!==KEY) return; const n=load(); if(!n) return;
  const keep=SH.live?{products:S.products,promos:S.promos,settings:S.settings,costs:S.costs,cats:S.cats}:{}; const app=S.app;
  S={...n,...keep,app}; applySettings(); softRender() });

/* ================= ACTIONS ================= */
function copy(text,msg){ if(navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(()=>toast(msg),()=>toast('Copie impossible ici : sélectionnez le texte.')); else toast('Copie impossible ici : sélectionnez le texte.') }
function result(r,okMsg){ if(!r.ok){ toast(r.err); return false } if(okMsg) toast(okMsg); return true }
function addrFromCp(cp){ const z=zonesFor(cp); return z[0]||'' }
document.addEventListener('click',async e=>{
  if(e.target.closest('[data-block]')){ e.preventDefault(); toast(`Minimum ${eur(MIN_ORDER)} de produits`); return }
  const a=e.target.closest('[data-act]'); if(!a || a.tagName==='SELECT' || (a.tagName==='INPUT')) return;
  const id=a.dataset.id, o=S.orders.find(x=>x.id===id), A=AP();
  switch(a.dataset.act){
    case 'pmode': S.mode={...(S.mode||{}),[id]:a.dataset.m==='piece'?'piece':'kg'}; break;
    case 'pinc': { const sp=sprod(id); if(!sp) return; const st=stepOf(sp); if(S.cart.p[id]) S.cart.p[id]=Math.min(isPiece(sp)?99:50000,S.cart.p[id]+st); else S.pick[id]=(S.pick[id]||defQty(sp))+st; break }
    case 'pdec': { const sp=sprod(id); if(!sp) return; const st=stepOf(sp); if(S.cart.p[id]) S.cart.p[id]=Math.max(st,S.cart.p[id]-st); else S.pick[id]=Math.max(st,(S.pick[id]||defQty(sp))-st); break }
    case 'padd': { const sp=sprod(id); if(!sp) return; S.cart.p[id]=S.pick[id]||defQty(sp); toast(`${sp.name} ajouté · ${qtyLabel(sp,S.cart.p[id])}`); break }
    case 'prem': S.pick[id]=S.cart.p[id]; delete S.cart.p[id]; break;
    case 'binc': S.cart.b[id]=(S.cart.b[id]||0)+1; if(S.cart.b[id]===1) toast('Panier ajouté'); break;
    case 'bdec': S.cart.b[id]=Math.max(0,(S.cart.b[id]||0)-1); if(!S.cart.b[id]) delete S.cart.b[id]; break;
    case 'sub': S.sub=id; break;
    case 'authMode': S.authMode=id; break;
    case 'forgot': S.authMode='forgot'; break;
    case 'logout': logout(); toast('Vous êtes déconnecté'); break;
    case 'delAddr': { const m=me(); m.addresses=m.addresses.filter(x=>x.id!==id); break }
    case 'favSave': S.fav[S.session]=JSON.parse(JSON.stringify(S.cart)); toast('Panier favori enregistré'); break;
    case 'favOrder': S.cart=JSON.parse(JSON.stringify(S.fav[S.session])); toast('Panier favori ajouté à votre panier'); if(route.cur==='app'){ A.tab='cart'; break } save(); location.hash='#panier'; return;
    case 'favDel': delete S.fav[S.session]; break;
    case 'cookieOk': S.cookieOk=true; break;
    case 'delAccount': if(S.confirmDel!=='account'){ S.confirmDel='account'; break } S.confirmDel=null; { let srv=false;
      if(typeof CL!=='undefined'&&CL.on&&CL.user&&CL.user.id===S.session){ a.disabled=true; const c=await cloudDeleteAccount(); a.disabled=false; if(!c.ok){ toast(c.err); save(); render(true); return } srv=true }
      const r=deleteAccount(S.session,srv); if(!result(r,'Votre compte a été supprimé.')) break; if(route.cur==='app') A.tab='home'; break }
    case 'editOrder': { const eo=S.orders.find(x=>x.id===id&&x.acc===S.session); const r=startEdit(eo); if(!r.ok){ toast(r.err); return }
      if(r.skip.length) toast(`Plus disponible, retiré : ${r.skip.join(', ')}`); if(route.cur==='app'){ A.tab='cart'; break } save(); location.hash='#panier'; return }
    case 'editStop': stopEdit(); toast('Modification abandonnée : votre commande reste inchangée.'); if(route.cur==='app'){ A.tab='orders'; break } save(); location.hash='#compte'; return;
    case 'cancelDel': S.confirmDel=null; break;
    case 'closedAdd': { const v=$('#st-closed')?.value; if(!/^\d{4}-\d{2}-\d{2}$/.test(v||'')){ toast('Choisissez une date.'); return }
      S.settings.closed=cleanClosed([...(S.settings.closed||[]).filter(k=>k>=iso(new Date())),v]); applySettings(); const n=dayCount(v);
      if(await saveSettings()) toast(`${cap(fmtDate(fromIso(v)))} : pas de livraison${n?` (attention : ${n} commande${n>1?'s':''} déjà prévue${n>1?'s':''} ce jour-là)`:''}`); break }
    case 'slotDel': if(S.confirmDel!=='slot:'+id){ S.confirmDel='slot:'+id; break } S.confirmDel=null; S.settings.slots=cleanSlots(S.settings.slots).filter(x=>slotKey(x)!==id); applySettings(); render(true); if(await saveSettings()) toast('Créneau supprimé'); save(); return;
    case 'closedDel': S.settings.closed=(S.settings.closed||[]).filter(k=>k!==id); applySettings(); if(await saveSettings()) toast('Jour rouvert'); break;
    case 'reorder': { const r=reorder(o); if(!r.ok){ toast(r.err); return } toast(r.n?`${r.n} produit${r.n>1?'s':''} ajouté${r.n>1?'s':''} au panier${r.skip.length?` · indisponible : ${r.skip.join(', ')}`:''}`:`Ces produits ne sont plus disponibles : ${r.skip.join(', ')}`); if(route.cur==='app'){ if(r.n) A.tab='cart'; break } if(r.n){ save(); location.hash='#panier'; return } break }
    case 'rate': { const ro=S.orders.find(x=>x.id===id); if(!ro||ro.status!=='Livrée'){ toast('Vous pourrez donner votre avis après la livraison.'); return }
      const tv=document.getElementById('rvt-'+id); S.rvDraft=S.rvDraft||{}; S.rvDraft[id]={stars:+a.dataset.n,text:tv?tv.value:(ro.review?.text||'')}; render(true); return }
    case 'rv-send': { const ro=S.orders.find(x=>x.id===id), dr=(S.rvDraft||{})[id]; if(!ro||!dr) return; const tv=document.getElementById('rvt-'+id);
      const r=rateOrder(ro,dr.stars,tv?tv.value:dr.text); if(!r.ok){ toast(r.err); return }
      if(typeof CL!=='undefined'&&CL.on){ a.disabled=true; const {error}=await CL.sb.from('reviews').upsert({order_id:ro.rid,user_id:CL.user.id,stars:ro.review.stars,text:ro.review.text}); a.disabled=false;
        if(error){ toast('Avis non envoyé. Vérifiez la connexion et réessayez.'); return } pushCall({action:'review',order_id:ro.rid}) }
      delete S.rvDraft[id]; save(); render(true); toast('Merci pour votre avis !'); return }
    case 'print': window.print(); return;
    case 'copyAchats': { const {rows,baskets}=purchaseList(S.adDay); copy(`Commande FRUWA pour ${fmtDate(fromIso(S.adDay))} :\n`+rows.map(it=>`- ${it.name} : ${qtyTxt(it)}`).join('\n')+(baskets.length?'\n'+baskets.map(x=>`- ${x.q} × ${bName(x.b)}`).join('\n'):''),'Liste d\'achats copiée'); return }
    case 'copyTournee': { const os=S.orders.filter(x=>x.date===S.adDay&&x.status!=='Annulée').sort((a,b)=>a.city.localeCompare(b.city,'fr')||String(a.address).localeCompare(String(b.address),'fr'));
      copy(`Tournée FRUWA du ${fmtDate(fromIso(S.adDay))}\n`+os.map((x,i)=>{const d=amountDue(x);return `${i+1}. ${x.id} · ${acct(x.acc)?.name||''} · ${x.phone||''}\n   ${x.address}, ${x.cp||''} ${x.city}${x.notes?`\n   À savoir : ${x.notes}`:''}\n   ${x.payment==='Confirmé'?'Réglé':`À encaisser : ${d.fee==null?eur(d.prod)+' + livraison':eur(d.total)} (${x.pay})`}`}).join('\n'),'Tournée copiée'); return }
    case 'exportRecettes': { const list=recettes().filter(r=>r.at.slice(0,7)===S.adMonth); copy([['Date','N° de commande','Client','Nature','Paiement','Montant (€)'],...list.map(r=>[fmtDT(r.at),r.id,r.client,r.nature,r.method,(r.amount/100).toFixed(2).replace('.',',')])].map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\n'),'Livre des recettes copié (CSV)'); return }
    case 'copyCode': copy(me().code,'Code copié'); return;
    case 'copyMsg': copy(`Je commande mes fruits et légumes chez FRUWA. Avec mon code ${me().code}, tu as 5 € de réduction sur ta première commande !`,'Message copié'); return;
    case 'seen': S.notifs.forEach(n=>{ if(n.acc===S.session) n.seen=true }); break;
    case 'applyCode': { S.refInput=$('#co-code').value; const r=(typeof CL!=='undefined'&&CL.on)?await cloudApplyReferral(S.session,S.refInput):applyReferralCode(S.session,S.refInput); if(!r.ok){ $('#co-codeMsg').innerHTML=`<p class="msg ko">${esc(r.err)}</p>`; return } toast('Code appliqué : 5 € de réduction'); break }
    case 'promoApply': { const v=($('#'+id)?.value||'').trim().toUpperCase(); if(!v){ toast('Entrez un code promo.'); return } S.promoInput=v;
      if(typeof CL!=='undefined'&&CL.on&&CL.role!=='admin'){ const r=await cloudPromoCheck(v); if(!r.ok){ S.promoApplied=''; toast(r.err); render(true); return } }
      S.promoApplied=v; const pz=pricing(S.session,totals(),{promoCode:v}); if(pz.promo) toast(`Code ${v} appliqué`); break }
    case 'promoRemove': S.promoApplied=''; S.promoInput=''; break;
    case 'itemRm': case 'itemBack': { const po=S.orders.find(x=>x.id===S.proOrder); const i=+id; const why=a.dataset.act==='itemRm'?($('#rmw-'+i)?.value||RM_WHY[0]):'';
      const r=await removeItem(po,i,why); if(!r.ok){ toast(r.err); return } toast(why?`${po.items[i].name} retiré : ${eur(amountDue(po).prod)} de produits à encaisser`:`${po.items[i].name} remis`); save(); render(true); return }
    case 'ddApply': { const po=S.orders.find(x=>x.id===S.proOrder); const r=await applyDD(po,$('#pro-dd')?.value||''); if(!r.ok){ toast(r.err); return } toast(po.dd?`${po.dd.name} appliquée : −${eur(po.ddDisc||0)}`:'Réduction retirée'); save(); render(true); return }
    case 'ddDel': { S.settings.deliveryDiscounts=cleanDD(S.settings.deliveryDiscounts).filter(x=>x.id!==id); render(true); if(await saveSettings()) toast('Réduction supprimée'); save(); return }
    case 'unlock': { const uo=S.orders.find(x=>x.id===id); const r=await unlockDelivery(uo); if(!r.ok){ toast(r.err); return } toast(`Commande ${id} débloquée : le livreur peut valider la livraison sans code`); save(); render(true); return }
    case 'refund': { const v=Math.round(parseFloat(($('#rf-'+id).value||'').replace(',','.'))*100); if(!result(refundOrder(o,v),'Remboursement enregistré')) return; break }
    case 'adminAcc': S.adminAcc=id; break;
    case 'bordGo': { const [t,d]=String(id).split('|'); if(!['achats','tournee'].includes(t)) return; S.adminTab=t; S.adDay=d; break }
    case 'adminTab': S.adminTab=id; S.confirmDel=null; break;
    case 'exportFw': copy([['N°','Date','Client','Type','Fruwies','Solde après','Commande','Motif','Par'],...S.ledger.map(t=>[t.id,t.date,acct(t.acc)?.name,t.type,t.delta,t.after,t.order||'',t.reason,t.by])].map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\n'),'Historique copié (CSV)'); return;
    case 'tmpPrices': { const before=S.products.map(x=>({...x})); let n=0;
      S.products.forEach(x=>{ if(modesOf(x).length) return; if(x.unit==='piece') x.pp=100; else x.pk=200; x.tmp=true; n++ });
      if(!n) return; render(true);
      if((typeof CL!=='undefined'&&CL.on)?await cloudShopPush('products'):true){ save(); toast(`${n} prix provisoires mis : les produits sont visibles`) } else { S.products=before; render(true) }
      return }
    case 'catadd': { const ids=new Set(S.products.map(x=>x.id)), miss=NOUVEAU_CATALOGUE.filter(x=>!ids.has(x.id)); if(!miss.length) return;
      const before=S.products, top=Math.max(0,...S.products.map(x=>+x.order||0)); S.products=S.products.concat(JSON.parse(JSON.stringify(miss)).map((x,i)=>({...x,order:top+1+i}))); render(true);
      const ok=(typeof CL!=='undefined'&&CL.on)?await cloudShopPush('products'):(save(),true);
      if(ok) toast(`${miss.length} produits ajoutés : saisissez leur prix pour les afficher`); else { S.products=before; render(true) }
      return }
    case 'gatePro': AP().tab='pro'; if(location.hash!=='#app'){ save(); location.hash='#app'; return } break;
    case 'openAtSave': case 'openNow': case 'openAtOff': { const old=S.settings.openAt; let v=null;
      if(a.dataset.act==='openNow') v=new Date().toISOString();
      else if(a.dataset.act==='openAtSave'){ const raw=String(document.getElementById('oa-dt')?.value||''); const t=Date.parse(raw); if(!raw||!isFinite(t)){ toast('Choisissez une date et une heure.'); return } v=new Date(t).toISOString() }
      S.settings.openAt=v; render(true);
      if(await writeDoc('settings/main',S.settings)) toast(!v||!prelaunch()?'Le site est ouvert : les clients peuvent commander':'Écran d\'attente affiché jusqu\'au '+gateDay()); else { S.settings.openAt=old; render(true) }
      return }
    case 'announceSave': case 'announceOff': { const old=S.settings.announce||''; S.settings.announce=a.dataset.act==='announceOff'?'':String(document.getElementById('an-txt')?.value||'').replace(/\s+/g,' ').trim().slice(0,160); render(true);
      if(await writeDoc('settings/main',S.settings)) toast(S.settings.announce?'Annonce affichée sur l\'accueil':'Annonce retirée'); else { S.settings.announce=old; render(true) }
      return }
    case 'caResetNo': S.confirmCa=false; render(true); return;
    case 'caReset': { if(!S.confirmCa){ S.confirmCa=true; render(true); return }
      S.confirmCa=false; const old=S.settings.caFrom; S.settings.caFrom=new Date().toISOString(); render(true);
      if(await writeDoc('settings/main',S.settings)) toast('Chiffres remis à zéro : les commandes sont gardées'); else { S.settings.caFrom=old; render(true) }
      return }
    case 'caAll': { const old=S.settings.caFrom; S.settings.caFrom=null; render(true); if(!(await writeDoc('settings/main',S.settings))){ S.settings.caFrom=old; render(true) } return }
    case 'resetOrders': { const v=(document.getElementById('rz-ok')?.value||'').trim().toUpperCase(); if(v!=='EFFACER'){ toast('Tapez EFFACER pour confirmer.'); return }
      S.rzBusy=true; render(true);
      try{
        if(typeof CL!=='undefined'&&CL.on){ const {data,error}=await CL.sb.rpc('admin_reset_orders',{confirm:'EFFACER'}); if(error) throw error; S.orders=[]; S.rzTxt=''; toast(`${data} commande${data>1?'s':''} effacée${data>1?'s':''}`); await cloudPull() }
        else { const n=S.orders.length; S.orders=[]; S.rzTxt=''; save(); toast(`${n} commande${n>1?'s':''} effacée${n>1?'s':''}`) }
      }catch(e){ toast(/admin_reset_orders|function/i.test(e.message||'')?'Fichier 19-remise-a-zero.sql pas encore installé dans Supabase.':cloudErr(e)) }
      S.rzBusy=false; render(true); return }
    case 'catnewno': S.confirmCat=false; render(true); return;
    case 'catnew': { if(!S.confirmCat){ S.confirmCat=true; render(true); return }
      S.confirmCat=false; const before=S.products; S.products=JSON.parse(JSON.stringify(NOUVEAU_CATALOGUE)); S.cart.p={}; render(true);
      const ok=(typeof CL!=='undefined'&&CL.on)?await cloudShopPush('products'):(save(),true);
      if(ok) toast('Nouveau catalogue installé : saisissez les prix pour afficher les produits'); else { S.products=before; render(true) }
      return }
    case 'pdel': if(S.confirmDel===id){ S.confirmDel=null; const p=prod(id); S.products=S.products.filter(x=>x.id!==id); delete S.cart.p[id]; delete S.cart.p[id+PC]; render(true); if(await deleteDoc('products/'+id)) toast(`${p.name} supprimé`); save(); return } S.confirmDel=id; break;
    case 'promoDel': if(S.confirmDel==='promo:'+id){ S.confirmDel=null; S.promos=S.promos.filter(x=>x.code!==id); render(true); if(await deleteDoc('promos/'+id)) toast(`Code ${id} supprimé`); save(); return } S.confirmDel='promo:'+id; break;
    case 'zoneDel': { if(S.confirmDel!=='zone:'+id){ S.confirmDel='zone:'+id; break } S.confirmDel=null; S.settings.zones=S.settings.zones.filter(z=>z.name!==id); applySettings(); render(true); if(await saveSettings()) toast(`${id} supprimée des zones de livraison`); save(); return }
    case 'reset': { const keep={products:S.products,promos:S.promos,settings:S.settings,costs:S.costs,cats:S.cats,staff:S.staff,staffSession:S.staffSession,adminTab:S.adminTab}; try{localStorage.removeItem(KEY)}catch(_){ } S={...freshState(),...keep}; applySettings(); toast('Commandes et comptes de ce navigateur réinitialisés'); break }
    /* espace pro, catalogues, équipe */
    case 'staffLogout': S.staffSession=null; S.proOrder=null; toast('Déconnecté de l\'Espace pro'); if(route.cur==='admin'){ save(); location.hash='#pro'; return } break;
    case 'proOpen': S.proOrder=id; break;
    case 'pimgdel': { const pp=prod(id); if(!pp) return; const old=pp.img; pp.img=null; render(true); if(await saveProduct(pp)){ toast(`Photo de ${pp.name} retirée : l'illustration revient`); removePhoto(old) } save(); return }
    case 'proWeigh': { const po=S.orders.find(x=>x.id===S.proOrder); if(!po) return; const w={}; po.items.forEach((it,i)=>{ const el=document.getElementById('wr-'+i); if(it.est&&el) w[i]=el.value });
      weighOrder(po,w); if(needsWeigh(po)){ toast('Indiquez le poids réel de chaque produit à la pièce.'); break } logOrder(po,`Pesée : nouveau total produits ${eur(po.sub)}`); toast(`Prix réel calculé : ${eur(amountDue(po).total)} à encaisser`); break }
    case 'proClose': S.proOrder=null; break;
    case 'proArrive': { const po=S.orders.find(x=>x.id===S.proOrder); if(!po||po.status!=='En livraison'){ toast('Passez d\'abord la commande « En livraison ».'); return }
      const last=S.arrived?.[po.id]; if(last&&Date.now()-new Date(last).getTime()<120000){ toast('Client déjà prévenu il y a moins de 2 minutes.'); return }
      S.arrived={...(S.arrived||{}),[po.id]:new Date().toISOString()}; notify(po.acc,`Votre livreur arrive dans quelques minutes (commande ${po.id}).`); logOrder(po,'Client prévenu : livreur en approche');
      if(CL.on&&po.rid){ const r=await pushCall({action:'arrive',order_id:po.rid}); toast(r&&r.sent>0?'Client prévenu sur son téléphone':'Le client n\'a pas activé les notifications : appelez-le si besoin.') } else toast('Client prévenu'); break }
    case 'proStart': { const po=S.orders.find(x=>x.id===S.proOrder); if(result(setStatus(po,'En livraison'),'Commande en livraison : le client est prévenu')) logOrder(po,'Départ en livraison'); break }
    case 'quickCat': { const r=await addCatalog(id); if(!r.ok) return toast(r.err); save(); return }
    case 'catUp': case 'catDown': { const l=cats(), i=l.findIndex(c=>c.id===id), j=a.dataset.act==='catUp'?i-1:i+1; if(j<0||j>=l.length) return; const t=l[i].order; l[i].order=l[j].order; l[j].order=t; if(l[i].order===l[j].order){ l.forEach((c,k)=>c.order=k); [l[i].order,l[j].order]=[l[j].order,l[i].order] } render(true); await saveAllCats(); save(); return }
    case 'catDel': { if(S.confirmDel!=='cat:'+id){ S.confirmDel='cat:'+id; break } S.confirmDel=null;
      if(S.cats.length<=1){ toast('Il faut garder au moins un catalogue.'); break }
      const c=S.cats.find(x=>x.id===id), gone=S.products.filter(p=>p.cat===id);
      S.products=S.products.filter(p=>p.cat!==id); gone.forEach(p=>{ delete S.cart.p[p.id]; delete S.cart.p[p.id+PC] }); S.cats=S.cats.filter(x=>x.id!==id); render(true);
      for(const p of gone) await deleteDoc('products/'+p.id); await deleteDoc('categories/'+id); toast(`Catalogue « ${c.name} » supprimé${gone.length?` avec ${gone.length} produit${gone.length>1?'s':''}`:''}`); save(); render(true); return }
    case 'staffDel': { if(S.confirmDel!=='staff:'+id){ S.confirmDel='staff:'+id; break } S.confirmDel=null; const m=S.staff.find(x=>x.id===id);
      if(m.role==='admin' && S.staff.filter(x=>x.role==='admin').length<=1){ toast('Il faut garder au moins un administrateur.'); break }
      S.staff=S.staff.filter(x=>x.id!==id); toast(`${m.name} retiré de l'équipe`); break }
    /* application */
    case 'push-on': { const b=a; b.disabled=true; const r=await pushEnable(); b.disabled=false; toast(r.ok?'Notifications activées ✓':r.err); render(true); return }
    case 'resetAgain': S.resetSent=null; render(true); return;
    case 'a-legal': { if(!LEGAL[id]) return; A.legal=id; A.tab='legal'; A.sheet=null; render(false); document.getElementById('apView')?.scrollTo?.(0,0); save(); return }
    case 'a-guest': A.guest=true; A.tab='shop'; A.sheet=null; render(false); save(); return;
    case 'a-tab': A.tab=id; A.sheet=null; if(id==='checkout'&&!S.session){ /* formulaire de connexion affiché */ } render(false); save(); return;
    case 'a-cat': A.cat=id; A.sub=''; A.tab='shop'; break;
    case 'a-theme': S.theme=id; applyTheme(); break;
    case 'theme-cycle': S.theme=document.body.classList.contains('night')?'day':'night'; applyTheme(); break;
    case 'a-sub': A.sub=id; break;
    case 'a-open': { const bp=prod(baseId(id)); if(!bp||!modesOf(bp).length) return; const k=String(id).endsWith(PC)?id:keyOf(bp.id,curMode(bp)); A.sheet=k; A.pick=S.cart.p[k]||defQty(sprod(k)); A.anim=true; break }
    case 'a-mode': { const u=a.dataset.m==='piece'?'piece':'kg', k=keyOf(id,u); if(!sprod(k)) return; S.mode={...(S.mode||{}),[id]:u}; A.sheet=k; A.pick=S.cart.p[k]||defQty(sprod(k)); A.anim=false; break }
    case 'a-close': A.sheet=null; break;
    case 'a-push-close': clearTimeout(appPush.t); A.push=null; break;
    case 'a-inc': { const sp=sprod(A.sheet); if(!sp) return; A.pick=Math.min(isPiece(sp)?99:50000,A.pick+stepOf(sp)); break }
    case 'a-dec': { const sp=sprod(A.sheet); if(!sp) return; A.pick=Math.max(stepOf(sp),A.pick-stepOf(sp)); break }
    case 'a-add': { const sp=sprod(A.sheet); if(!sp) return; S.cart.p[A.sheet]=A.pick; appPush(`${sp.name} · ${qtyLabel(sp,A.pick)} dans votre panier`); A.sheet=null; break }
    case 'a-remove': delete S.cart.p[A.sheet]; A.sheet=null; break;
    default: return;
  }
  save(); render(true);
});
document.addEventListener('change',e=>{ const t=e.target; if(t?.name!=='date') return; const f=t.closest('#checkout,#ap-checkout'), box=f?.querySelector('.slot-box'); if(box) box.innerHTML=slotPicker(t.value,f.id==='ap-checkout') });
document.addEventListener('change',async e=>{
  const a=e.target.closest('[data-act]'); if(!a||a.tagName==='BUTTON') return;
  const id=a.dataset.id, p=prod(id), o=S.orders.find(x=>x.id===id);
  const prodWrite=async(msg)=>{ render(true); if(await saveProduct(p)) toast(msg); save() };
  switch(a.dataset.act){
    case 'pcat': p.cat=a.value; return prodWrite('Catégorie mise à jour');
    case 'punit': p.unit=a.value==='piece'?'piece':'kg'; return prodWrite(`${p.name} : affiché d'abord ${p.unit==='piece'?'à la pièce':'au poids'}`);
    case 'qty': case 'aqty': { const sp=sprod(id); if(!sp) return; const r=parseQty(sp,a.value); if(!r){ toast(isPiece(sp)?'Tapez un nombre de pièces, par exemple 3.':'Tapez par exemple 1,5 kg ou 500 g.'); render(true); return }
      if(a.dataset.act==='aqty') AP().pick=r.q; else if(S.cart.p[id]) S.cart.p[id]=r.q; else S.pick[id]=r.q; if(r.note) toast(r.note); break }
    case 'psub': p.sub=a.value.trim(); return prodWrite('Sous-catégorie mise à jour');
    case 'porigin': p.origin=a.value.trim(); return prodWrite('Origine mise à jour');
    case 'ppw': { const v=a.value.trim()===''?null:Math.round(parseFloat(a.value.replace(',','.'))); if(v!=null&&!(v>0)){ toast('Poids invalide'); render(true); return } p.pw=v; if(!modesOf(p).includes(p.unit)) p.unit=modesOf(p)[0]||'kg';
      return prodWrite(v?`${p.name} : ≈ ${v} g la pièce${p.pp>0?'':' (prix à la pièce estimé, pesé à la livraison)'}`:`${p.name} : poids moyen retiré`) }
    case 'ppk': case 'ppp': { const pc=a.dataset.act==='ppp', f=pc?'pp':'pk', other=pc?'pk':'pp', lbl=pc?'pièce':'kg'; p.tmp=false;
      if(a.value.trim()===''){ if(!(p[other]>0)){ toast('Il faut au moins un prix : au kilo ou à la pièce.'); render(true); return } p[f]=null; if(!modesOf(p).includes(p.unit)) p.unit=modesOf(p)[0]; return prodWrite(`${p.name} : plus vendu ${pc?'à la pièce':'au poids'}`) }
      const v=Math.round(parseFloat(a.value.replace(',','.'))*100); if(!(v>0)){ toast('Prix invalide'); render(true); return } p[f]=v; return prodWrite(`Prix mis à jour : ${eur(v)}/${lbl}, partout`) }
    case 'pimg': { const file=a.files&&a.files[0]; a.value=''; if(!file) return; if(!/^image\//.test(file.type||'image/')){ toast('Choisissez une image.'); return }
      S.imgBusy=p.id; render(true);
      try{ const url=await uploadPhoto(p,file); if(!url){ S.imgBusy=null; render(true); return } const old=p.img; p.img=url; S.imgBusy=null; await prodWrite(`Photo de ${p.name} enregistrée`); removePhoto(old) }
      catch(err){ S.imgBusy=null; render(true); toast('Impossible de lire cette image. Essayez une autre photo (JPEG ou PNG).') }
      return }
    case 'pvis': p.visible=a.checked; return prodWrite(a.checked?'Produit visible':'Produit masqué');
    case 'pmax': { const raw=a.value.trim().replace(',','.'), n=raw===''?null:parseFloat(raw); if(n!=null&&!(n>0)){ toast('Quantité invalide (laissez vide pour illimité)'); render(true); return }
      p.dayMax=n==null?null:Math.round(limKg(p)?n*1000:n); return prodWrite(n==null?`${p.name} : sans limite par jour`:`${p.name} : ${limTxt(p,p.dayMax)} au plus par jour de livraison`) }
    case 'pout': p.out=a.checked; return prodWrite(a.checked?`${p.name} : épuisé (plus commandable)`:`${p.name} : de nouveau disponible`);
    case 'pfeat': p.featured=a.checked; return prodWrite(a.checked?`${p.name} mis en avant sur l'accueil`:`${p.name} n'est plus mis en avant`);
    case 'adDay': S.adDay=a.value; break;
    case 'adMonth': S.adMonth=a.value; break;
    case 'reviewText-old': { const ro=S.orders.find(x=>x.id===id); if(ro?.review){ ro.review.text=a.value.trim().slice(0,300); toast('Commentaire enregistré') } break }
    case 'pbuy': { if(a.value==='') delete S.costs[id]; else S.costs[id]=Math.round(parseFloat(a.value.replace(',','.'))*100); render(true); if(await saveCosts()) toast('Prix d\'achat enregistré'); save(); return }
    case 'promoActive': { const pr=findPromo(id); pr.active=a.checked; render(true); if(await savePromo(pr)) toast(a.checked?'Code activé':'Code désactivé'); save(); return }
    case 'setOpen': { S.settings.open=a.checked; render(true); if(await saveSettings()) toast(a.checked?'Commandes ouvertes':'Commandes fermées, sur le site et l\'application'); save(); return }
    case 'status': { const before=S.ledger.length; if(result(setStatus(o,a.value),`Statut : ${a.value}`)) logOrder(o,`Statut : ${a.value}`); if(S.ledger.length>before) toast(`Fruwies crédités à ${acct(o.acc).name}`); break }
    case 'payment': { const before=S.ledger.length; if(result(setPayment(o,a.value))) logOrder(o,`Paiement : ${a.value}`); if(S.ledger.length>before) toast(`Fruwies crédités à ${acct(o.acc).name}`); break }
    case 'fwUse': S.fwUse=+a.value; break;
    case 'bkPc': case 'bkKg': case 'bkComp': case 'bkVis': { const b=bsk(id); if(!b) return; const act=a.dataset.act, v=a.value.trim();
      const list=cleanBaskets(S.settings.baskets); let x=list.find(y=>y.id===id); if(!x){ x={id,pc:b.pc,kg:b.kg,comp:b.comp||'',visible:b.visible!==false,set:b.set}; list.push(x) }
      let msg;
      if(act==='bkPc'){ const n=Math.round(parseFloat(v.replace(',','.'))*100); if(!(n>0)){ toast('Prix invalide'); render(true); return } x.pc=n; x.set=true; msg=`${bName(b)} : ${eur(n)}` }
      else if(act==='bkKg'){ const n=Math.round(parseFloat(v.replace(',','.'))*10)/10; if(!(n>0)){ toast('Poids invalide'); render(true); return } x.kg=n; x.set=true; msg=`${bName(b)} : ≈ ${String(n).replace('.',',')} kg` }
      else if(act==='bkComp'){ x.comp=v.slice(0,300); x.set=true; msg=v?'Composition enregistrée':'Composition retirée' }
      else { x.visible=a.checked; msg=a.checked?`${bName(b)} : de nouveau proposé`:`${bName(b)} : masqué` }
      S.settings.baskets=list; applySettings(); render(true); if(await saveSettings()) toast(msg); save(); return }
    case 'zoneKm': case 'zoneFee': { const z=S.settings.zones[+id], key=a.dataset.act==='zoneKm'?'km':'fee', v=a.value.trim();
      if(v===''){ z[key]=null } else { const n=parseFloat(v.replace(',','.')); if(!(n>=0)){ toast('Valeur invalide'); render(true); return } z[key]=key==='km'?Math.round(n*10)/10:Math.round(n*100) }
      applySettings(); render(true); const f=deliveryFee(z.name,0,false); if(await saveSettings()) toast(`${z.name} : livraison ${f==null?'à confirmer':eur(f)}`); save(); return }
    case 'catActive': { const c=S.cats.find(x=>x.id===id); c.active=a.checked; render(true); if(await saveCat(c)) toast(a.checked?`« ${c.name} » visible sur le site et l'application`:`« ${c.name} » masqué`); save(); return }
    case 'catRename': { const c=S.cats.find(x=>x.id===id), v=a.value.trim(); if(!v){ toast('Le nom ne peut pas être vide.'); render(true); return } c.name=v; render(true); if(await saveCat(c)) toast('Catalogue renommé'); save(); return }
    case 'newCat': S.newCat=a.value; return;
    case 'feeMode': { const fm=a.closest('form'); fm.querySelector('.fee-flat').hidden=a.value!=='flat'; fm.querySelector('.fee-km').hidden=a.value==='flat'; return }
    case 'pickCity': S.city=a.value; break;
    case 'apAddr': S.apAddr=a.value; break;
    case 'pickAddr': { const ad=me().addresses.find(x=>x.id===a.value); if(ad){ S.cp=ad.cp; S.addr=ad.address } break }
    default: return;
  }
  save(); render(true);
});
document.addEventListener('input',e=>{
  if(e.target.id==='search'){ S.q=e.target.value; $('#pgrid').innerHTML=shopGrid(viewOf()[1]); save() }
  if(e.target.id==='ap-q'){ AP().q=e.target.value; S.focusId='ap-q'; render(true) }
  if(e.target.id==='co-cp'){ const v=e.target.value.trim(); if(v.length===5&&v!==S.cp){ S.cp=v; S.focusId='co-cp'; render(true) } else checkCp() }
  if(e.target.id==='co-address') S.addr=e.target.value;
  if(e.target.id==='co-notes') S.notes=e.target.value;
  if(e.target.id==='co-code') S.refInput=e.target.value;
  if(/promo$/.test(e.target.id)) S.promoInput=e.target.value;
  if(e.target.id==='ap-addr') $('#ap-newaddr').hidden=e.target.value!=='new';
  if(e.target.id==='pro-fee'){ const o=S.orders.find(x=>x.id===S.proOrder), v=parseFloat(e.target.value.replace(',','.')); $('#pro-due').textContent=v>=0?eur(amountDue(o).prod+Math.round(v*100)):eur(amountDue(o).prod)+' + livraison' }
});
// remplissage automatique du téléphone (Safari, Chrome) : parfois sans événement « input »
document.addEventListener('change',e=>{ if(e.target.id==='co-cp') checkCp(); if(e.target.id==='co-address') S.addr=e.target.value });
function checkCp(){
  const i=$('#co-cp'), m=$('#co-cpMsg'), sel=$('#co-city'), fee=$('#co-fee'); if(!i) return;
  const v=i.value.trim(), z=zonesFor(v); S.cp=v; const cur=sel.value;
  sel.innerHTML=(z.length?z:['—']).map(n=>`<option ${n===cur?'selected':''}>${esc(n)}</option>`).join('');
  m.innerHTML= v.length<5?'' : z.length?'<p class="msg ok">Nous livrons à cette adresse.</p>':'<p class="msg ko">Désolé, nous ne livrons pas encore ce code postal.</p>';
  fee.innerHTML= (z.length && deliveryFee(sel.value,totals().sub,!!pricing(S.session,totals(),{promoCode:S.promoApplied}).promo?.freeShip)==null)?`<p class="msg info">Frais de livraison à confirmer pour ${esc(sel.value)} : FRUWA vous indiquera le montant avant la livraison.</p>`:'';
}
document.addEventListener('submit',async e=>{
  e.preventDefault(); const f=e.target, F=n=>(f.elements[n]?.value??'').trim(), err=f.querySelector('[data-err]'), fail=m=>{ if(err) err.textContent=m; else toast(m) };
  const form=f.dataset.form||f.id;
  if(form==='zoneForm'){
    const v=$('#zoneCp').value.trim(), z=zonesFor(v), m=$('#zoneMsg');
    if(!/^\d{5}$/.test(v)){ m.innerHTML='<p class="msg ko">Entrez un code postal à 5 chiffres.</p>'; return }
    S.cp=v; save(); m.innerHTML= z.length?`<p class="msg ok">On livre à ${esc(z.join(' et '))} ! <a href="#produits">Choisir mes produits</a></p>`:'<p class="msg ko">Nous ne livrons pas encore ce code postal.</p>'; return;
  }
  if(form==='login'){ const r=await login({email:F('email'),pw:f.elements.pw.value}); if(!r.ok) return fail(r.err); toast('Bienvenue !'); save(); render(false); return }
  if(form==='signup'){ const r=await signup({name:F('name'),email:F('email'),phone:F('phone'),pw:f.elements.pw.value,code:F('code')}); if(!r.ok) return fail(r.err); S.authMode='login'; toast('Compte créé, avec votre compte FRUWIES'); save(); render(false); return }
  if(form==='forgot' && CLON() && S.resetSent){ const code=F('code').replace(/\s/g,''), pw=f.elements.pw.value, pw2=f.elements.pw2.value;
    if(!/^\d{6,10}$/.test(code)) return fail('Entrez le code à chiffres reçu par e-mail.');
    if(pw.length<8) return fail('Le mot de passe doit faire au moins 8 caractères.'); if(pw!==pw2) return fail('Les deux mots de passe ne sont pas identiques.');
    const v=await CL.sb.auth.verifyOtp({email:S.resetSent,token:code,type:'recovery'}); if(v.error) return fail(/expired|invalid/i.test(v.error.message)?'Code incorrect ou expiré. Vérifiez-le ou demandez un nouveau code.':cloudErr(v.error));
    const u=await CL.sb.auth.updateUser({password:pw}); if(u.error) return fail(cloudErr(u.error));
    S.recovery=null; S.resetSent=null; S.authMode='login'; await cloudAttach(u.data.user); save(); render(false); toast('Mot de passe modifié. Vous êtes connecté.'); return }
  if(form==='forgot' && CLON()){ const em=F('email').toLowerCase(); if(!/^\S+@\S+\.\S+$/.test(em)) return fail('Indiquez un e-mail valide.');
    const {error}=await CL.sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+location.pathname}); if(error) return fail(cloudErr(error));
    S.resetSent=em; save(); render(true); toast('Code envoyé par e-mail'); return }
  if(form==='newpw'){ const pw=f.elements.pw.value, pw2=f.elements.pw2.value; if(pw.length<8) return fail('Le mot de passe doit faire au moins 8 caractères.'); if(pw!==pw2) return fail('Les deux mots de passe ne sont pas identiques.');
    const {data,error}=await CL.sb.auth.updateUser({password:pw}); if(error) return fail(cloudErr(error));
    S.recovery=null; S.resetSent=null; S.authMode='login'; await cloudAttach(data.user); save(); render(false); toast('Mot de passe modifié. Vous êtes connecté.'); return }
  if(form==='forgot'){ const a=S.accounts.find(x=>x.email===F('email').toLowerCase()); if(!a) return fail('Aucun compte avec cet e-mail.'); if(f.elements.pw.value.length<8) return fail('8 caractères minimum.'); a.pw=await hashPw(f.elements.pw.value); S.authMode='login'; toast('Mot de passe modifié. Connectez-vous.'); save(); render(false); return }
  if(form==='profile'){ const a=me(); if(!F('name')) return fail('Indiquez votre nom.'); if(F('phone').replace(/\D/g,'').length<10) return fail('Téléphone invalide.'); a.name=F('name'); a.phone=F('phone'); toast('Informations enregistrées'); save(); render(true); return }
  if(form==='addr'){ const cp=F('cp'), city=addrFromCp(cp); if(!F('address')) return fail('Indiquez l\'adresse.'); if(!city) return fail('Ce code postal n\'est pas dans notre zone de livraison.'); me().addresses.push({id:'ad'+Date.now().toString(36),address:F('address'),cp,city}); toast('Adresse ajoutée'); save(); render(true); return }
  if(form==='addProd'){
    const name=F('name'), cts=v=>{const n=Math.round(parseFloat(String(v).replace(',','.'))*100);return n>0?n:null}, pk=cts(F('pk')), pp=cts(F('pp')), buy=F('buy'), buyp=F('buyp');
    if(!name||!(pk||pp)) return fail('Nom et au moins un prix de vente (au kilo ou à la pièce) obligatoires.');
    const id='p'+Date.now().toString(36), p={id,name,cat:F('cat'),unit:pk?'kg':'piece',sub:F('sub'),origin:F('origin'),pk,pp,color:F('color')||'#9AA59C',shape:F('shape')||'round',visible:true,order:Math.max(0,...S.products.map(x=>x.order??0))+1};
    S.products.push(p); if(buy!==''){ S.costs[id]=Math.round(parseFloat(String(buy).replace(',','.'))*100) } if(buyp!==''){ S.costs[id+PC]=Math.round(parseFloat(String(buyp).replace(',','.'))*100) }
    render(true); const ok=await saveProduct(p); if(buy!==''||buyp!=='') await saveCosts(); if(ok) toast(`${name} ajouté au site et à l'application`); save(); return;
  }
  if(form==='addPromo'){
    const code=F('code').toUpperCase().replace(/\s+/g,''), type=F('type'), val=parseFloat(String(F('value')).replace(',','.'));
    if(!/^[A-Z0-9_-]{3,20}$/.test(code)) return fail('Le code doit faire 3 à 20 caractères (lettres, chiffres, - ou _).');
    if(findPromo(code)) return fail('Ce code existe déjà.');
    if(type!=='freeship' && !(val>0)) return fail('Indiquez la valeur de la réduction.');
    if(type==='percent' && val>100) return fail('Un pourcentage ne peut pas dépasser 100.');
    if(F('start')&&F('end')&&F('end')<F('start')) return fail('La date de fin est avant la date de début.');
    const pr={code,type,value:type==='percent'?Math.round(val):type==='amount'?Math.round(val*100):0,min:F('min')?Math.round(parseFloat(String(F('min')).replace(',','.'))*100):0,start:F('start'),end:F('end'),
      maxUses:Math.max(0,parseInt(F('maxUses'))||0),perClient:Math.max(0,parseInt(F('perClient'))||0),firstOrder:f.elements.firstOrder.checked,cumul:f.elements.cumul.checked,active:f.elements.active.checked,note:F('note'),created:iso(new Date())};
    S.promos.push(pr); render(true); if(await savePromo(pr)) toast(`Code ${code} créé : utilisable sur le site et l'application`); save(); return;
  }
  if(form==='pushSend'){ const r=await pushBroadcast(F('title'),F('body')); if(!r.ok) return fail(r.err); f.reset(); toast(r.msg); return }
  if(form==='staffLogin'){ const r=await staffLogin(F('email'),f.elements.pw.value); if(!r.ok) return fail(r.err); toast(`Bonjour ${r.s.name.split(' ')[0]} !`); save(); render(false); return }
  if(form==='findOrder'){ let v=F('num').toUpperCase().replace(/\s+/g,''); if(/^\d+$/.test(v)) v='F-'+v; else if(/^F\d+$/.test(v)) v='F-'+v.slice(1);
    const o=S.orders.find(x=>x.id===v); if(!o) return fail(`Commande ${v||''} introuvable. Vérifiez le numéro (dans la maquette, seules les commandes passées dans ce navigateur sont visibles).`); S.proOrder=o.id; save(); render(true); return }
  if(form==='collect'){ const o=S.orders.find(x=>x.id===S.proOrder); if(!o) return;
    if(o.status==='Annulée') return fail('Cette commande est annulée.');
    if(!o.codeOk){ const rc=await checkCode(o,F('dcode')); if(!rc.ok){ save(); return fail(rc.err) } save() }
    if((o.items||[]).some(it=>it.est)){ const w={}; o.items.forEach((it,i)=>{ if(it.est&&f.elements['wr-'+i]) w[i]=f.elements['wr-'+i].value }); weighOrder(o,w); if(needsWeigh(o)) return fail('Indiquez le poids réel de chaque produit à la pièce.') }
    if(amountDue(o).fee==null){ const v=parseFloat(F('fee').replace(',','.')); if(!(v>=0)) return fail('Indiquez les frais de livraison.'); o.fee=Math.round(v*100) }
    const method=f.querySelector('[name=method]:checked')?.value; if(!method) return fail('Choisissez le moyen de paiement.');
    if(!f.elements.handed.checked) return fail('Confirmez que la commande a été remise au client.');
    const total=amountDue(o).total, before=balance(o.acc);
    o.collected={method,amount:total,at:new Date().toISOString(),by:staffMe()?.name||'Administration'}; o.pay=method;
    setPayment(o,'Confirmé'); logOrder(o,`Encaissement validé : ${eur(total)} (${method})`);
    const r=setStatus(o,'Livrée'); if(r.ok) logOrder(o,'Commande livrée');
    const gained=balance(o.acc)-before; toast(`Encaissement validé : ${eur(total)}${gained>0?` · +${gained} Fruwies pour le client`:''}`); save(); render(true); return }
  if(form==='proIssue'){ const o=S.orders.find(x=>x.id===S.proOrder); const why=F('why'), note=F('note'); if(!why) return fail('Choisissez le problème.');
    logOrder(o,`Problème signalé : ${why}${note?' ('+note+')':''}`); notify(o.acc,`Livraison de la commande ${o.id} : ${why.toLowerCase()}. FRUWA va vous contacter.`); toast('Problème signalé à l\'administration'); save(); render(true); return }
  if(form==='addCat'){ const r=await addCatalog(F('name')); if(!r.ok) return fail(r.err); save(); return }
  if(form==='addStaff'){ const email=F('email').toLowerCase(); if(!F('name')) return fail('Indiquez le nom.'); if(!/^\S+@\S+\.\S+$/.test(email)) return fail('E-mail invalide.');
    if(S.staff.some(x=>x.email===email)) return fail('Ce membre existe déjà.'); if(f.elements.pw.value.length<8) return fail('Mot de passe : 8 caractères minimum.');
    S.staff.push({id:'s'+Date.now().toString(36),name:F('name'),email,role:F('role'),pw:await hashPw(f.elements.pw.value)}); toast(`${F('name')} ajouté à l'équipe`); save(); render(true); return }
  if(form==='staffPw'){ const m=S.staff.find(x=>x.id===F('who')); if(f.elements.pw.value.length<8) return fail('Mot de passe : 8 caractères minimum.'); m.pw=await hashPw(f.elements.pw.value); toast(`Mot de passe de ${m.name} modifié`); save(); render(true); return }
  if(form==='adjust'){ const r=(typeof CL!=='undefined'&&CL.on)?await cloudAdjust(F('acc'),F('n'),F('r')):adminAdjust(F('acc'),F('n'),F('r')); if(!r.ok) return fail(r.err); S.adminAcc=F('acc'); save(); render(true); toast('Correction enregistrée'); return }
  if(form==='settings'){
    const cents=n=>Math.round(parseFloat(String(F(n)).replace(',','.'))*100);
    const c0=n=>String(F(n)).trim()===''?0:cents(n), dc=[0,1,2,3,4,5,6].map(i=>String(F('dc'+i)).trim()), s={...S.settings,dayCaps:dc.map(v=>v===''?null:parseInt(v)),minOrder:c0('minOrder'),freeFrom:c0('freeFrom'),cutoff:parseInt(F('cutoff')),capacity:parseInt(F('capacity')),
      baseFee:cents('baseFee'),perKm:cents('perKm'),maxFee:F('maxFee')===''?0:cents('maxFee'),origin:F('origin')||'Hyères',
      feeMode:f.querySelector('[name=feeMode]:checked')?.value||'km',flatFee:F('flatFee')===''?null:cents('flatFee')};
    if(s.feeMode==='flat' && (s.flatFee==null || !(s.flatFee>=0))) return fail('Indiquez le montant du tarif unique.');
    if([s.minOrder,s.freeFrom,s.cutoff,s.capacity,s.baseFee,s.perKm,s.maxFee].some(x=>!(x>=0))||(s.flatFee!=null&&!(s.flatFee>=0))||s.cutoff>23||s.capacity<1||s.dayCaps.some(v=>v!==null&&!(v>=0))) return fail('Vérifiez les valeurs : elles doivent être des nombres positifs.');
    S.settings=s; applySettings(); render(true); if(await saveSettings()) toast('Règles enregistrées, sur le site et l\'application'); save(); return;
  }
  if(form==='addSlot'){ const from=F('from'), to=F('to'), c=F('cap'), days=[...f.querySelectorAll('[name=sd]:checked')].map(x=>+x.value);
    if(!HM.test(from)||!HM.test(to)) return fail('Indiquez l\'heure de début et de fin.');
    if(from>=to) return fail('L\'heure de fin doit être après l\'heure de début.');
    if(c!==''&&!(+c>=1&&Number.isInteger(+c))) return fail('Le maximum doit être un nombre entier (1 ou plus), ou vide.');
    const cur=cleanSlots(S.settings.slots); if(cur.some(x=>slotKey(x)===from+'-'+to)) return fail('Ce créneau existe déjà : retirez-le pour le modifier.');
    S.settings.slots=cleanSlots([...cur,{from,to,days,cap:c===''?null:+c}]); applySettings(); render(true); if(await saveSettings()) toast(`Créneau ${slotTxt(from+'-'+to)} ajouté`); save(); return }
  if(form==='addDD'){ const name=F('name'), pct=Math.round(+F('pct'));
    if(!name) return fail('Indiquez le nom de la réduction.'); if(!(pct>=1&&pct<=100)) return fail('Le pourcentage doit être entre 1 et 100.');
    const cur=cleanDD(S.settings.deliveryDiscounts); if(cur.some(x=>x.name.toLowerCase()===name.toLowerCase())) return fail('Cette réduction existe déjà.');
    S.settings.deliveryDiscounts=[...cur,{id:'dd'+Date.now().toString(36),name,pct}]; render(true); if(await saveSettings()) toast(`Réduction « ${name} » (−${pct} %) ajoutée`); save(); return }
  if(form==='addZone'){ const name=F('name'), cps=F('cps').split(/[,\s]+/).filter(Boolean);
    if(!name||!cps.length||cps.some(c=>!/^\d{5}$/.test(c))) return fail('Indiquez une commune et des codes postaux à 5 chiffres.');
    S.settings.zones.push({name,cps}); applySettings(); render(true); if(await saveSettings()) toast(`${name} ajoutée aux zones`); save(); return }
  if(form==='appOrder'){
    const a=me(); let address, cp;
    const sel=f.elements.addr?.value;
    if(sel && sel!=='new'){ const ad=a.addresses.find(x=>x.id===sel); address=ad.address; cp=ad.cp }
    else { address=F('address'); cp=F('cp') }
    const city=addrFromCp(cp);
    if(!address) return fail('Indiquez votre adresse.');
    if(!city) return fail('Ce code postal n\'est pas dans notre zone de livraison.');
    const date=f.querySelector('[name=date]:checked'); if(!date) return fail('Choisissez un jour.');
    const notes=F('notes'), repl=F('repl');
    const r=await submitOrder({accId:a.id,cart:S.cart,date:date.value,slot:f.querySelector('[name=slot]:checked')?.value||'',address,city,cp,phone:a.phone,pay:f.querySelector('[name=pay]:checked').value,fwUse:S.fwUse||0,promoCode:S.promoApplied,fee:null,source:'app',notes,repl});
    if(!r.ok) return fail(r.err);
    if(r.offline) toast('Commande enregistrée sur ce téléphone : elle sera envoyée dès que la connexion revient.');
    if(sel==='new'||!a.addresses.length) a.addresses.push({id:'ad'+Date.now().toString(36),address,cp,city,notes}); else { const ad=a.addresses.find(x=>x.id===sel); if(ad) ad.notes=notes }
    S.cart={p:{},b:{}}; S.fwUse=0; S.promoApplied=''; S.promoInput=''; AP().tab='orders'; appPush(r.edited?`Commande ${r.order.id} modifiée. Livraison ${whenTxt(r.order)}.`:`Commande ${r.order.id} confirmée. Livraison ${fmtDate(fromIso(r.order.date))}.`); save(); render(false); return;
  }
  if(form==='checkout'){
    const g=id=>($('#'+id)?.value||'').trim(), errEl=$('#co-err');
    const cp=g('co-cp'), addr=g('co-address');
    if(!zonesFor(cp).length) return errEl.textContent='Ce code postal n\'est pas dans notre zone de livraison.';
    if(!addr) return errEl.textContent='Indiquez votre adresse.';
    const date=document.querySelector('[name=date]:checked'); if(!date) return errEl.textContent='Choisissez un jour de livraison.';
    const zs=zonesFor(cp), a=me(), city=zs.includes(g('co-city'))?g('co-city'):zs[0], notes=($('#co-notes')?.value||'').trim(), repl=document.querySelector('[name=repl]:checked')?.value;
    const r=await submitOrder({accId:a.id,cart:S.cart,date:date.value,slot:document.querySelector('#checkout [name=slot]:checked')?.value||'',address:addr,city,cp,phone:a.phone,pay:document.querySelector('[name=pay]:checked').value,fwUse:S.fwUse||0,promoCode:S.promoApplied,fee:freeBy(totals().sub)?0:null,source:'site',notes,repl});
    if(!r.ok) return errEl.textContent=r.err;
    if(r.offline) toast('Commande enregistrée : elle sera envoyée dès que la connexion revient.');
    const ex=a.addresses.find(x=>x.address===addr&&x.cp===cp); if(ex) ex.notes=notes; else a.addresses.push({id:'ad'+Date.now().toString(36),address:addr,cp,city,notes});
    S.lastOrder=r.order.id; S.lastEdited=!!r.edited; S.cart={p:{},b:{}}; S.fwUse=0; S.refInput=''; S.notes=null; S.addr=null; S.promoApplied=''; S.promoInput=''; save(); location.hash='#confirmation';
  }
});


/* ================= EN LIGNE (Supabase) =================
   Actif seulement si la page définit window.FRUWA_CLOUD (version installable).
   Comptes clients et commandes sont alors partagés entre tous les téléphones :
   l'équipe (table staff) voit toutes les commandes et change leur statut. */
var CL={sb:null,on:false,user:null,role:null,sent:{},sentProf:'',busy:false,ok:null,shopAt:null,shopBusy:false};
/* Produits, catalogues, codes promo et réglages : une seule fiche en ligne (table shop), lue par tous,
   modifiée seulement par l'administrateur. Les prix d'achat sont à part (table shop_private, admin seulement). */
function shopPayload(){ const {open,minOrder,freeFrom,cutoff,capacity,dayCaps,closed,slots,zones,baseFee,perKm,maxFee,origin,feeMode,flatFee}=S.settings, caFrom=/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(S.settings.caFrom||'')?S.settings.caFrom:null, announce=String(S.settings.announce||'').replace(/\s+/g,' ').trim().slice(0,160), openAt=/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(S.settings.openAt||'')?S.settings.openAt:null;
  return {products:S.products.map(p=>({...cleanProduct(p),id:p.id})),cats:S.cats.map(c=>({id:c.id,name:c.name,order:c.order??0,active:c.active!==false})),
    promos:S.promos.map(x=>({...x})),settings:{deliveryDiscounts:cleanDD(S.settings.deliveryDiscounts),open,minOrder,freeFrom,cutoff,capacity,dayCaps:cleanDayCaps(dayCaps),closed:cleanClosed(closed),slots:cleanSlots(slots),zones,baseFee,perKm,maxFee,origin,feeMode,flatFee,caFrom,announce,openAt,baskets:cleanBaskets(S.settings.baskets)}} }
function applyShop(d){
  if(Array.isArray(d.products)&&d.products.length) S.products=d.products.map(x=>({...x})).sort((a,b)=>(a.order??999)-(b.order??999));
  if(Array.isArray(d.cats)&&d.cats.length) S.cats=d.cats.map(x=>({...x}));
  if(Array.isArray(d.promos)) S.promos=d.promos.map(x=>({...x}));   // seulement avant le fichier 08 : ensuite la fiche publique n'a plus de codes
  if(d.settings){ S.settings={...DEFAULT_SETTINGS,...d.settings}; applySettings() } }
async function cloudApplyReferral(accId,code){
  const a=acct(accId), c=(code||'').trim().toUpperCase();
  if(!c) return {ok:false,err:'Entrez un code de parrainage.'};
  if(a.referredBy) return {ok:false,err:'Un code de parrainage est déjà associé à votre compte.'};
  if(activeOrders(accId).length) return {ok:false,err:'Le code de parrainage s\'utilise uniquement à la première commande.'};
  if(c===a.code) return {ok:false,err:'Vous ne pouvez pas utiliser votre propre code.'};
  let pid=null; try{ const r=await CL.sb.rpc('referrer_of',{c}); if(r.error) throw r.error; pid=r.data }catch(e){ return {ok:false,err:cloudErr(e)} }
  if(!pid) return {ok:false,err:'Ce code de parrainage n\'existe pas. (Pour un code promo, utilisez le champ « Code promo ».)'};
  if(pid===accId) return {ok:false,err:'Vous ne pouvez pas utiliser votre propre code.'};
  const pd={...(CL.profData||{}),ref:c,referredBy:pid};
  const {error}=await CL.sb.from('profiles').update({data:pd}).eq('id',accId); if(error) return {ok:false,err:cloudErr(error)};
  CL.profData=pd; a.referredBy=pid; save(); return {ok:true};
}
/* Notifications (fonction Supabase « notify ») */
const pushOK=()=>'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function pushCall(body){ if(!CL.on||!CL.user) return Promise.resolve(null); return CL.sb.functions.invoke('dynamic-task',{body}).then(r=>r.data).catch(()=>null) }
const pushActive=()=>isNative()?!!(CL.user&&S.pushNat===CL.user.id):!!(CL.user && pushOK() && Notification.permission==='granted' && S.pushOn===CL.user.id);
const isNative=()=>!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
/* Appli iPhone : notifications envoyées par Apple (le jeton du téléphone est gardé dans push_native) */
const natPN=()=>{ const C=window.Capacitor; if(!isNative()||C.getPlatform?.()!=='ios') return null; return C.Plugins?.PushNotifications||C.registerPlugin?.('PushNotifications')||null };
let natWait=null;
function natListen(P){ if(natListen.on) return; natListen.on=true;
  P.addListener('registration',t=>{ natWait?.res(t.value) });
  P.addListener('registrationError',e=>{ natWait?.rej(new Error(e?.error||'refus')) });
  P.addListener('pushNotificationActionPerformed',()=>{ if(CL.user){ AP().tab=CL.role?'pro':'orders'; if(location.hash!=='#app') location.hash='#app'; render(true) } }) }
async function natPushEnable(silent){
  const P=natPN(); if(!P) return {ok:false,err:'Notifications indisponibles sur cet appareil.'};
  try{ natListen(P);
    let st=await P.checkPermissions(); if(st.receive!=='granted'&&!silent) st=await P.requestPermissions();
    if(st.receive!=='granted'){ if(S.pushNat===CL.user.id){ S.pushNat=null; save() } return {ok:false,err:'Notifications refusées. Pour les autoriser : Réglages › Notifications › FRUWA.'} }
    const tok=await new Promise((res,rej)=>{ natWait={res,rej}; setTimeout(()=>rej(new Error('Apple ne répond pas')),20000); P.register() }); natWait=null;
    const {error}=await CL.sb.rpc('claim_push_token',{t:String(tok).toLowerCase()}); if(error) throw error;
    S.pushNat=CL.user.id; S.pushTok=String(tok).toLowerCase(); save(); return {ok:true};
  }catch(e){ natWait=null; return {ok:false,err:'Activation impossible : '+(e?.code?cloudErr(e):String(e?.message||e))} } }
function pushCard(){ if(typeof CL==='undefined'||!CL.on||(isNative()&&!natPN())) return '';
  if(pushActive()) return `<div class="ap-card" style="display:flex;justify-content:space-between;align-items:center"><span><b>Notifications</b><br><span class="small muted">Activées sur ce téléphone</span></span><span style="font-weight:700;color:var(--green)">✓</span></div>`;
  return `<div class="ap-card" style="display:grid;gap:8px"><b>Notifications</b><span class="small muted">${CL.role?'Recevez une alerte à chaque nouvelle commande.':'Soyez prévenu quand votre commande est préparée, en route et livrée, et recevez les nouvelles de FRUWA.'}</span><button class="ap-btn green" data-act="push-on">Activer les notifications</button></div>` }
async function pushEnable(){
  if(!CL.on||!CL.user) return {ok:false,err:'Connectez-vous d\'abord.'};
  if(isNative()) return natPushEnable(false);
  if(!pushOK()) return {ok:false,err:isIOS()?'Sur iPhone, ouvrez l\'appli depuis son icône sur l\'écran d\'accueil (Partager › Sur l\'écran d\'accueil), puis réessayez.':'Ce navigateur ne gère pas les notifications.'};
  let perm; try{ perm=await Notification.requestPermission() }catch(e){ perm='denied' }
  if(perm!=='granted') return {ok:false,err:isIOS()?'Notifications refusées. Pour les autoriser : Réglages › Notifications › FRUWA.':'Notifications refusées. Autorisez-les dans les réglages du navigateur.'};
  try{
    const k=await pushCall({action:'key'}); if(!k?.key) return {ok:false,err:'Service de notifications indisponible pour l\'instant. Réessayez plus tard.'};
    const u8=b=>{ const s=atob((b+'='.repeat((4-b.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/')); return Uint8Array.from(s,c=>c.charCodeAt(0)) };
    const reg=await navigator.serviceWorker.ready;
    let sub=await reg.pushManager.getSubscription();
    if(!sub) sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(k.key)});
    const j=sub.toJSON();
    const {error}=await CL.sb.from('push_subs').upsert({endpoint:j.endpoint,user_id:CL.user.id,sub:j}); if(error) throw error;
    S.pushOn=CL.user.id; save(); return {ok:true};
  }catch(e){ return {ok:false,err:'Activation impossible : '+String(e?.message||e)} }
}
function pushAdminForm(){ if(typeof CL==='undefined'||!CL.on||CL.role!=='admin') return '';
  return `<form class="panel" data-form="pushSend" novalidate style="display:grid;gap:10px;margin-top:12px"><h3>Envoyer une notification aux clients</h3>
    <label class="f" for="pu-title">Titre<input type="text" id="pu-title" name="title" maxlength="60" value="FRUWA"></label>
    <label class="f" for="pu-body">Message<textarea id="pu-body" name="body" maxlength="200" rows="3" placeholder="Ex. Les fraises sont arrivées !"></textarea></label>
    <p class="small muted">Tous les téléphones qui ont activé les notifications la reçoivent.</p><p class="msg ko" data-err aria-live="polite" style="min-height:0"></p>
    <button class="btn green" type="submit" style="justify-self:start">Envoyer</button></form>
    ${pushActive()?'':'<p class="small muted">Pour être prévenu des nouvelles commandes : dans l\'appli, onglet Compte, touchez « Activer les notifications ».</p>'}` }
async function pushBroadcast(title,body){
  if(!body) return {ok:false,err:'Écrivez un message.'};
  const {data,error}=await CL.sb.functions.invoke('dynamic-task',{body:{action:'broadcast',title:title||'FRUWA',body}});
  if(error||!data) return {ok:false,err:'Envoi impossible pour l\'instant. Réessayez.'};
  if(data.error) return {ok:false,err:data.error};
  return {ok:true,msg:data.sent?`Notification envoyée à ${data.sent} téléphone${data.sent>1?'s':''}`:'Aucun téléphone n\'a encore activé les notifications.'} }
async function cloudAdjust(accId,delta,reason){
  delta=Math.trunc(+delta); reason=(reason||'').trim();
  if(!delta) return {ok:false,err:'Indiquez un nombre de Fruwies différent de 0.'};
  if(!reason) return {ok:false,err:'Le motif est obligatoire.'};
  if(CL.role!=='admin') return {ok:false,err:'Réservé à l\'administrateur.'};
  if(!isUuid(accId)) return {ok:false,err:'Ce client n\'a pas de compte en ligne.'};
  await cloudPull();
  if(delta<0 && balance(accId)+delta<0) return {ok:false,err:'Retrait impossible : le solde deviendrait négatif.'};
  const {data,error}=await CL.sb.from('fw_adjust').insert({user_id:accId,delta,reason}).select('id').single();
  if(error) return {ok:false,err:cloudErr(error)};
  addTx({acc:accId,type:T.ADMIN,delta,reason,by:ADMIN_NAME,key:'adj:'+data.id}); return {ok:true};
}
async function cloudShopPush(path){
  if(CL.role!=='admin'){ toast('Modification refusée : réservée à l\'administrateur.'); cloudShopPull(true); return false }
  try{
    if(String(path).startsWith('private/')){ const {error}=await CL.sb.from('shop_private').upsert({id:1,data:{...S.costs}}); if(error) throw error; save(); return true }
    const {data,error}=await CL.sb.from('shop').upsert({id:1,data:shopPayload()}).select('updated_at').single(); if(error) throw error;
    CL.shopAt=data.updated_at; save(); return true;
  }catch(e){ toast('Enregistrement en ligne impossible. Vérifiez la connexion et réessayez.'); return false }
}
async function cloudShopPull(force){
  if(!CL.on||CL.shopBusy) return; CL.shopBusy=true;
  try{
    const {data,error}=await CL.sb.from('shop').select('data,updated_at').eq('id',1).maybeSingle(); if(error) throw error;
    let ch=false;
    if(data && (force || data.updated_at!==CL.shopAt)){ CL.shopAt=data.updated_at; applyShop(data.data||{}); ch=true }
    if(CL.role==='admin'){ const pr=(await CL.sb.from('shop_private').select('data').eq('id',1).maybeSingle()).data; if(pr&&JSON.stringify(pr.data)!==JSON.stringify(S.costs)){ S.costs={...pr.data}; ch=true }
      const {data:pm,error:pe}=await CL.sb.from('promos').select('data'); if(!pe&&pm){ const list=pm.map(x=>({...x.data})); if(JSON.stringify(list)!==JSON.stringify(S.promos)){ S.promos=list; ch=true } } }
    if(ch){ save(); softRender() }
  }catch(e){}
  finally{ CL.shopBusy=false }
}
/* « Supprimer mon compte » : le serveur supprime le compte de connexion et le profil, et garde les commandes sans coordonnées */
async function cloudDeleteAccount(){
  try{ const {error}=await CL.sb.rpc('delete_my_account'); if(!error) return {ok:true};
    if(error.code==='PGRST202'||error.code==='42883') return {ok:false,err:'La suppression de compte n\'est pas encore activée. Écrivez-nous et nous supprimerons votre compte.'};
    return {ok:false,err:isNetErr(error)?'Pas de connexion internet : réessayez.':cloudErr(error)} }
  catch(e){ return {ok:false,err:'Pas de connexion internet : réessayez.'} } }
async function cloudPromoCheck(code){
  try{ const {data,error}=await CL.sb.rpc('promo_check',{c:code,sub:totals().sub});
    if(error&&(error.code==='PGRST202'||error.code==='42883')) return {ok:true};   // base pas encore mise à jour : vérification dans l'appli
    if(error) throw error;
    if(!data.ok) return {ok:false,err:data.err};
    S.promos=S.promos.filter(p=>p.code!==data.promo.code).concat(data.promo); return {ok:true} }
  catch(e){ return {ok:false,err:cloudErr(e)} } }
const isUuid=x=>/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(x||''));
function cloudErr(e){ const m=String(e?.message||e||'');
  if(e?.code==='P0001') return m;                                   // message écrit pour le client par le serveur FRUWA
  if(e?.code==='42501'||/row-level security|permission denied/i.test(m)) return 'Action non autorisée.';
  if(/invalid login/i.test(m)) return 'E-mail ou mot de passe incorrect.';
  if(/not confirmed/i.test(m)) return 'Confirmez d\'abord votre e-mail (lien reçu par e-mail), puis reconnectez-vous.';
  if(/already registered|already exists/i.test(m)) return 'Un compte existe déjà avec cet e-mail. Connectez-vous.';
  if(/rate limit|too many/i.test(m)) return 'Trop d\'essais. Patientez quelques minutes.';
  if(/password/i.test(m)) return 'Mot de passe refusé : 8 caractères minimum.';
  if(/fetch|network/i.test(m)) return 'Pas de connexion. Vérifiez votre réseau et réessayez.';
  return 'Une erreur est survenue. Réessayez dans un instant.' }   // pas de détail technique affiché
async function cloudInit(){
  const C=window.FRUWA_CLOUD; if(!C||!window.supabase) return;
  CL.sb=supabase.createClient(C.url,C.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,flowType:'implicit'}}); CL.on=true;
  // compteur de visiteurs anonyme : 1 par jour et par appareil, rien d'autre n'est envoyé
  try{ const k='fruwa-visite', d=new Date().toLocaleDateString('fr-CA',{timeZone:'Europe/Paris'});
    if(localStorage.getItem(k)!==d){ localStorage.setItem(k,d); CL.sb.rpc('count_visit',{p_app:isNative()}).then(()=>{},()=>{}) } }catch(e){}
  // retour du lien « mot de passe oublié » reçu par e-mail
  const hp=new URLSearchParams((location.hash||'').replace(/^#/,''));
  if(hp.get('type')==='recovery'&&hp.get('access_token')){
    try{ const {data,error}=await CL.sb.auth.setSession({access_token:hp.get('access_token'),refresh_token:hp.get('refresh_token')||''}); if(error) throw error;
      S.recovery=data.user?.email||'votre compte'; S.session=null; S.authMode='login' }catch(e){ S.recovery=null; setTimeout(()=>toast('Lien expiré ou déjà utilisé. Demandez un nouveau lien.'),500); S.authMode='forgot' }
    history.replaceState(null,'',location.pathname+'#app'); AP().tab='account'; save(); render(false);
  } else if(hp.get('error_code')||hp.get('error')){
    history.replaceState(null,'',location.pathname+'#app'); S.authMode='forgot'; AP().tab='account'; save(); render(false); setTimeout(()=>toast('Lien expiré ou déjà utilisé. Demandez un nouveau lien.'),500) }
  S.seq=Math.max(S.seq||1001,900001);
  if(S.session && !isUuid(S.session)) S.session=null;          // anciens comptes de démonstration
  if(S.staffSession && !isUuid(S.staffSession)) S.staffSession=null;
  S.orders=S.orders.filter(o=>o.rid||o.cloudPending);
  await cloudShopPull();
  try{ const {data}=await CL.sb.auth.getSession(); if(data.session && !S.recovery){ await cloudAttach(data.session.user); if(isNative()&&S.pushNat===data.session.user.id) natPushEnable(true) } else if(S.recovery){} else { S.session=null; S.staffSession=null } }catch(e){}
  setInterval(()=>{ if(document.visibilityState==='visible'){ cloudShopPull(); cloudPull() } },20000);
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'){ cloudShopPull(); cloudPull() } });
  save(); render(true);
}
async function cloudAttach(user){
  const md=user.user_metadata||{}; let prof=null;
  try{ prof=(await CL.sb.from('profiles').select('*').eq('id',user.id).maybeSingle()).data }catch(e){}
  if(!prof){ prof={id:user.id,name:md.name||'',phone:md.phone||'',data:(isUuid(md.referredBy)&&md.referredBy!==user.id)?{ref:String(md.ref||'').slice(0,20),referredBy:md.referredBy}:{}}; try{ const r=await CL.sb.from('profiles').upsert(prof).select('*').single(); if(r.data) prof=r.data }catch(e){} }
  let a=acct(user.id);
  if(!a){ a={id:user.id,name:prof.name||user.email,email:user.email,phone:prof.phone||'',pw:null,code:genCode(),referredBy:null,welcomeUsed:false,addresses:[],created:iso(new Date())}; S.accounts.push(a) }
  a.name=prof.name||a.name; a.phone=prof.phone||a.phone; a.email=user.email;
  if(Array.isArray(prof.data?.addresses)) a.addresses=prof.data.addresses;
  CL.profData={...(prof.data||{})};
  a.referredBy=(isUuid(CL.profData.referredBy)&&CL.profData.referredBy!==user.id)?CL.profData.referredBy:null;
  if(CL.profData.code) a.code=CL.profData.code; else { try{ const r=await CL.sb.from('profiles').update({data:CL.profData}).eq('id',user.id).select('data').single(); if(r.data){ CL.profData={...r.data.data}; a.code=CL.profData.code||a.code } }catch(e){} }
  CL.sentProf=JSON.stringify({name:a.name,phone:a.phone,addresses:a.addresses});
  CL.user=user; S.session=user.id;
  try{ CL.role=(await CL.sb.from('staff').select('role').eq('user_id',user.id).maybeSingle()).data?.role||null }catch(e){ CL.role=null }
  if(CL.role){ let m=S.staff.find(x=>x.id===user.id); if(!m){ m={id:user.id,name:a.name,email:user.email,role:CL.role,pw:null}; S.staff.push(m) } m.role=CL.role; m.name=a.name }
  else if(S.staffSession===user.id) S.staffSession=null;
  if(CL.role==='admin') await cloudShopPull();
  await cloudPull();
}
/* Une commande part au serveur avec seulement les produits, quantités et choix du client.
   Le serveur (fonction place_order) recalcule prix, réductions, Fruwies et livraison : ses chiffres font foi. */
const orderRequest=o=>({items:(o.items||[]).map(it=>({id:it.id,unit:it.unit,q:it.q})),baskets:(o.baskets||[]).map(b=>({id:b.id,q:b.q})),
  date:o.date,slot:o.slot||'',address:o.address,city:o.city,cp:o.cp,phone:o.phone,pay:o.pay,notes:o.notes,repl:o.repl,promo:o.promo||'',fwUse:o.fwUse||0,source:o.source});
const isNetErr=e=>/fetch|network|load failed|timeout/i.test(String(e?.message||e||''))&&!e?.code;
function undoLocalOrder(o){
  S.orders=S.orders.filter(x=>x!==o); S.ledger=S.ledger.filter(t=>t.order!==o.id); S.notifs=S.notifs.filter(n=>!String(n.text||'').includes(o.id));
  const a=acct(o.acc); if(a) a.welcomeUsed=activeOrders(a.id).some(x=>x.welcome) }
async function cloudInsert(o){
  try{
    let {data,error}=await CL.sb.rpc('place_order',{p:orderRequest(o)});
    if(error&&(error.code==='PGRST202'||error.code==='42883')){   // base pas encore mise à jour (fichier 08-securite.sql) : ancien envoi direct
      const r=await CL.sb.from('orders').insert({data:o}).select('id').single(); if(r.error) throw r.error; data={id:r.data.id,data:{}}; error=null }
    if(error) throw error;
    const before=JSON.stringify([o.sub,o.welcome,o.promoDisc,o.fwDisc,o.fee]);
    Object.assign(o,data.data);
    if(JSON.stringify([o.sub,o.welcome,o.promoDisc,o.fwDisc,o.fee])!==before) toast('Montant mis à jour avec les prix actuels de la boutique.');
    const old=o.id; o.rid=Number(data.id); o.id='F-'+(1000+Number(data.id)); delete o.cloudPending;
    S.notifs.forEach(n=>{ if(n.text) n.text=n.text.split(old).join(o.id) });
    S.ledger.forEach(t=>{ if(t.order===old){ t.order=o.id; t.reason=String(t.reason||'').split(old).join(o.id); if(t.key) t.key=t.key.split(old).join(o.id) } });
    CL.sent[o.rid]=JSON.stringify(o); pushCall({action:'order',order_id:o.rid}); return true;
  }catch(e){
    if(isNetErr(e)){ o.cloudPending=true; return false }
    undoLocalOrder(o); save(); return {rejected:e?.code==='P0001'?e.message:cloudErr(e)} }
}
const GONE='compte-supprime';   // commandes gardées pour la comptabilité d'un client qui a supprimé son compte
async function cloudPull(){
  if(!CL.on||!CL.user||CL.busy) return; CL.busy=true;
  try{
    for(const o of S.orders.filter(x=>x.cloudPending&&x.acc===CL.user.id)){ const r=await cloudInsert(o); if(r&&r.rejected){ notify(o.acc,`Votre commande du ${whenTxt(o)} n'a pas pu être envoyée : ${r.rejected}`); toast(r.rejected) } }
    const {data,error}=await CL.sb.from('orders').select('*').order('id'); if(error) throw error;
    const remote=data.map(row=>{ const o={...row.data}; o.rid=Number(row.id); o.id='F-'+(1000+Number(row.id)); o.acc=row.user_id||GONE; o.status=row.status; delete o.cloudPending; return o });
    if(remote.some(o=>o.acc===GONE)&&!acct(GONE)) S.accounts.push({id:GONE,name:'Compte supprimé',email:'',phone:'',pw:null,code:null,referredBy:null,welcomeUsed:true,addresses:[],deleted:true,created:''});
    const local=Object.fromEntries(S.orders.filter(o=>o.rid).map(o=>[o.rid,o]));
    // une modification de l'équipe pas encore envoyée garde la main
    const merged=remote.map(o=>{ const l=local[o.rid]; return (l && CL.role && CL.sent[o.rid]!==JSON.stringify(l) && CL.sent[o.rid]!==undefined)?l:o });
    merged.forEach(o=>{ if(!(local[o.rid] && merged.includes(local[o.rid]))) CL.sent[o.rid]=JSON.stringify(o) });
    S.orders=merged.concat(S.orders.filter(o=>o.cloudPending));
    if(CL.role){ try{ const pr=(await CL.sb.from('profiles').select('id,name,phone,data')).data||[];
      pr.forEach(x=>{ let a=acct(x.id); if(!a){ a={id:x.id,name:x.name||'Client',email:'',phone:x.phone||'',pw:null,code:null,referredBy:null,welcomeUsed:false,addresses:[],created:''}; S.accounts.push(a) } else if(x.id!==CL.user.id){ a.name=x.name||a.name; a.phone=x.phone||a.phone } if(x.id!==CL.user.id) a.referredBy=isUuid(x.data?.referredBy)&&x.data.referredBy!==x.id?x.data.referredBy:null }) }catch(e){} }
    S.orders.forEach(o=>{ const a=acct(o.acc); if(a&&!a.email&&o.email) a.email=o.email });
    // Fruwies du client recalculés depuis ses commandes en ligne (même sur un nouveau téléphone)
    // client : ses commandes ; équipe : toutes (pour voir le vrai solde de chaque client)
    const mine=S.orders.filter(o=>o.rid&&(CL.role||o.acc===CL.user.id)).sort((x,y)=>x.rid-y.rid), meA=acct(CL.user.id);
    mine.forEach(o=>{
      if(o.fwUse) addTx({acc:o.acc,type:T.USE,delta:-o.fwUse,order:o.id,reason:`Réduction de ${eur(o.fwDisc)} sur la commande ${o.id}`,key:'use:'+o.id});
      if(o.status==='Annulée'&&o.fwUse) addTx({acc:o.acc,type:T.CANCEL,delta:o.fwUse,order:o.id,reason:`Fruwies rendus : commande ${o.id} annulée avant livraison`,key:'cancel:'+o.id});
      settle(o);
      if(o.refunded>0 && S.ledger.some(t=>t.key==='earn:'+o.id)){
        const target=fwFromCents(paidProducts(o)-o.refunded), current=S.ledger.filter(t=>t.acc===o.acc&&t.order===o.id&&(t.type===T.EARN||t.type===T.REFUND)).reduce((s,t)=>s+t.delta,0);
        if(target!==current) addTx({acc:o.acc,type:T.REFUND,delta:target-current,order:o.id,reason:`Remboursement de ${eur(o.refunded)} sur la commande ${o.id}`,key:`refund:${o.id}:${o.refunded}`}) } });
    [...new Set(mine.map(o=>o.acc))].concat(meA?[meA.id]:[]).forEach(id=>{ const x=acct(id); if(x) x.welcomeUsed=mine.some(o=>o.acc===id&&o.welcome&&o.status!=='Annulée') });
    // ajouts et retraits de Fruwies faits par FRUWA
    try{ const {data:aj}=await CL.sb.from('fw_adjust').select('*').order('id'); (aj||[]).forEach(x=>{
      const t=addTx({acc:x.user_id,type:T.ADMIN,delta:x.delta,reason:x.reason,by:ADMIN_NAME,key:'adj:'+x.id});
      if(t&&x.user_id===CL.user.id&&!CL.role) notify(x.user_id, x.delta>0?`FRUWA vous a ajouté ${nfw(x.delta)} (${x.reason}).`:`Correction de votre solde : ${nfw(x.delta)} (${x.reason}).`) }) }catch(e){}
    try{ const {data:rw}=await CL.sb.rpc('my_referral_rewards'); (rw||[]).forEach(x=>{
      const t=addTx({acc:CL.user.id,type:T.REF,delta:FW.REF_REWARD,order:null,reason:`Première commande de ${x.name||'votre filleul'} livrée et payée`,key:'ref:'+x.filleul});
      if(t) notify(CL.user.id,`Merci ! Votre filleul ${x.name||''} a reçu sa première commande : vous gagnez ${nfw(FW.REF_REWARD)}.`) }) }catch(e){}
    try{ const {data:dc,error:de}=await CL.sb.from('delivery_codes').select('order_id,code'); if(!de){ S.dcodes={}; (dc||[]).forEach(x=>{ const o=S.orders.find(y=>y.rid===x.order_id); if(o) S.dcodes[o.id]=x.code }) } }catch(e){}
    try{ const {data:rv}=await CL.sb.from('reviews').select('*'); (rv||[]).forEach(x=>{ const o=S.orders.find(y=>y.rid===x.order_id); if(o) o.review={stars:x.stars,text:x.text||'',at:x.updated_at||x.created_at} }) }catch(e){}
    CL.ok=true; save(); softRender();
  }catch(e){ CL.ok=false }
  finally{ CL.busy=false }
}
function cloudPushDirty(){
  if(!CL.on||!CL.user) return;
  const a=acct(CL.user.id);
  if(a){ const j=JSON.stringify({name:a.name,phone:a.phone,addresses:a.addresses}); if(j!==CL.sentProf){ CL.sentProf=j;
    CL.profData={...(CL.profData||{}),addresses:a.addresses,code:a.code}; CL.sb.from('profiles').upsert({id:a.id,name:a.name,phone:a.phone,data:CL.profData}).then(({error})=>{ if(error) CL.sentProf='' }) } }
  if(!CL.role) return;
  S.orders.forEach(o=>{ if(!o.rid) return; const j=JSON.stringify(o); if(CL.sent[o.rid]===j) return; let prev=null; try{ prev=JSON.parse(CL.sent[o.rid]||'null')?.status }catch(e){} CL.sent[o.rid]=j;
    CL.sb.from('orders').update({status:o.status,data:o}).eq('id',o.rid).then(({error})=>{ if(error){ delete CL.sent[o.rid]; toast('Modification non enregistrée en ligne. Réessayez.') } else if(prev&&prev!==o.status) pushCall({action:'status',order_id:o.rid}) }) });
}

/* À chaque ouverture, l'appli repart de l'accueil (le panier est gardé) ; idem après 15 min en arrière-plan */
(function(){ try{ const A=AP(); A.tab='home'; A.sheet=null; A.push=null }catch(e){} })();
if(isNative()&&location.hash&&location.hash!=='#app') history.replaceState(null,'',location.pathname+'#app');
let hiddenAt=0;
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ hiddenAt=Date.now(); return }
  if(hiddenAt&&Date.now()-hiddenAt>15*60*1000&&route.cur==='app'){ const A=AP(); A.tab='home'; A.sheet=null; A.push=null; render(false) } hiddenAt=0 });
/* Raccourcis de l'icône (?tab=...) et pastille sur l'icône */
(function(){ try{ const q=new URLSearchParams(location.search).get('tab'); if(q&&['home','shop','cart','fruwies','orders','account'].includes(q)){ AP().tab=q; AP().sheet=null; history.replaceState(null,'',location.pathname+'#app') } }catch(e){} })();
function badgeClear(){ try{ navigator.clearAppBadge&&navigator.clearAppBadge().catch(()=>{}) }catch(e){} try{ window.caches&&caches.open('fruwa-badge').then(c=>c.delete('./badge-n')).catch(()=>{}) }catch(e){} }
badgeClear(); document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') badgeClear() });
render(false);
initShared();
cloudInit();
setInterval(()=>chrome(route.cur),60000);
