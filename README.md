# RL Studio

Application de bureau Windows qui affiche des overlays par-dessus Rocket League et dans OBS, alimentés en temps réel par la [Stats API officielle](https://www.rocketleague.com/developer/stats-api) du jeu.

Aucune injection ni hook du processus du jeu : RL Studio ne fait que lire l'API officielle.

## Fonctionnalités

- Overlays transparents placés par-dessus le jeu, déplaçables et redimensionnables à la souris.
- Une URL par overlay, à coller dans une source navigateur d'OBS.
- Session en direct : victoires, défaites, séries et statistiques du joueur.
- Réglages par module (couleurs, textes, options), appliqués sans rechargement.
- Activation de la Stats API depuis le client, avec sauvegarde du fichier d'origine.
- Choix de l'écran, raccourci global pour masquer les overlays (`Ctrl+Shift+F9`).
- Interface en français et en anglais.

## Installation

1. Télécharger `rl-studio-<version>-setup.exe` depuis les Releases GitHub. L'installeur n'est pas signé : à l'avertissement SmartScreen, « Informations complémentaires » puis « Exécuter quand même ».
2. Lancer RL Studio, ouvrir « Réglages du jeu » et activer l'API Stats.
3. Relancer Rocket League en mode fenêtré ou fenêtré sans bordure. En plein écran exclusif, les overlays n'apparaissent pas.
4. Activer un overlay depuis la bibliothèque.

## Overlays fournis

| Pack              | Contenu                                         |
| ----------------- | ----------------------------------------------- |
| `tracker-session` | Bandeau de session : winrate, V / D, séries     |
| `scoreboard`      | Tableau de score en direct                      |
| `match-stats`     | Démolitions, vitesse de balle, précision, boost |
| `example`         | Pack de démonstration du SDK                    |

## Créer un overlay

Un pack est un dossier contenant un `manifest.json` et des pages HTML / CSS / JS, sans étape de build. Le déposer dans `%APPDATA%\rl-studio\overlays` (bouton « Dossier overlays »), puis actualiser la bibliothèque.

Guide pas à pas : [français](docs/overlay-guide.fr.md) · [English](docs/overlay-guide.md). Il est aussi affiché dans le client.

## Développement

Prérequis : Node.js 22 et npm.

```powershell
npm install
```

```powershell
npm run dev
```

| Commande            | Rôle                                   |
| ------------------- | -------------------------------------- |
| `npm test`          | Tests vitest, avec les captures du jeu |
| `npm run typecheck` | Vérification des types                 |
| `npm run lint`      | ESLint                                 |
| `npm run format`    | Prettier                               |
| `npm run build`     | Types puis compilation dans `out/`     |
| `npm run build:win` | Installeur Windows                     |

Le dossier `captures/` contient de vraies trames du jeu : elles permettent de tester sans lancer Rocket League.

## Documentation

- [Architecture](docs/architecture.md) : point d'entrée, avec la table « où lire quoi ».
- [Règles de calcul](docs/game-rules.md)
- [Manifeste des packs](docs/manifest.md)
- [Protocole des overlays](docs/overlay-protocol.md)
- [Processus principal](docs/main-process.md)
- [Comportement réel de la Stats API](docs/stats-api.md)
- [Checklist de test avec le vrai jeu](docs/real-game-checklist.md)

## Contribution

Branches `feat/…`, `fix/…`, `chore/…`, puis PR vers `dev`, puis vers `main`. Messages de commit en anglais : `type(scope): description`. Une release est créée par un tag `vX.Y.Z` posé sur `main`, égal à la version de `package.json`.
