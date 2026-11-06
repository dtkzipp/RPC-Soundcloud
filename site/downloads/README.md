# Téléchargements à ajouter sur le site RPC SoundCloud

Le site active automatiquement le bouton Télécharger lorsqu'un fichier est
présent dans ce dossier avec l'un de ces noms exacts :

- rpc-soundcloud-firefox.xpi — XPI signé par Mozilla pour Firefox et Zen.
- rpc-soundcloud-chrome.zip — ZIP Chrome à décompresser et charger en mode développeur.
- rpc-soundcloud-windows.zip — Compagnon Windows autonome et installateur.

## Préparer les fichiers depuis PowerShell

À la racine du dépôt :

    git pull origin main
    .\scripts\prepare-site.ps1

Le script construit les ZIP Chrome et Windows et les copie dans ce dossier.
Pour ajouter également ton XPI déjà signé par Mozilla :

    .\scripts\prepare-site.ps1 -SkipBuild -SignedFirefoxXpi "C:\Chemin\extension-signee.xpi"

Ne mets jamais le ZIP Firefox non signé à la place du XPI.

## Hébergement

Tu peux déposer ces fichiers toi-même dans le dossier downloads/ du site.
Les boutons s'activent lorsqu'ils sont accessibles via une requête HEAD.
Sur Cloudflare Pages, chaque fichier doit faire au maximum 25 MiB.
Le programme Windows autonome peut dépasser cette limite.
Pour un fichier plus gros, utiliser un stockage de fichiers adapté,
comme R2 avec un domaine de téléchargement, et adapter le lien du site.

## Installation Chrome

Cette version est à charger manuellement dans chrome://extensions en mode
développeur. Il faut garder le dossier extrait au même emplacement.
L'identifiant de l'extension (32 lettres a-p) doit être renseigné dans
install.ps1 -ChromeExtensionId "..." pour autoriser Native Messaging.
