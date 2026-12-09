// FRUWA · réglages chargés avant tout le reste
// 1. Toujours en HTTPS (sauf en test sur l'ordinateur)
if(location.protocol==='http:'&&!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) location.replace('https:'+location.href.slice(5));
// 2. Interdit d'afficher FRUWA à l'intérieur d'un autre site (protection contre le « clickjacking »)
if(window.top!==window.self&&!window.claude){ try{ window.top.location.href=window.location.href }catch(e){} document.documentElement.style.display='none' }
// 3. Adresse de la base Supabase et sa clé PUBLIQUE (« publishable ») : elle est faite pour être visible.
//    Ne jamais mettre ici la clé secrète (service_role ou sb_secret_…).
window.FRUWA_CLOUD={url:'https://mecbtfctxyqmcxxaggug.supabase.co',key:'sb_publishable_rtFjZVPoRTSjIsJ8WEy5og_vKkQaZA8'};
