# RPC SoundCloud — Discord Rich Presence

Projet indépendant de DtkZipp. Affiche automatiquement sur Discord Desktop le titre, l'artiste, la ville publique, les pochettes et la progression d'un morceau SoundCloud.

## Compatibilité

| Navigateur | Source | Statut |
|---|---|---|
| Zen / Firefox | extension-zen/ (MV2, XPI) | 0.5.6 signé ; 0.6.0 à signer |
| Chrome | extension-chromium/ (MV3) | Testée avec succès sur Chrome (installation locale) |

Le compagnon Windows (x64) est nécessaire. Il ne demande pas de token Discord. Les deux versions utilisent les mêmes scripts SoundCloud de extension-zen/.

## Construire les paquets

Dans PowerShell, à la racine du dépôt :

~~~powershell
git pull origin main
.\scripts\package-extension.ps1
.\scripts\package-chromium.ps1
.\scripts\package-windows.ps1
~~~

Le ZIP Firefox 0.6.0 non signé doit être envoyé à Mozilla AMO en mode Unlisted, puis le XPI signé installé dans Zen/Firefox. La version 0.5.6 signée précédemment continue de fonctionner tant qu'elle n'est pas remplacée.

Le paquet Chromium 0.6.0 est destiné à l'installation manuelle depuis le site. Pour tester sans boutique, ouvrir chrome://extensions, activer le mode développeur, puis charger le dossier dist/rpc-soundcloud-chromium-unpacked. Ne pas essayer d'installer le ZIP non signé comme une extension permanente.

Le paquet Windows est un ZIP autonome : dist/rpc-soundcloud-windows-win-x64.zip. Le développeur a besoin du SDK .NET 10 pour le construire ; la personne qui le reçoit n'a besoin ni de Visual Studio ni du SDK.

## Installation chez un ami

Extraire le ZIP Windows et exécuter son install.ps1 dans PowerShell :

~~~powershell
.\install.ps1
.\install.ps1 -ChromeExtensionId "ID_CHROME"
~~~

ID_CHROME est un **repère à remplacer** par le véritable identifiant de l'extension (32 lettres a à p) affiché dans chrome://extensions. L'installateur Windows enregistre Firefox/Zen automatiquement et Chrome lorsque son identifiant exact est fourni.

Le programme Windows est copié dans %LOCALAPPDATA%\RPC-Soundcloud\host, puis lancé automatiquement par le navigateur grâce à Native Messaging. Ne pas le double-cliquer manuellement. Il utilise l'identifiant public de l'application Discord 1567987858822922350.

Pour continuer à développer l'ancienne version Zen, le script .\scripts\install.ps1 compile également l'hôte avec le SDK .NET 10, mais n'enregistre que Mozilla.

## Distribution directe, sans Chrome Web Store

Le projet propose maintenant une distribution **depuis ton propre site**,
sans frais d'inscription Chrome. Les fichiers ne sont pas encore publiés
tant qu'ils n'ont pas été construits et placés dans le site.

- **Firefox / Zen :** signer l'extension 0.6.0 en mode Unlisted sur Mozilla,
  puis ajouter le fichier **XPI signé** au site. Le ZIP Firefox non signé
  ne fonctionne pas comme installation permanente.
- **Google Chrome :** fournir un ZIP à extraire et charger manuellement
  depuis chrome://extensions → Mode développeur → Charger l'extension
  non empaquetée. Cette installation n'est pas une installation classique
  Chrome Web Store et ne bénéficie pas de mises à jour automatiques.
- **Windows :** fournir le compagnon autonome, nécessaire aux deux navigateurs.
  Sur Chrome, chaque utilisateur doit recopier l'identifiant de sa propre
  extension dans le script d'installation.

Préparer les ZIP à copier dans ton site :

~~~powershell
.\scripts\prepare-site.ps1
~~~

Pour le XPI 0.5.6 signé de Zen/Firefox, ouvre le Mozilla Developer Hub, puis RPC SoundCloud → Gérer les versions → 0.5.6 → fichier XPI. Enregistre-le sur ton PC. Certains liens directs copiés peuvent renvoyer une erreur 404. Ensuite :

~~~powershell
.\scripts\download-zen-xpi.ps1 -LocalXpi "C:\Chemin\module-signe.xpi"
~~~

Ou ajouter manuellement un autre XPI **signé** téléchargé depuis Mozilla :

~~~powershell
.\scripts\prepare-site.ps1 -SkipBuild -SignedFirefoxXpi "C:\Chemin\module-signe.xpi"
~~~

Le dossier **site/downloads/** attend ces noms exacts :

- rpc-soundcloud-firefox.xpi
- rpc-soundcloud-chrome.zip
- rpc-soundcloud-windows.zip

Le site active automatiquement un bouton quand le fichier existe, sans
afficher de faux téléchargements. Tu peux déposer les fichiers manuellement.

**Limite Cloudflare Pages : 25 MiB maximum par fichier.** Le ZIP Windows
autonome peut dépasser cette limite. Dans ce cas, il faudra utiliser un
stockage de téléchargement adapté (comme R2) et relier le bouton au fichier.

## Site officiel statique

Le dossier site/ contient la page de téléchargement et le guide des deux
navigateurs. Déploiement sur un hébergeur statique ; pour Cloudflare Pages,
utiliser site comme dossier de sortie, sans build.

## Vie privée

L'extension lit seulement les métadonnées de lecture de soundcloud.com et les informations publiques nécessaires à l'activité Discord. Le programme Windows communique localement avec Discord Desktop. Aucun audio, mot de passe, token Discord ou historique général n'est demandé.

## Tests

~~~powershell
node tests/validate-extension.mjs
node tests/validate-multibrowser.mjs
~~~

Ces tests contrôlent la structure et le code ; la variante Chrome a été testée avec Discord sur le poste de développement ; la distribution manuelle à partir d'un autre PC reste à vérifier. GitHub Actions compile aussi le compagnon et construit les paquets.

## Dossiers

- extension-zen/ : manifeste Firefox, scripts SoundCloud partagés et icône.
- extension-chromium/ : manifeste Chromium MV3.
- distribution/windows/ : installateur autonome Chrome et Firefox/Zen.
- scripts/ : packaging Firefox, Chromium et Windows.
- site/ : site web statique.
- src/RpcSoundcloud.Host/ : hôte .NET 10.
- tests/ : validations.

Projet non officiel, non affilié à SoundCloud ni Discord.
