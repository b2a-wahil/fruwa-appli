# Tests de sécurité FRUWA

Ces tests tournent sur un ordinateur de test avec PostgreSQL (jamais sur la vraie base Supabase).

- `test-base.sh` : recrée une base locale, applique `supabase/01` à `09`, puis lance `securite-tests.sql` et `suppression-tests.sql`
  (un client qui triche sur les prix, un livreur qui change un montant, un visiteur sans compte, la suppression de compte, etc.).
- `e2e/` : ouvre la vraie appli dans un navigateur, branchée sur un faux Supabase (`mini-supabase.js`)
  qui applique les mêmes règles que Supabase. Lancer `test-base.sh` une fois, puis `cd e2e && npm install && npm test`.

`supabase-stub.sql` imite le strict minimum de Supabase (rôles, `auth.uid()`). Ne jamais l'exécuter sur Supabase.

- `notify/` : fait tourner la fonction d'envoi des notifications (`supabase/functions/notify`) dans Node,
  avec une fausse base et un faux serveur Apple qui vérifie la signature. `cd notify && npm install && npm test`.
- `e2e/suppression.js` (supprimer son compte) et `e2e/notifs-iphone.js` (notifications dans l'appli iPhone,
  avec un faux iPhone) : lancés par `npm test` dans `e2e/`.
