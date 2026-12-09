// Copie l'appli web (dossier ../appli-web ou la racine du dépôt) dans www/ pour l'appli iPhone.
import {cpSync, existsSync, mkdirSync, rmSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const ici = dirname(dirname(fileURLToPath(import.meta.url)));
const source = [join(ici, '..', 'appli-web'), join(ici, '..')].find(d => existsSync(join(d, 'index.html')));
if (!source) { console.error('index.html introuvable'); process.exit(1); }
const www = join(ici, 'www');
rmSync(www, {recursive: true, force: true}); mkdirSync(www, {recursive: true});
for (const f of ['index.html', 'config.js', 'splash.js', 'app.js', 'supabase.js', 'manifest.webmanifest', 'icones']) {
  if (existsSync(join(source, f))) cpSync(join(source, f), join(www, f), {recursive: true});
}
console.log('Appli web copiée depuis', source);
