# RPC SoundCloud — Discord Rich Presence pour Zen

Projet pour Windows 11 / **Visual Studio 2026 (.NET 10)**. Une extension compatible Firefox/Zen détecte la lecture SoundCloud et transmet les informations à un petit exécutable Windows. Celui-ci met à jour l'activité Discord via IPC local.

## Structure

- `RPC-Soundcloud.slnx` : solution Visual Studio.
- `src/RpcSoundcloud.Host/` : hôte Windows console Native Messaging et client Discord IPC.
- `extension-zen/` : extension Firefox/Zen et détection du lecteur SoundCloud.
- `scripts/install.ps1` : compilation et configuration du pont local.
- `scripts/uninstall.ps1` : désinstallation du pont local.

## Installation V0.1

1. Installe Visual Studio 2026 / SDK .NET 10 et utilise Zen Browser et l'application Discord Desktop.
2. Crée une application dans le [Discord Developer Portal](https://discord.com/developers/applications), puis copie son **Application ID** (identifiant public). Il ne faut **aucun bot token** ni identifiant de compte.
3. Dans les paramètres Rich Presence de ton application Discord, crée si possible un asset nommé **`soundcloud`** pour afficher une image.
4. Ouvre PowerShell dans ce dépôt :

~~~powershell
git clone https://github.com/DtkZipp/RPC-Soundcloud.git
cd RPC-Soundcloud
.\scripts\install.ps1 -DiscordApplicationId "TON_APPLICATION_ID"
~~~

5. Dans Zen Browser, ouvre **`about:debugging`**, choisis **Ce Firefox**, clique sur **Charger un module complémentaire temporaire**, puis sélectionne `extension-zen/manifest.json`.
6. Ouvre Discord Desktop et assure-toi que l'affichage de ton activité est activé. Lance une musique sur `soundcloud.com`.

Le script place la version publiée du programme Windows dans `%LOCALAPPDATA%\RPC-Soundcloud\host` et crée une association Native Messaging **dans le registre de l'utilisateur seulement**, sans droits administrateur. Le programme natif est lancé automatiquement par Zen, il n'y a pas besoin de le démarrer avec F5. Le dépôt ne contient pas de token secret.

### Mettre à jour une installation déjà effectuée

Après un `git pull origin main`, relance le script avec ton Application ID pour **recompiler le programme Windows installé** :

~~~powershell
.\scripts\install.ps1 -DiscordApplicationId "1567987858822922350"
~~~

Puis retourne dans `about:debugging` dans Zen et clique sur **Recharger** à côté de l'extension, ou charge à nouveau `extension-zen/manifest.json`. Pour la pochette, il faut **mettre à jour à la fois le programme et l'extension**.

La pochette doit être publiquement accessible par HTTPS pour que Discord puisse l'afficher. Son affichage peut prendre un moment et dépend des images réellement fournies par le lecteur SoundCloud.

### Attention à l'extension temporaire

Sur les navigateurs Firefox/Zen, une extension chargée depuis `about:debugging` doit généralement être rechargée après redémarrage du navigateur. Une installation permanente nécessite une extension signée et distribuée correctement.

## Comportement actuel

- Le lecteur SoundCloud est détecté à partir des éléments visibles sur la page (titre, artiste, statut lecture/pause, lien, position approximative).
- Le titre et l'artiste alimentent une activité Discord de type **Listening**, avec un bouton pour ouvrir le morceau quand son lien est reconnu.
- En pause ou à la fermeture du dernier onglet concerné, l'activité est effacée.
- Si la connexion Discord manque, l'erreur est affichée dans la console de l'extension (`about:debugging`).
- La **pochette du morceau** est extraite du lecteur SoundCloud et envoyée à Discord via son URL HTTPS publique. Si aucune image compatible n'est trouvée, l'asset `soundcloud` sert de secours (si configuré dans le portail Discord).
- Le rendu est un Rich Presence tiers, pas l'intégration Spotify officielle. Pas d'écoute synchronisée Spotify.
- Le projet **n'a pas encore de fenêtre graphique WPF** : la V0.1 vise une communication musicale minimale fiable avant d'ajouter un tableau de bord Windows.

### Limites techniques

Les classes CSS de SoundCloud peuvent changer : adapter `extension-zen/soundcloud.js` si la musique n'est pas détectée. Cette première version ne garantit pas encore une parité parfaite avec le vrai statut Spotify. Le code et les fichiers ont été créés dans GitHub ; **aucune compilation Windows ni aucun test SoundCloud → Discord sur ton PC n'a encore été effectué**.

## Ville affichée sur le profil de l'artiste et boutons

- L'extension repère **le lien du profil public de l'artiste** dans le lecteur SoundCloud.
- Elle lit, si elles sont disponibles, les métadonnées publiques de sa page (description structurée ou Open Graph), sans utiliser de cookies ni d'API privée.
- L'extension récupère le champ public **Ville (`city`)** du profil SoundCloud : ce champ peut contenir un texte libre, comme « In a shit7y cl0ud ».
- Discord affiche sous le titre : **`Artiste — Ville`**. Exemple : `h€av3n — In a shit7y cl0ud`.
- Si le champ Ville est vide ou indisponible, seul le nom de l'artiste reste affiché. Rien n'est inventé.
- Un bouton **« Écouter sur SoundCloud »** ouvre le morceau ; un second **« Profil de l'artiste »** ouvre sa page publique lorsque son lien est disponible.
- **Les boutons Rich Presence sont visibles par les autres personnes, mais pas par toi sur ta propre carte d'activité Discord.** Pour les tester, demande à un ami de regarder ton profil.
- Après modification : réinstalle l'hôte avec le script PowerShell et recharge l'extension dans `about:debugging`.

```powershell
git pull origin main
.\scripts\install.ps1 -DiscordApplicationId "1567987858822922350"
```

La ville dépend des données publiques réellement exposées par SoundCloud. Si la page change ou que la bio n'est pas accessible, le nom de l'artiste reste affiché sans description. Discord ne prévoit qu'une seule ligne de texte supplémentaire sous le titre, donc les biographies longues sont tronquées.

## Photo de profil artiste (V0.4)

L’extension récupère aussi l’image publique `avatar_url` du profil de l’artiste sur SoundCloud. Le Rich Presence conserve **la pochette en grande image** et affiche, si Discord accepte l’URL, **l’avatar du profil en petite image superposée**. Le titre, l’artiste, la ville et les deux boutons restent inchangés.

Mise à jour de l’installation existante :

~~~powershell
git pull origin main
.\scripts\install.ps1 -DiscordApplicationId "1567987858822922350"
~~~

Dans Zen, ouvrir `about:debugging`, puis recharger l’extension. L’image de profil peut être absente ou non disponible sur certains profils ; le programme ne remplace pas la pochette du morceau. Il n’est **pas possible de modifier le fond complet** de la carte d’activité Discord.

## Désinstallation

Ferme Zen et lance depuis le dossier du dépôt :

~~~powershell
.\scripts\uninstall.ps1
~~~

Le script retire la clé du registre Native Messaging et l'exécutable publié, pas le dépôt cloné.

## Documentation technique

- [Mozilla — Native Messaging](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Native_messaging)
- [Mozilla — Native manifests](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Native_manifests)
- [Discord — RPC over IPC](https://discord.com/developers/docs/topics/rpc)
