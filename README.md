# RPC SoundCloud — Discord Rich Presence

Projet indépendant de DtkZipp. Affiche automatiquement sur Discord Desktop le titre, l'artiste, la ville publique, les pochettes et la progression d'un morceau SoundCloud.

## Compatibilité

| Navigateur | Source | Statut |
|---|---|---|
| Zen / Firefox | extension-zen/ (MV2, XPI) | 0.5.6 signé ; 0.6.0 à signer |
| Chrome | extension-chromium/ (MV3) | En préparation, à tester |
| Edge | même package Chromium MV3 | En préparation, à tester |
| Brave, Opera, Vivaldi | base Chromium MV3 | À tester, non garanti |
| Safari | — | Non pris en charge |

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

Le paquet Chromium 0.6.0 est destiné aux boutiques Chrome Web Store et Edge Add-ons. Pour tester sans boutique, ouvrir chrome://extensions ou edge://extensions, activer le mode développeur, puis charger le dossier dist/rpc-soundcloud-chromium-unpacked. Ne pas essayer d'installer le ZIP non signé comme une extension permanente.

Le paquet Windows est un ZIP autonome : dist/rpc-soundcloud-windows-win-x64.zip. Le développeur a besoin du SDK .NET 10 pour le construire ; la personne qui le reçoit n'a besoin ni de Visual Studio ni du SDK.

## Installation chez un ami

Extraire le ZIP Windows et exécuter son install.ps1 dans PowerShell :

~~~powershell
.\install.ps1
.\install.ps1 -ChromeExtensionId "ID_CHROME"
.\install.ps1 -EdgeExtensionId "ID_EDGE"
~~~

Les valeurs ID_CHROME et ID_EDGE sont des **repères à remplacer** par les véritables identifiants de l'extension (32 lettres a à p) affichés dans chrome://extensions et edge://extensions. L'installateur Windows enregistre Firefox automatiquement, et Chrome ou Edge uniquement si leur identifiant exact est donné. Il est possible de passer les deux paramètres ensemble.

Le programme Windows est copié dans %LOCALAPPDATA%\RPC-Soundcloud\host, puis lancé automatiquement par le navigateur grâce à Native Messaging. Ne pas le double-cliquer manuellement. Il utilise l'identifiant public de l'application Discord 1567987858822922350.

Pour continuer à développer l'ancienne version Zen, le script .\scripts\install.ps1 compile également l'hôte avec le SDK .NET 10, mais n'enregistre que Mozilla.

## Publication des extensions

- **Mozilla** : signature Unlisted avec un XPI signé.
- **Chrome Web Store** : Unlisted signifie accessible à toute personne connaissant le lien ; Private restreint la diffusion aux utilisateurs autorisés. Les deux passent par validation de la boutique. Sur Windows, un site personnel ne peut pas installer silencieusement une extension Chrome classique.
- **Microsoft Edge Add-ons** : soumission séparée et identifiant distinct à enregistrer dans l'installateur.
- **Autres navigateurs Chromium** : compatibilité à vérifier individuellement.

Aucune publication dans les boutiques n'est automatisée. Il faut les comptes développeur et leurs validations ; le projet ne contient aucun fichier XPI déjà signé ni lien de boutique Chrome/Edge.

## Site officiel statique

Le dossier site/ contient une page web responsive. Elle peut être déployée sur Cloudflare Pages sans build : choisir site comme répertoire de sortie. Le site pointe vers GitHub Releases pour les futurs paquets vérifiés ; aucun faux lien de téléchargement ni installation automatique.

## Vie privée

L'extension lit seulement les métadonnées de lecture de soundcloud.com et les informations publiques nécessaires à l'activité Discord. Le programme Windows communique localement avec Discord Desktop. Aucun audio, mot de passe, token Discord ou historique général n'est demandé.

## Tests

~~~powershell
node tests/validate-extension.mjs
node tests/validate-multibrowser.mjs
~~~

Ces tests contrôlent la structure et le code ; les variantes Chrome et Edge doivent encore être testées manuellement avec Discord, notamment pour les pauses, la progression et la reconnexion. GitHub Actions compile aussi le compagnon et construit les paquets.

## Dossiers

- extension-zen/ : manifeste Firefox, scripts SoundCloud partagés et icône.
- extension-chromium/ : manifeste Chromium MV3.
- distribution/windows/ : installateur autonome multi-navigateurs.
- scripts/ : packaging Firefox, Chromium et Windows.
- site/ : site web statique.
- src/RpcSoundcloud.Host/ : hôte .NET 10.
- tests/ : validations.

Projet non officiel, non affilié à SoundCloud ni Discord.
