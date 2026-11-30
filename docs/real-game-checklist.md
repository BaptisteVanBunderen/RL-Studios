# Recette avec le vrai Rocket League (carte P7 « Tests en conditions réelles »)

Tout ce qui est coché dans les tests automatiques a été vérifié avec des trames enregistrées et un faux jeu. Cette liste couvre ce qui **n'a jamais tourné avec le vrai jeu**. Elle se déroule sur l'installeur de la release (`rl-studio-1.0.0-setup.exe`), pas sur `npm run dev`.

**Comment l'utiliser** : coche chaque ligne, et note à côté ce qui ne va pas (texte exact d'une erreur, capture d'écran). Envoie-moi les lignes en échec : je corrige, tu refais le test. Les points marqués **[P0]** doivent passer pour la démonstration du 4 novembre.

## Avant de commencer

- [O] Noter la configuration : Windows (version), carte graphique, nombre d'écrans, mise à l'échelle Windows (100 / 125 / 150 %), boutique (Epic ou Steam), version d'OBS.
- [O] Télécharger l'installeur depuis la page « Releases » de GitHub, sur une machine ou un profil sans RL Studio déjà installé si possible.
- [O] Rocket League fermé au départ.

## A. Installation et premier lancement

- [O] **[P0]** L'installeur se lance (l'avertissement SmartScreen est attendu : « Informations complémentaires » puis « Exécuter quand même »).
- [O] **[P0]** RL Studio démarre, la fenêtre s'affiche, aucun message d'erreur.
- [O] Un raccourci est créé sur le bureau.
- [x] La langue de l'interface suit celle de Windows (français ou anglais).
- [O] La bibliothèque liste les 4 packs fournis : Exemple, Session Bar, Scoreboard, Stats de match.
- [O] Le dossier `%APPDATA%\rl-studio\overlays` existe, et le bouton « Dossier overlays » l'ouvre.
- [O] Lancer l'application une seconde fois : la fenêtre existante passe au premier plan, pas de deuxième instance.

## B. Réglages du jeu : installation et API Stats

- [O] **[P0]** « Détecter » trouve l'installation de Rocket League, avec la bonne boutique (Epic ou Steam) et le bon dossier.
- [O] « Choisir un dossier… » accepte le bon dossier et refuse un mauvais dossier avec un message clair.
- [O] **[P0]** « Activer l'API » : l'état passe à « Activée ». Vérifier dans `TAStatsAPI.ini` (dossier `TAGame\Config` du jeu) que `PacketSendRate` est supérieur à 0, que les commentaires du fichier sont conservés, et qu'un fichier `.rlstudio.bak` a été créé à côté.
- [O] **[P0]** Si le jeu est dans `C:\Program Files` : l'écriture réussit sans lancer RL Studio en administrateur, ou l'erreur affichée explique quoi faire. Noter lequel des deux.
- [O] Changer « Paquets par seconde » puis « Appliquer » : la valeur est écrite dans l'ini.
- [O] « Restaurer l'original » remet l'ini strictement identique à la sauvegarde (comparer les deux fichiers).
- [O] « Désactiver » désactive l'API sans casser le reste du fichier.

## C. Lancement du jeu et connexion

- [O] **[P0]** Jeu fermé : la pastille indique « Jeu fermé ».
- [O] **[P0]** « Lancer le jeu » démarre Rocket League via Epic ou Steam.
- [O] **[P0]** Pendant que le jeu charge, la pastille passe à « Jeu lancé, API inactive », puis à « Connecté au jeu » une fois le jeu prêt, sans rien toucher.
- [O] **[P0]** Le jeu démarre normalement avec Easy Anti-Cheat : aucun message d'avertissement ni refus de lancement.
- [x] « Relancer le jeu » ferme proprement Rocket League puis le relance, et la connexion se rétablit toute seule.
- [O] Lancer Rocket League **avant** RL Studio (jeu déjà ouvert) : RL Studio se connecte quand même.
- [O] Fermer le jeu en pleine partie : la pastille revient à « Jeu fermé » sans erreur ni blocage, puis se reconnecte seule au prochain lancement.
- [O] « Masquer le HUD du jeu » : le HUD de Rocket League disparaît en jeu, puis revient quand on l'éteint.

## D. Justesse des données (matchs réels)

Jouer au moins un match de chaque ligne, overlays `scoreboard` et `tracker-session` activés.

