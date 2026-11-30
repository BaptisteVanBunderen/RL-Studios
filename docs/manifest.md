# Manifeste d'un pack

Un pack est un dossier `<pack-id>/` contenant un `manifest.json` et les fichiers de ses modules. Pour un guide pas à pas, voir `overlay-guide.md`. Code : `src/core/packs/manifest.ts` (validation zod), `src/main/packs/PackLoader.ts` (lecture sur disque).

## Exemple

```json
{
  "manifestVersion": 1,
  "name": "Session Tracker",
  "description": "Victoires, défaites et séries en temps réel",
  "author": "THEVBAT",
  "version": "1.0.0",
  "preview": "preview.png",
  "modules": [
    {
      "id": "bar",
      "name": "Session Bar",
      "entry": "modules/bar.html",
      "size": { "width": 425, "height": 48 },
      "defaultPosition": { "anchor": "top-right", "x": 20, "y": 0 },
      "category": "session",
      "data": ["session"],
      "settings": [
        {
          "key": "showBest",
          "type": "boolean",
          "label": "Afficher la meilleure série",
          "default": true
        }
      ]
    }
  ]
}
```

## Règles

- Identifiant du pack = nom du dossier. Identifiants de pack et de module : `[a-z0-9-]`, module unique dans son pack.
- Obligatoires : `manifestVersion` (= 1), `name`, `version` (semver), au moins un module avec `id`, `name`, `entry`, `size`. Facultatifs : `description`, `author` (vides), `preview`, `defaultPosition` (`top-left` 0/0), `data` et `settings` (vides).
- `size` : taille de référence en pixels logiques. L'utilisateur règle une échelle, les proportions restent verrouillées.
- `defaultPosition.anchor` : `top-left`, `top`, `top-right`, `left`, `center`, `right`, `bottom-left`, `bottom`, `bottom-right`. `x` et `y` sont des décalages vers l'intérieur de l'écran.
- `data` : topics lus par le module (`session`, `match`, `event`, `connection`). Le serveur n'envoie que ceux-là. `settings` est toujours envoyé.
- `category` (facultatif) : `session`, `stats` ou `match`. Le client s'en sert pour choisir le panneau d'aide de la page du module.
- `entry` et `preview` : chemin relatif sans `..` ni chemin absolu, puis vérification sur disque (fichier existant, dans le pack après résolution des liens symboliques). `preview` introuvable : avertissement ; `entry` introuvable : erreur.
- Un pack invalide apparaît dans la bibliothèque avec son erreur (en français, avec le chemin du champ). Clé inconnue : avertissement. Un pack cassé n'empêche pas les autres de charger.
- `manifest.json` avec BOM UTF-8 accepté ; refusé au-delà de 1 Mo. Actualisation à la demande (bouton du client), pas de surveillance du disque.

## Les six types de réglages

| type      | champs                                      | valeur                            |
| --------- | ------------------------------------------- | --------------------------------- |
| `text`    | `default`, `maxLength?`                     | string                            |
| `number`  | `default`, `min?`, `max?`, `step?`, `unit?` | number (compteur − / +)           |
| `boolean` | `default`                                   | boolean (interrupteur)            |
| `color`   | `default` (`#rrggbb[aa]`), `palette?`       | string (pastilles + valeur libre) |
| `enum`    | `default`, `options`                        | une des valeurs                   |
| `range`   | `default`, `min`, `max`, `step?`, `unit?`   | number (curseur)                  |

Communs : `key` (unique dans le module), `label`, `description?`.

- `enum` : `select` est accepté comme alias. Une option s'écrit `"compacte"` ou `{ "value": "compacte", "label": "Compacte" }`. Le client affiche des boutons pour 2 à 4 options, une liste au-delà.
- `palette` : 1 à 12 couleurs proposées ; la valeur reste libre.
- `unit` : 8 caractères au plus. Un curseur 0–1 avec `"unit": "%"` s'affiche en pourcentage.
- Cohérence : `default` dans ses bornes, ses options ou `maxLength`.
- Valeurs de l'utilisateur dans `config.modules[<pack>/<module>].settings`. À l'enregistrement (`setModuleSetting`), la valeur est validée contre la définition. À la lecture (`resolveSettings`), une valeur devenue invalide revient au `default`.
- Mise à jour à chaud : les overlays ouverts du module reçoivent les nouvelles valeurs sans rechargement.
- Pas d'héritage pack → module en v1 : chaque module a ses propres réglages.

## Dossiers de packs

- Deux dossiers, lus dans cet ordre : packs **fournis** (`overlays/` en développement, `resources/overlays` installé) puis packs de **l'utilisateur** (`<userData>/overlays`, soit `%APPDATA%\rl-studio\overlays`).
- Pourquoi : l'installeur réécrit `resources/overlays` à chaque mise à jour ; `<userData>` n'est jamais touché.
- À identifiant égal, le pack de l'utilisateur remplace le pack fourni (avertissement sur le pack). Pour modifier un pack fourni, le copier chez l'utilisateur. Un pack utilisateur cassé reste listé comme invalide et masque quand même le pack fourni.
- Le bouton « Dossier overlays » ouvre le dossier de l'utilisateur, créé au démarrage.
