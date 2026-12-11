# FRUWA · à faire plus tard

Liste gardée dans le dépôt pour ne rien oublier d'une session à l'autre.

## Idées validées, à faire plus tard
- [ ] **Zone FAQ** dans l'appli et sur le site : uniquement les vraies règles de FRUWA
      (zone de livraison, commande avant 21 h livrée le lendemain, paiement à la livraison,
      Fruwies, parrainage ; commande modifiable jusqu'à minuit la veille, pas d'annulation). À rédiger avec W : ne rien inventer.
- [ ] **Bouton « Nous contacter »** (WhatsApp ou appel) : il faut le numéro pro de W.
- [ ] **Service client** (demandé par W) : une rubrique « Aide » sur le site et dans l'appli qui regroupe
      la FAQ, le bouton « Nous contacter » et un formulaire « Un problème avec ma commande ? »
      (produit manquant, abîmé, erreur, retard…) relié au numéro de commande, avec photo possible.
      Les demandes arrivent dans l'admin (onglet dédié + notification), W répond et le client voit
      la réponse dans « Mes commandes ». À demander à W avant : numéro/e-mail pro, horaires de réponse,
      règle en cas de produit abîmé ou manquant (remboursement, avoir en Fruwies, remplacement ?).
      (Règle déjà donnée par W : modification jusqu'à minuit la veille, pas d'annulation.)

## À faire dans Supabase (côté W)
- [ ] Redéployer la fonction Notify (Edge Functions › Notify › Code : coller `supabase/functions/notify/index.ts`, puis Deploy)
      pour les notifications « J'arrive » et « Commande modifiée ».
- [ ] Coller et lancer `supabase/16-code-livraison.sql` (code de livraison), puis `supabase/17-tranches-50g.sql` (tranches de 50 g),
      dans SQL Editor, dans cet ordre. Puis redéployer Notify (notification « Code validé » pour l'administrateur).
      **Sans le fichier 17, les commandes de 50 g, 150 g… sont refusées par le serveur.**
- [ ] Lancer `supabase/18-livraison-retrait-reduction.sql` (livreur : retirer un produit, réduction à la livraison).
      Puis créer les réductions dans Admin › Réglages › Réductions à la livraison (ex. Étudiant, % choisi par W).
- [ ] Vérifier que le fichier 15 est actif : `select exists (select 1 from pg_proc where proname = 'modify_order');` → true.

## Nom commercial
- [ ] Pages légales : nom commercial « WB » (comme sur le Kbis). Quand W aura déclaré « FRUWA » comme nom commercial
      (greffe ou formalites.entreprises.gouv.fr), remplacer WB par FRUWA dans les mentions légales et les CGV.

## Avant l'App Store
- [ ] Tester l'appli sur iPhone avec Xcode 26 (étapes dans `app-ios/LISEZMOI.md`).
- [ ] Contenu définitif : vrais prix, photos, SIRET et coordonnées (mentions légales, CGV),
      retirer « Version d'essai » et les textes d'exemple.
- [ ] Compte Apple Developer (99 €/an) : seulement quand W décide de publier.
- [ ] Secrets Apple (APNS_…) dans Supabase pour les notifications iPhone.
- [ ] Notifications Android (projet Firebase).

## Règles TikTok (données par W)
- 5 hashtags maximum par description.
- Le hashtag et le nom de la marque sur TikTok : **fruwa83** (pas « fruwa »).

## Android sur le Mac de W (où on en est, 10 déc.)
- Fait : Node.js installé, outils Xcode en ligne de commande installés, projet cloné, `npm install`, `npm run sync`, Android Studio ouvert (JVM 21), Gradle sync OK, build OK.
- Téléphone virtuel : « Medium Phone API 37 » trop lourd pour le MacBook Air Intel (bloqué) → créé « Small Phone » API 34 x86_64, il démarre.
- 11 déc. : FRUWA s'ouvre sur l'émulateur Android (Small Phone API 34, accélération graphique « Software » sinon écran noir). Reste : tester le parcours, supprimer « Medium Phone API 37 ».
- Pour reprendre : ouvrir Android Studio, Device Manager → ▶ sur Small Phone, attendre l'accueil Android, puis ▶ vert en haut.
