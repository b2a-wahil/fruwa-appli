# FRUWA pour iPhone

Ce dossier transforme l'appli web FRUWA en vraie appli iPhone (avec Capacitor).
L'appli iPhone utilise le même code que le site (`../index.html`), donc chaque
amélioration du site arrive aussi dans l'appli après un `npm run sync`.

## Tester sur ton iPhone (gratuit, avec ton Mac)

1. Installe **Xcode** depuis l'App Store du Mac (gratuit, c'est long à télécharger).
2. Installe **Node.js** (version LTS) depuis nodejs.org.
3. Ouvre l'app **Terminal** et tape, une ligne à la fois :

       git clone https://github.com/b2a-wahil/fruwa-appli.git
       cd fruwa-appli/app-ios
       npm install
       npm run sync
       npm run ouvrir

4. Xcode s'ouvre. Clique sur **App** (à gauche) › onglet **Signing & Capabilities** ›
   **Team** › **Add an Account** et connecte ton identifiant Apple (gratuit).
5. Branche ton iPhone au Mac, choisis-le en haut d'Xcode, puis clique sur ▶︎.
6. Sur l'iPhone : **Réglages › Général › VPN et gestion de l'appareil** › fais confiance
   à ton identifiant. Active aussi le **Mode développeur** si l'iPhone le demande.

Avec le compte gratuit, l'appli installée marche **7 jours**, puis il faut refaire ▶︎.

## Après une modification du site

    cd fruwa-appli && git pull
    cd app-ios && npm run sync

## Publier sur l'App Store (plus tard)

Il faudra le compte **Apple Developer** (payant, chaque année). Rien n'est payé tant que tu ne l'as pas décidé.
