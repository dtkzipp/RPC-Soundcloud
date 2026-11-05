# RPC SoundCloud pour Discord — Zen Browser

Extension compatible Zen/Firefox + hôte local Windows en **.NET 10**, conçu pour Visual Studio 2026. Le projet transmet la musique en cours sur SoundCloud à **Discord Desktop** via son interface RPC locale (sans bot, token utilisateur ni serveur).

## Fonctionnalités (0.5.3)

- Titre du morceau, artiste et **Ville** publique du profil (« Artiste — Ville »), si disponible.
- Grande pochette du morceau et petit avatar du profil de l'artiste.
- Boutons **Écouter sur SoundCloud** et **Profil de l'artiste**, lorsque les liens existent. Les boutons ne sont normalement pas visibles par la personne qui publie son activité.
- Temps écoulé + durée totale de la piste avec timestamps de début/fin. Si la durée totale n'est pas fournie par SoundCloud, le temps écoulé seul reste affiché.
- Mise à jour après un déplacement dans la piste, une pause ou une reprise ; en pause, l'activité est effacée.
- Réémission périodique de la présence et reconnexion si Discord ou le petit hôte natif redémarre ; restauration des onglets SoundCloud après redémarrage de l'extension.

## Installation / mise à jour de l'hôte Windows

Prérequis : Windows 11, SDK .NET 10 ou Visual Studio 2026, Zen Browser et application Discord Desktop.

1. L’Application ID public de RPC SoundCloud (`1567987858822922350`) est désormais intégré par défaut. Aucun bot token ni secret nécessaire.
2. Cloner le dépôt ou faire `git pull origin main` dans le dossier déjà présent.
3. Fermer Zen avant l'installation, puis lancer PowerShell à la racine :

```powershell
git pull origin main
.\scripts\install.ps1
```

Le script compile le programme dans `%LOCALAPPDATA%\RPC-Soundcloud\host`, utilise l’Application ID par défaut et crée un manifeste Native Messaging dans HKCU (aucun accès administrateur requis). Le programme est lancé par l'extension, **pas à la main depuis Visual Studio**. Pour utiliser une autre application Discord, l’option `-DiscordApplicationId "AUTRE_ID"` reste disponible. Le fichier `config.json` local peut également remplacer la valeur intégrée.

## Tester l'extension temporairement

1. Dans Zen, ouvrir `about:debugging` → **Ce Firefox** → **Charger un module complémentaire temporaire**.
2. Choisir `extension-zen/manifest.json`.
3. Ouvrir Discord Desktop et lire un morceau sur `soundcloud.com`.
4. Pour une mise à jour, ouvrir `about:debugging` et cliquer sur **Recharger** à côté de l'extension.

Une extension temporaire disparaît généralement au redémarrage de Zen. Le projet comprend maintenant le **paquet pour la signature permanente**, mais une signature officielle Mozilla reste nécessaire.

## Confidentialité et déclaration Mozilla

Le manifeste contient désormais `browser_specific_settings.gecko.data_collection_permissions` pour la signature AMO. Comme l'extension lit les informations de lecture (titre, URL du morceau, état de lecture et images) et les transmet via le programme Windows à Discord, elle déclare les catégories requises `browsingActivity`, `websiteContent` et `websiteActivity` plutôt que de prétendre ne transmettre aucune donnée. Ces catégories concernent **la lecture SoundCloud** autorisée, pas la collecte de tout l'historique de navigation. Le code ne transmet pas de mots de passe ni de jetons Discord. La version minimale Firefox est 140 pour bénéficier du consentement natif lors de l'installation.

## Installer l'extension de manière permanente

1. À la racine du dépôt, préparer le paquet de l'extension :

```powershell
.\scripts\package-extension.ps1
```