- [O] **[P0]** Match en ligne gagné : la session ajoute **une** victoire, la série passe à +1.
- [O] **[P0]** Match en ligne perdu : une défaite, la série passe à −1.
- [O] **[P0]** Match quitté en cours de partie : compté comme une défaite.
- [O] Vote d'abandon (forfait) : le résultat correspond au vrai résultat du match.
- [O] Partie privée contre des bots : elle compte dans la session.
- [O] Freeplay / entraînement : ne change **pas** la session, mais le tableau de score s'affiche.
- [O] **[P0]** Le joueur local est bien reconnu (mis en évidence dans le Scoreboard), y compris après une reconnexion.
- [O] Le score et le chrono affichés sont ceux du jeu. Vérifier la prolongation.
- [O] Pendant un replay de but : les compteurs de session ne bougent pas et ne reviennent pas à zéro.
- [O] Pendant un replay d'historique ouvert depuis le menu : aucun effet sur la session.
- [O] Après 3 matchs, les totaux de « Stats de match » (buts, tirs, passes, arrêts, démolitions faites et subies) correspondent à ceux affichés par le jeu en fin de match.
- [O] Vitesse de la balle : valeurs plausibles en km/h.
- [O] Boost du joueur local : cohérent avec la jauge du jeu.
- [O] Corriger la session à la main dans le client, puis la remettre à zéro : le comportement est le bon.

## E. Overlays par-dessus le jeu

Le jeu doit être en mode **fenêtré** ou **sans bordure**.

- [O] **[P0]** Un module activé apparaît **par-dessus** le jeu, transparent, au bon endroit.
- [O] **[P0]** Il ne prend pas le focus : manette et clavier continuent d'aller au jeu, et cliquer « à travers » l'overlay agit sur le jeu.
- [O] Il ne clignote pas et reste visible après un Alt+Tab, en changeant de mode d'affichage, et au retour de la mise en veille.
- [O] En **plein écran exclusif** : noter ce qui se passe (l'overlay n'apparaît pas, c'est la limite connue).
- [O] **[P0]** Le raccourci global `Ctrl+Shift+F9`, pressé **en jeu**, masque puis réaffiche les overlays.
- [O] Changer le raccourci : le nouveau fonctionne, l'ancien non. Choisir un raccourci déjà pris par une autre application : le client signale le conflit.
- [O] « Placer les overlays à la souris » : déplacer et redimensionner un overlay, quitter avec Échap. La position est conservée au redémarrage de l'application.
- [O] Plusieurs overlays actifs en même temps : tous visibles, sans se gêner.
- [O] Mise à l'échelle Windows à 125 % ou 150 % : les positions et les tailles restent correctes.
- [O] Avec deux écrans : choisir l'écran dans « Affichage des overlays » ; débrancher un écran retombe sur l'écran principal sans perdre l'overlay.
- [O] Modifier un réglage d'un module (couleur, taille…) : l'overlay change sans rechargement, en jeu.
- [O] **[P0]** Performances : comparer les images par seconde du jeu avec et sans overlays (3 overlays actifs). Noter les deux valeurs.

## F. OBS

- [O] **[P0]** Ajouter une source « Navigateur » avec le lien copié depuis la page du module : l'overlay s'affiche, fond transparent.
- [O] Les données arrivent pendant un match, et les réglages modifiés dans RL Studio s'appliquent à la source OBS.
- [O] Fermer et rouvrir RL Studio : la source OBS se reconnecte seule.

## G. Packs et mises à jour

- [ ] Déposer un pack dans `%APPDATA%\rl-studio\overlays` puis « Actualiser la liste des packs » : il apparaît et fonctionne.
- [ ] Déposer un pack nommé `example` : il remplace le pack fourni, avec son avertissement.
- [ ] Un pack avec un manifeste volontairement cassé apparaît en erreur, avec un message utile, sans empêcher les autres de se charger.
- [ ] **[P0]** (quand une version suivante existera) Installer par-dessus l'ancienne version : packs de l'utilisateur, modules activés, positions, réglages et ini sont conservés.
- [ ] Désinstaller : le dossier `%APPDATA%\rl-studio` est conservé. Noter que l'ini du jeu **reste modifié** (le restaurer avant de désinstaller, depuis « Restaurer l'original »).

## H. Autres

- [ ] Changer la langue (Français / English) : toute l'interface suit, et le choix est conservé au redémarrage.
- [ ] Le guide de création s'affiche dans la bonne langue.
- [ ] Fermer la fenêtre du client quitte bien l'application, overlays compris (aucun processus `rl-studio` ne reste dans le Gestionnaire des tâches).
- [ ] Port `49200` déjà pris par une autre application : RL Studio affiche une boîte de dialogue claire au lieu de planter.

## À me renvoyer

Pour chaque échec : la ligne, ce que tu as fait, ce que tu as vu, le texte d'erreur exact et une capture si possible. Si le client est concerné, le fichier `%APPDATA%\rl-studio\config.json` peut aider (sans rien de sensible).
