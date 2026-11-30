# Processus principal et client

## `Services` (`src/main/services.ts`)

`index.ts` est le seul fichier qui lance Electron. Tout le reste vit dans `Services`, sans Electron, donc testable en Node avec un faux jeu.

`Services` crée et assemble, puis délègue aux sous-services de `src/main/features/` :

| Sous-service     | Rôle                                                                             |
| ---------------- | -------------------------------------------------------------------------------- |
| `ModuleService`  | activer un module ou un pack, position, échelle, réglages ; instantané des packs |
| `DisplayService` | écran choisi, overlays visibles ou masqués, raccourci global                     |
| `GameService`    | connexion au jeu, statut, installation, ini, relance, commande HUD               |

`Services` garde la langue, la session, l'état global (`getState`) et le démarrage / l'arrêt. Les sous-services reçoivent un `ServiceContext` (config, langue, `tr`).

- Démarrage : packs → serveur (échec = erreur en français, la connexion au jeu n'est pas lancée) → connexion au jeu. Arrêt : connexion → serveur et ses clients → fin des écritures de config.
- Fermer la fenêtre du client quitte l'application (les overlays en dépendent). Instance unique (deux instances se disputeraient le port).
- Port pris au démarrage : boîte de dialogue qui indique le port et le fichier de config.

## Config (`ConfigStore`, `<userData>/config.json`)

- Contenu : ports (overlays 49200, API 49124), `localPlayerId`, `displayId`, `shortcut`, `gameDir`, `language`, `modules[<pack>/<module>]` (`enabled`, `position?`, `scale?`, `settings?`).
- Fichier absent : défauts. Invalide champ par champ : ce champ revient à son défaut. JSON illisible : défauts et copie en `.bak` (le client prévient). Clés inconnues conservées. Écritures atomiques et sérialisées.
- Les ports par défaut sont codés dans `core/app/config.ts` et dans `GameConnection` : un test les compare.

## IPC client ↔ main

- Contrat dans `src/core/app/ipc.ts`, canaux dans `ipcChannels.ts` (sans import, pour le preload). Handlers dans `src/main/ipc/register.ts`.
- Le preload n'expose que `window.rlstudio` (jamais `ipcRenderer`). Le main vérifie que l'appel vient du client ou de la couche de placement, et revalide les arguments avec zod. Aucun chemin absolu ne traverse l'IPC.
- Notifications du main : `app:connection`, `app:session`, `app:packs`, `app:display`, `app:language`, etc.

## Fenêtres d'overlay (`src/main/windows/`)

`OverlayWindowManager` : une fenêtre par module activé. Logique sans Electron (testée avec de fausses fenêtres) ; seul `electronHost.ts` crée les vraies.

- `sync(packs)` à chaque changement de packs : ouvre, ferme, déplace, redimensionne sans réouverture. Un changement d'écran recalcule les positions. Une page qui plante est rechargée 3 fois au plus.
- Options : transparente, sans cadre, `focusable: false`, `alwaysOnTop` niveau `screen-saver`, clics traversants, `backgroundThrottling: false`, affichage par `showInactive()` (ne vole jamais le focus du jeu).
- Isolation : `contextIsolation`, `sandbox`, pas de `nodeIntegration`, pas de preload, une session en mémoire par module (`partition: overlay:<pack>/<module>`), aucune permission, ni nouvelle fenêtre ni navigation hors du serveur local.
- Échelle : `setZoomFactor` et fenêtre à `size × scale`.
- Placement (`placeInArea`, `core/overlay/placement.ts`, pur) : ancre + décalage dans la zone de travail de l'écran choisi. Le résultat reste toujours dans la zone. Coordonnées en pixels logiques.
- Limite connue : l'overlay est une fenêtre normale au-dessus du jeu (aucune injection, EAC). Il n'apparaît pas en plein écran exclusif : mode fenêtré ou sans bordure.

### Écran, raccourci, placement à la souris

- Écran : `displayId` (`null` = principal ; écran débranché = retombe sur le principal).
- Interrupteur global : masque ou réaffiche les fenêtres sans les fermer ; non enregistré (visibles au démarrage).
- Raccourci global : `shortcut` (défaut `Ctrl+Shift+F9`, `null` = aucun), validé par `isValidAccelerator`. Si le système refuse, `shortcutActive` passe à `false` et le client le signale.
- Placement à la souris : une couche (`editWindow.ts`, page `#edit` du client) couvre la zone de travail et dessine un cadre par overlay. Glisser avec aimantation (8 px, Alt = sans), poignée bas-droite pour l'échelle. Calculs purs dans `core/overlay/editing.ts`. Échap ou « Terminé » ferme la couche.

## Client React (`src/renderer/`)

- Navigation par un état simple (`View`), sans routeur. `AppContext` fournit l'état, `go` et `report` ; toute action passe par `useAction`, qui montre l'erreur à l'utilisateur.
- Pages : bibliothèque, pack, module, réglages du jeu, guide. L'aperçu d'un module est la vraie page de l'overlay dans une `iframe` (même données et réglages, mise à jour à chaud).
- X et Y affichés sont la position réelle de la fenêtre ; on mémorise ancre + décalage (`offsetFromPosition` est l'inverse exact de `placeInArea`).
- Sécurité : la politique de contenu n'autorise que `127.0.0.1`.
- Polices génériques pour l'instant (Archivo / IBM Plex à embarquer à la fin).
- Guide : `overlay-guide.md` et `overlay-guide.fr.md` sont importés tels quels (`?raw`) et rendus par `Markdown.tsx` (`core/markdown.ts`, analyseur minimal sans dépendance). `markdown.test.ts` valide leurs exemples avec le vrai `parseManifest` et vérifie que les deux langues ont la même structure.

## Langue

- `language` en config (`fr` ou `en`) ; sans choix, langue du système. Changement dans « Réglages du jeu », annoncé au client.
- Aucune bibliothèque : `tr('texte français', 'English text')` côté client, `pick(langue, fr, en)` (`core/language.ts`) côté code.
- Non traduits : textes des packs, erreurs de validation des manifestes, arguments IPC invalides.
