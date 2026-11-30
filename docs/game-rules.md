# Règles de calcul

Faits sur l'API : voir `stats-api.md`. Code : `src/core/stats/` et `src/game/`.

## Traitement des trames

- `normalize(raw)` est pure : elle renvoie `null` pour tout message ignoré (illisible, type non géré, but fantôme, `CrossbarHit` de force ≤ 0). Le dédoublonnage des rafales de `CrossbarHit` est à part (`createCrossbarDedupe`), un filtre à état par flux.
- Deux niveaux de types : schémas zod du brut de l'API (`schemas.ts`, internes, champs inconnus tolérés) et contrat normalisé camelCase (`events.ts`, `match.ts`, partagé avec le serveur et les overlays).
- `StatsPipeline` relie `normalize` → dédoublonnage → `MatchTracker` → `SessionStore` et notifie par callbacks. Ordre pour une même trame : match, puis session, puis event.
- `MatchTracker` : le match naît de la première trame d'état. Un nouveau GUID sans `MatchDestroyed` clôt l'ancien match comme abandonné. Sans équipe connue pour le joueur local, un `MatchEnded` ne produit pas de résultat.
- Replay d'historique (de `ReplayCreated` ou d'une trame avec `Game.Frame` jusqu'à la première trame d'état sans `Frame`) : aucun effet, ni état, ni résultat, ni event, ni apprentissage du joueur.

## Résultat d'un match

1. `MatchEnded` reçu : `WinnerTeamNum` comparé à l'équipe du joueur local (couvre les ff).
2. Sinon, `StatfeedEvent Win` reçu : vainqueur déduit de l'équipe du gagnant.
3. Sinon : défaite (le joueur a quitté).

Jamais le score seul.

## Session

- Exclus : PlaylistId 9 (freeplay) et les replays d'historique. Liste d'exclusion pour que les modes inconnus comptent par défaut.
- Résultats dédoublonnés par `MatchGuid` (survit à `reset()`) ; un GUID vide ne sert pas de clé.
- `streak` est signée : > 0 victoires d'affilée, < 0 défaites d'affilée. `bestStreak` = meilleure série de victoires.
- Les parties privées comptent (scores de BO). Chaque résultat porte son `playlistId`.
- `session.stats` : cumul du joueur local (buts, passes, arrêts, tirs, démolitions faites et subies), mis à jour dès chaque action. `MatchTracker` calcule les variations par match et par GUID, donc un état tardif d'un match détruit n'ajoute rien.

## Statut de connexion

- `game-closed` : processus du jeu absent. `api-disabled` : jeu lancé mais WebSocket 49124 injoignable. `connected` : connecté.
- `deriveConnectionStatus(lien connecté, processus présent)` (`core/stats/gameSetup.ts`). `GameService` interroge le processus toutes les 2 s (`GameHost.isRunning()`).
- `GameConnection` : `ws://127.0.0.1:49124` (IPv4 explicite), trames horodatées comme une capture, reconnexion sans fin (1 s, doublée jusqu'à 5 s).

## Installation et ini du jeu

- `GameHost` isole le système : détection des installations, processus, fermeture (`taskkill` sans `/F`, 3 min max), lancement par URL de boutique. Les tests injectent un faux hôte.
- Installation : Steam (registre + `libraryfolders.vdf`), Epic (`LauncherInstalled.dat`), dossiers usuels. Valide si elle contient `TAGame\Config`. Choix manuel enregistré (`gameDir`).
- Ini : `TAStatsAPI.ini` sinon `DefaultStatsAPI.ini`. Les modifications (`PacketSendRate`) gardent commentaires et fins de ligne. L'original est copié une seule fois en `.rlstudio.bak`, restaurable depuis le client. Écriture refusée (Program Files) : message demandant les droits administrateur. Toute modification exige de relancer le jeu.
- Relance : ferme le jeu s'il tourne, attend que le processus ait disparu puis 5 s de plus (la boutique le croit encore lancé), et le relance par sa boutique. « Fermer le jeu » fait la même fermeture sans relancer ; une seule fermeture ou relance à la fois.

## Commandes vers le jeu

Envoyées sur le WebSocket 49124 par `GameConnection.send()`, avec `Data` en objet (en string ou en TCP, aucun effet) : `{ "Command": "SetHUDVisibility", "Data": { "bVisible": false } }`. Types dans `core/stats/commands.ts`. Le client n'expose que « Masquer le HUD du jeu » ; le HUD reste masqué si l'application se ferme.
