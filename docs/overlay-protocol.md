# Protocole overlay ↔ RL Studio

Code : `src/server/` (serveur, routes, `sdk/rlstudio.js`) et `src/core/overlay/protocol.ts` (types partagés).

## SDK

```html
<script src="/sdk/rlstudio.js"></script>
```

```js
RLStudio.on('settings', (values) => {})
RLStudio.on('session', (s) => {})
RLStudio.on('match', (m) => {})
RLStudio.on('event', (e) => {})
RLStudio.on('connection', (c) => {})
```

Le SDK gère la connexion, la reconnexion et l'identification du module à partir de l'URL de la page. Même origine : il marche dans l'app et dans OBS.

## WebSocket `/ws`

- Message : `{ "v": 1, "type": "<topic>", "payload": { ... } }`.
- Connexion : `ws://127.0.0.1:<port>/ws?module=<pack>/<module>`. Les topics reçus sont ceux du champ `data` du manifeste. Pack ou module inconnu : 404. Pour le développement, `?topics=session,match` impose les topics ; sans `module` ni `topics`, tous. Topic inconnu : 400.
- À la connexion, le serveur envoie d'abord `settings` (propres au module), puis la dernière valeur de chaque topic d'état demandé (`session`, `match`, `connection`).
- `event` est un flux ponctuel, jamais rejoué à la connexion.
- Les overlays ne peuvent pas envoyer de commandes en v1 (en OBS l'overlay n'est pas cliquable, et un pack tiers n'agit pas sur l'état). Messages reçus ignorés (1 Ko max).

## Contenu des topics

- `session` : `{ wins, losses, streak, bestStreak, lastResult, stats }`. `stats` = cumul du joueur local (`goals`, `assists`, `saves`, `shots`, `demos`, `demosTaken`), mis à jour en direct. Règles dans `game-rules.md`.
- `match` : état normalisé (`MatchState` dans `core/stats/match.ts`) : GUID, mode, statut, temps, scores par équipe, joueurs (dont `touches`, `speed`, `boost`), `localPlayerId`, `myTeamNum`, `winnerTeamNum`, `ballSpeed`, `maxBallSpeed`, `demosTaken`. `null` entre deux matchs. Limité à 30 messages/s (la valeur finale n'est jamais perdue) ; un client trop lent (> 1 Mo en attente) saute des `match`.
- `event` : tout sauf l'état périodique (→ `match`), l'horloge et `replayCreated`. Jamais pendant un replay d'historique.
- `connection` : `{ status: 'game-closed' | 'api-disabled' | 'connected' }`.
- `settings` : valeurs effectives des réglages du module, renvoyées à chaque modification.

## Routes HTTP

GET et HEAD seulement (sinon 405) :

- `/sdk/rlstudio.js` : le SDK, embarqué dans le processus principal (`?raw`), sans chemin à résoudre une fois installé.
- `/overlay/<pack>/<module>` : page d'entrée du module, avec un `<base href>` injecté pour que ses URL relatives fonctionnent.
- `/overlay/<pack>/<chemin>` : un fichier du pack, avec le bon `Content-Type`, `Cache-Control: no-store` (packs éditables) et `nosniff`. Un identifiant de module prime sur un fichier de même nom.
- Le reste : 404.

## Sécurité

- Écoute sur `127.0.0.1` uniquement, adresse non configurable.
- WebSocket : un en-tête `Origin` autre que `http://127.0.0.1:<port>` ou `http://localhost:<port>` est refusé (403) ; sans `Origin` (clients non navigateur), accepté.
- Chemins de fichiers refusés (400/404) : segments `..`, `.` ou vides, `\`, `/` ou `:` après décodage, octet nul, pourcentage mal formé. Le chemin est résolu avec `realpath` et doit rester dans le dossier du pack (liens symboliques sortants refusés).
