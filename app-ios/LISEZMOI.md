# FRUWA pour iPhone et Android

Ce dossier transforme l'appli web FRUWA en vraies applis iPhone et Android (avec Capacitor).
Les applis utilisent le même code que le site (`../index.html`), donc chaque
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

## Tester sur Android (gratuit, avec ton Mac)

1. Installe **Android Studio** (gratuit) depuis developer.android.com/studio.
2. Dans le Terminal :

       cd fruwa-appli/app-ios
       npm run sync
       npm run ouvrir-android

3. Android Studio s'ouvre et prépare le projet (la première fois c'est long).
4. Pour tester : un téléphone virtuel (Device Manager) ou un téléphone Android branché
   en USB avec le « débogage USB » activé. Puis clique sur ▶︎.

## Après une modification du site

    cd fruwa-appli && git pull
    cd app-ios && npm run sync

## Notifications sur iPhone (quand tu auras le compte Apple Developer payant)

Le code est prêt, mais Apple n'envoie des notifications qu'aux applis d'un compte **payant**.
Avec le compte gratuit, la carte « Activer les notifications » affichera une erreur : c'est normal.

1. Dans Xcode : cible **App** › **Signing & Capabilities** › **+ Capability** › **Push Notifications**.
2. Sur developer.apple.com › **Certificates, Identifiers & Profiles** › **Keys** › **+** :
   coche **Apple Push Notifications service (APNs)**, télécharge le fichier `.p8`
   (une seule fois possible : garde-le précieusement, ne l'envoie à personne).
   Note le **Key ID** (10 caractères) et ton **Team ID** (en haut à droite du site).
3. Dans Supabase › **Edge Functions** › **Secrets**, ajoute :
   - `APNS_KEY_ID` = le Key ID
   - `APNS_TEAM_ID` = le Team ID
   - `APNS_PRIVATE_KEY` = tout le contenu du fichier `.p8` (ouvre-le avec TextEdit, copie-colle)
   - `APNS_SANDBOX` = `1` tant que tu lances l'appli depuis Xcode ;
     supprime-le quand l'appli est sur TestFlight ou l'App Store.
4. Redéploie la fonction `dynamic-task` avec `supabase/functions/notify/index.ts`.

Android : pas encore de notifications dans l'appli Android (il faudra un projet Firebase).

## Publier (plus tard)

- App Store : compte **Apple Developer** (payant, chaque année).
- Play Store : compte **Google Play Console** (payant une seule fois).
 Rien n'est payé tant que tu ne l'as pas décidé.