2. Le script crée `dist/rpc-soundcloud-zen-0.5.3-unsigned.zip`. **Ce fichier n'est pas signé et ne doit pas être considéré comme une extension permanente installable.**
3. Se connecter au [portail développeur de modules Firefox (AMO)](https://addons.mozilla.org/developers/), soumettre ce ZIP via une nouvelle extension **Non répertoriée / On your own (Unlisted)** pour demander la signature officielle de Mozilla.
4. Une fois l'extension acceptée, télécharger le fichier **`.xpi` signé** fourni par Mozilla.
5. Dans Zen, retirer d'abord l'extension temporaire si elle est chargée, puis ouvrir `about:addons` → roue dentée → **Installer un module depuis un fichier** et choisir le `.xpi` signé.
6. Vérifier que l'extension reste présente après fermeture et réouverture de Zen.

**Ce dépôt ne contient pas de `.xpi` signé.** La validation Mozilla dépend de leur service et des règles de distribution. Ne pas désactiver les vérifications de signature de Zen/Firefox. Le fichier `manifest.json` contient déjà un identifiant fixe correspondant à celui autorisé par l'hôte Windows.

Référence : [Mozilla — signer et distribuer les extensions](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/).

## Architecture

```text
SoundCloud (lecteur dans Zen)
  → extension-zen/soundcloud.js : titre, pause, position, durée, URL et pochette
  → extension-zen/background.js : profil public, avatar, Ville, reconnexion
  → Native Messaging : com.dtkzipp.rpc_soundcloud
  → src/RpcSoundcloud.Host : exécutable Windows .NET 10
  → Discord IPC SET_ACTIVITY : activité Listening, durée et images
```

Le flux audio n'est ni enregistré ni transmis. Seules des métadonnées publiques du lecteur et du profil sont envoyées à l'application Discord installée sur ton PC.

## Correctif 0.5.3 — changements rapides

- Les changements rapproches sont regroupes, pour eviter des appels Discord en rafale.
- Les transitions temporaires vers un lecteur vide ne retirent pas immediatement l'activite.
- Le programme Windows limite les mises a jour Discord a une toutes les quatre secondes, puis retente apres une erreur.
- L'extension reverifie le morceau environ toutes les cinq secondes pour recuperer la piste la plus recente.
- Les avances/retours dans un morceau restent detectes.

**Important :** une extension deja installee en fichier XPI signe ne peut pas etre modifiee avec git pull. Il faudra signer la version 0.5.3 sur Mozilla, puis installer le nouveau XPI.

Tester avec l'extension temporaire :

~~~powershell
git pull origin main
.\scripts\install.ps1
~~~

Recharge ensuite l'extension temporaire dans about:debugging.

## Version 0.5.3 — statut et diagnostics

Clique sur l'icône **RPC SoundCloud** dans la barre d'outils Zen : un panneau affiche l'état de Discord, le dernier morceau détecté, les erreurs récentes et un bouton **Actualiser**.

Le programme Windows conserve aussi des journaux locaux :
- `%LOCALAPPDATA%\RPC-Soundcloud\logs\host-errors.log` pour les erreurs de connexion à Discord.
- `%LOCALAPPDATA%\RPC-Soundcloud\logs\last-build.log` pour les erreurs de compilation.

Si `.\scripts\install.ps1` échoue, il affiche désormais les messages `error CS...`, `NETSDK...` ou `MSB...` et le chemin du journal complet, au lieu du seul message "Build failed".

La lecture SoundCloud garde temporairement la piste connue lorsqu'une nouvelle page charge ses métadonnées ; cette protection n'empêche pas une véritable pause d'arrêter l'activité.

**Extension déjà signée :** le code modifié nécessite une nouvelle soumission Unlisted de la version 0.5.3 et l'installation du nouveau fichier XPI signé. Un simple `git pull` ne modifie pas le XPI existant.

## Dépannage

- Si l'activité ne s'affiche pas : vérifier que Discord Desktop est lancé, que l'activité est autorisée, puis regarder les erreurs de la console d'extension dans `about:debugging`.
- Si la durée totale manque : les sélecteurs du lecteur SoundCloud peuvent avoir changé ; regarder `playbackTimes()` dans `extension-zen/soundcloud.js`.
- **Pour une modification de l’extension seulement**, `git pull origin main` puis **Recharger** dans `about:debugging` suffit. **Pour une modification du code C# / programme Windows**, exécuter aussi `.\scripts\install.ps1` pour recompiler le programme installé.
- Si Discord redémarre, la publication reprend lors d'une prochaine synchronisation (~10–15 secondes dans un cas normal).
- Certains profils n'ont pas de ville ou d'avatar public ; le programme n'invente pas ces informations.

## Désinstallation

Fermer Zen puis exécuter à la racine :

```powershell
.\scripts\uninstall.ps1
```

Retirer aussi l'extension depuis `about:addons` si elle est installée. Cette commande ne supprime pas le code source du dépôt.

## Vérification locale facultative

Si Node.js est installé, tu peux lancer le test sans aucun serveur :

```powershell
node tests/validate-extension.mjs
```

Il contrôle la syntaxe des scripts Zen, les identifiants Native Messaging, les champs utilisés par Discord et le calcul de durée sur un exemple de lecteur simulé.

## État des tests

Le projet dispose maintenant d'une vérification GitHub Actions pour la compilation Windows .NET 10 et les scripts de l'extension. **Je ne peux pas encore confirmer que la dernière compilation Windows réussit** : si l'installation locale échoue, récupérer la ligne exacte dans last-build.log. Les sélecteurs DOM de SoundCloud et le rendu exact de la barre de progression sur ton Discord restent à confirmer sur ton PC.
