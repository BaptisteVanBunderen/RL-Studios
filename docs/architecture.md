# Architecture

Vue d'ensemble de RL Studio. Chaque sujet détaillé a son propre fichier (liste en bas).

## Principe : un seul chemin pour les overlays

Le processus principal embarque un serveur local HTTP + WebSocket (`127.0.0.1` uniquement, port 49200 par défaut). Il sert les fichiers des packs, un petit SDK JavaScript et le flux de données.

Un overlay a donc une URL (`http://127.0.0.1:49200/overlay/<pack>/<module>`), identique partout :

- dans RL Studio : la fenêtre d'overlay transparente charge cette URL ;
- dans OBS : on colle l'URL dans une source navigateur ;
- en développement : on l'ouvre dans un navigateur avec le rejeu d'une capture.

Conséquence : un seul protocole, et les fenêtres d'overlay n'ont ni preload ni accès Node (`contextIsolation`, `sandbox`). Un pack tiers ne peut qu'afficher.

## Flux de données

```
Rocket League ──WS 49124──► GameConnection ─┐
                                            ├─► trames brutes
          ReplaySource (captures) ──────────┘        │
                                                     ▼
                          StatsPipeline : normalize → MatchTracker → SessionStore
                                                     │
                                                     ▼
                         OverlayServer ──WS /ws──► overlays (app, OBS, navigateur)
                                ▲
                  PackLoader (packs + manifestes)
```

`GameConnection` et `ReplaySource` implémentent la même interface `FrameSource` : la suite de la chaîne ne voit pas la différence.

## Dossiers

```
src/
  core/        TypeScript pur, sans Electron : testable en Node avec les captures
    stats/       trames brutes → events → match → session (normalize, MatchTracker, SessionStore, pipeline)
    overlay/     protocole des overlays, placement et édition des positions
    packs/       manifeste, réglages des modules, packs chargés
    app/         config, contrat IPC client ↔ main, raccourcis
    index.ts     point d'entrée unique (@core/index)
  game/        tout ce qui touche au jeu et au système : GameConnection, ReplaySource, GameHost, GameSetup
  server/      OverlayServer (HTTP + WebSocket), routes, SDK embarqué
  main/        Electron : index.ts (seul fichier qui lance Electron), services.ts, features/, ipc/, windows/
  preload/     preload du client uniquement
  renderer/    client React + Tailwind
overlays/      packs fournis (copiés dans resources/ à l'installation)
captures/      trames de référence pour le rejeu et les tests
tools/         scripts autonomes : capture, observation, test des commandes
docs/          cette documentation
```

Règles de dépendance : `core` n'importe rien d'autre (ESLint le vérifie) ; `game` et `server` dépendent de `core` ; `main` assemble le tout ; `renderer` ne parle au `main` que par `window.rlstudio`.

## Où lire quoi

| Sujet                                                                   | Fichier                       |
| ----------------------------------------------------------------------- | ----------------------------- |
| Comportement réel de la Stats API (captures)                            | `stats-api.md`                |
| Règles de calcul : résultat, session, connexion, ini du jeu             | `game-rules.md`               |
| Format du manifeste d'un pack, types de réglages, dossiers de packs     | `manifest.md`                 |
| Protocole WebSocket et routes HTTP côté overlay                         | `overlay-protocol.md`         |
| Processus principal : `Services`, config, IPC, fenêtres, client, langue | `main-process.md`             |
| Créer un overlay (guide utilisateur, FR et EN)                          | `overlay-guide.md` / `.fr.md` |
| Checklist de test avec le vrai jeu                                      | `real-game-checklist.md`      |
