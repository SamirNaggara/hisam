# HiSam

Des salons vocaux pour l'équipe, dans le navigateur. On voit les salons et qui est dedans, **un clic et on rejoint**. Chacun affiche s'il est **disponible ou occupé**. Parmi les salons, un salon spécial : un petit bureau en pixel art façon Pokémon où la voix s'active quand on s'approche de quelqu'un. Projet personnel, sans framework, sans backend applicatif.

Une page principale (les salons), un widget compact à intégrer ailleurs, et une page « qui est là » qui liste les présents par salon.

## Les salons

On donne son prénom une fois, et on arrive dans le hall, **micro coupé**. Les salons sont enregistrés et restent quand tout le monde est parti : « Nouveau salon », un nom, Créer. N'importe qui peut renommer un salon, et le supprimer quand il est vide (deux clics). On est dans un seul salon à la fois : en rejoindre un autre quitte le premier. Dans un salon, tout le monde s'entend. Recharger la page dans les deux minutes ramène dans le même salon, et un lien `index.html#join=<id du salon>` y emmène directement (c'est ce que fait le widget).

Sous chaque salon, les gens présents avec une pastille verte (disponible) ou rouge (occupé), le micro coupé, et un bouton Wizz. En bas du hall, les gens en ligne qui ne sont dans aucun salon.

## Disponible / Occupé

Le bouton en haut à droite bascule ton statut. Occupé, tu ne reçois plus ni son ni notification, et personne ne peut te wizzer. Celui qui veut rejoindre un salon où tu es voit d'abord « X est occupé(e), rejoindre quand même ? » et doit cliquer une seconde fois. Le statut est mémorisé dans le navigateur.

## Le Bureau (la carte)

Sous les salons, l'encart « Bureau virtuel » dit combien de personnes y sont et montre un aperçu de la carte, avec chacun à sa place. Un clic sur l'aperçu et on saute dans la carte, qui prend tout l'écran ; **cliquer sur le nom de quelqu'un dans l'encart t'emmène directement à côté de lui** (et tu le suis). Sur la carte, on parle seulement aux gens assez proches. Tout ce qui suit ne concerne que ce salon.

## Comment ça marche

**Il n'y a pas vraiment de serveur.** La voix ne transite par aucune machine centrale : les flux audio partent directement d'un navigateur à l'autre, en pair à pair (WebRTC, via PeerJS). Les gens d'un même salon (ou, dans le bureau, assez proches) ouvrent une connexion directe entre eux.

**Firebase ne sert qu'au strict minimum** : la présence (qui est là, dans quel salon, disponible ou occupé, micro coupé ou non) et, dans le bureau, la position de chacun, quelques écritures par seconde quand on marche. Les salons sont dans `/rooms` (nom, créateur) ; où est chacun, c'est un champ `room` sur son nœud. Il joue le rôle d'annuaire pour que les navigateurs se trouvent, rien de plus. Aucune donnée audio n'y passe.

```text
Navigateur A  <-->  voix en pair a pair (WebRTC)  <-->  Navigateur B
      |                                                    |
      +---  Firebase : presence, salons, positions  -------+
                  (juste pour se trouver)
```

**Dans le bureau, les conversations sont des groupes de proximité.** Deux personnes à moins de 2,5 cases l'une de l'autre sont reliées ; un lien existant tient jusqu'à 3,5 cases (pour éviter les coupures à la limite). Les groupes sont les composantes connexes : si A est près de B et B près de C, tous les trois se parlent. Les murs des salles de réunion coupent la voix : il faut passer la porte.

## Les lieux

La carte reproduit les locaux de l'Escalator : on arrive par les ascenseurs, on remonte le couloir jusqu'à l'open space et ses deux grandes tables de travail, les tables hautes, puis derrière la cloison le plan de travail café et fruits et le coin cuisine. Sur la gauche, la salle de réunion avec son écran et sa grande table, et en dessous la petite salle avec ses fauteuils. Les deux salles sont fermées : la voix ne passe pas leurs murs.

## Se déplacer, parler

On entre dans le bureau par l'ascenseur, avec un personnage tiré au sort la première fois puis toujours le même (mémorisé dans le navigateur). Un clic sur le bouton micro pour parler ; le couper relâche vraiment le micro. Recharger la page dans les deux minutes ramène à la même case.

Flèches, ZQSD ou WASD, ou un clic sur la case où aller. Le cercle autour de ton personnage montre la portée de ta voix ; les noms des gens avec qui tu parles passent en vert.

Le panneau « Rejoindre ? » en bas à droite montre les autres, regroupés par conversation. Cliquer sur quelqu'un te place à côté de lui (dans sa pièce, jamais à travers un mur), la voix s'active, et **tu le suis** : s'il bouge, tu marches derrière lui, jusqu'à ce que tu bouges toi-même ou que tu recliques sur lui.

`skin.html` (sans lien depuis le bureau) permet de changer de personnage ; le changement s'applique aussitôt.

## Occupé : les pods

Deux cabines vitrées contre le mur est, au-dessus de la cuisine. Un clic sur une cabine libre t'y fait entrer (tu marches jusqu'à sa façade, puis tu y es) ; « Occupé », dans le menu « ⋯ » de la barre du bas, te téléporte directement dans la première libre, micro coupé, et ton statut passe à Occupé : on te voit à travers la vitre, personne ne peut entrer ni te parler, et tu apparais en ambre dans le panneau. Tu en sors par le bouton ou d'un pas vers la façade. Deux pods, donc deux occupés à la fois ; le bouton se grise sinon.

Cliquer sur quelqu'un d'occupé te fait marcher jusqu'à devant sa cabine. Là, un clic sur la cabine la **secoue** : c'est le wizz, comme sur MSN. Son écran tremble, un buzz, une notification, et sa cabine tremble sur toutes les cartes. Le wizz marche aussi sur les gens hors pod (bouton « Wizz » sous chaque personne, dans le bureau comme dans le hall), sauf sur les gens en statut Occupé, dix secondes minimum entre deux wizz vers la même personne. Dans un pod, on peut toujours te secouer.

Dans un salon, ton personnage **se déplace dans les quatre directions** (flèches, ZQSD ou WASD, ou un clic dans la pièce) et **s'anime à l'arrêt**, chaque costume à sa façon (le Père Noël rit, le Grincheux boude…) ; **espace fait sauter ton personnage** (tout le monde le voit ; en marchant ou tourné vers quelqu'un, il bondit en avant et passe par-dessus les gens), et **K lance une bombe à eau** : ton personnage la jette vers le plus proche dans la direction où il regarde (sinon le plus proche tout court), elle retombe sur sa tête, éclate, il devient tout bleu un instant et ça lui envoie un wizz (mêmes règles : pas sur les Occupés, dix secondes entre deux wizz). Tout le salon voit la bombe voler. Seul dans ton salon, elle traverse le sol et tombe dans le premier salon occupé en dessous, sur la personne la plus proche de ta place ; s'il n'y en a pas, elle s'écrase par terre.

Pour parer : **Maj** (tenue) et ton personnage s'accroupit derrière un mur de neige, la bombe s'y écrase (deux secondes et demie au plus, puis une courte recharge). Un **saut** au bon moment la fait passer dessous. Quand une bombe arrive sur toi, un « ! » s'affiche au-dessus de ta tête. C'est la cible qui décide si elle est touchée, et qui se fait wizzer.

Les salons s'affichent **dans le même ordre pour tout le monde** : Samsam, Mel, Yael (le nom ou un mot du nom), puis les autres par ordre alphabétique. Ton salon n'est plus remonté en tête, pour que « le salon d'en dessous » soit le même pour tous.

## Noël

Le thème de Noël (`noel.js`, `noel.css`) s'allume et s'éteint à la main : la constante `NOEL`, en haut de `noel.js` (pas de date). Le mode d'emploi complet, avec tous les secrets, est en ligne sur **`/readme`** (`readme/index.html`), lié depuis le « ? » de l'en-tête et la garde-robe. Ciel étoilé avec aurore boréale et lune, village enneigé, neige qui tombe (le vent suit la souris) et **s'accumule sur les salons**, guirlande lumineuse sous l'en-tête. Chaque salon est **un paquet cadeau** (papier, ruban, nœud, nom sur l'étiquette) ; ouvert, on voit la pièce en pixel art : sapin, fenêtres sur la nuit, cheminée avec **une chaussette par personne présente, à son initiale**, gui, et un grand parquet où l'on se déplace.

- **Costumes** : Père Noël, Mère Noël, lutin, renne au nez rouge (le nez s'allume quand il parle), bonhomme de neige (il adore les boules de neige), pain d'épice, casse-noisette, pingouin, le Grincheux, sapin. Chacun en a un tiré au sort ; **clic sur son propre personnage** pour ouvrir la garde-robe (une astuce le signale une fois). « Sans » remet le personnage de tous les jours.
- **Boules de neige** à la place des bombes à eau (K), avec « POF ! », un tas de neige sur la tête et un tas au sol.
- **Calendrier de l'Avent** dans l'en-tête (J-24...) : une porte par jour, blagues de papillotes, anecdotes, et quelques surprises (pluie de chocolats à la Saint-Nicolas, boîte à musique, tempête de neige, nuit du solstice).
- **Le traîneau** passe à la même heure chez tout le monde (environ toutes les trois minutes, toutes les deux le soir du réveillon) ; un clic dessus fait tomber un cadeau à ouvrir. `Noel.sleighNow()` dans la console pour l'appeler.
- **Clic sur la lune** : la nuit tombe, la lune vient au milieu du ciel, le traîneau passe devant en ombre chinoise, la lune prend la tête de Samsam (un sourire, puis une grimace), puis une pluie d'étoiles filantes. `Noel.moonMagic()` dans la console.
- Taper `hohoho`, `joyeuxnoel` ou `vivelevent` hors d'un champ : une bulle au-dessus de sa tête, chez tout le monde. Le code Konami déclenche une tempête. Deux personnes sous le gui...
- Les sons deviennent des clochettes de traîneau.

## Le chat du jour

Le bouton bulle de la barre du bas (ou la touche `C`) ouvre le chat, fermé par défaut ; une pastille compte les messages arrivés pendant qu'il était fermé. Un message s'affiche aussi quelques secondes en bulle au-dessus de la tête de celui qui l'écrit. Seule la journée en cours est gardée : les messages vivent dans `/chat/AAAA-MM-JJ` (heure de Paris), on passe au jour suivant à minuit et les jours précédents sont effacés. Rien de privé : c'est en clair dans Firebase.

Un seul onglet HiSam à la fois par navigateur : si un autre est déjà ouvert, un bouton « Utiliser cet onglet » permet de continuer ici, l'autre onglet se retire.

## Fichiers

```text
index.html      les salons (et le bureau)
skin.html       choisir son personnage (page cachée)
noel.js         le thème de Noël (décor, neige, costumes, calendrier, traîneau)
noel.css        ses styles
readme/         le mode d'emploi en ligne (/readme), avec les easter eggs
widget.html     version compacte à embarquer
status.html     « qui est là », les présents par salon, avec leur statut
app.js          réseau et audio : présence Firebase, salons, statut, positions, connexions PeerJS
audio-processing.js  réduction de bruit du micro (RNNoise + noise gate)
world.js        moteur du bureau : rendu canvas, déplacements, collisions, groupes
world-map.js    la carte (couches en chaînes de caractères, éditables à la main)
proximity.js    calcul des groupes de conversation (fonction pure)
style.css       l'interface
assets/         tuiles et personnages (voir assets/CREDITS.md)
tools/          scripts qui produisent les assets et la carte
```

## Lancer en local

Servir le dossier en HTTP (WebRTC et le micro exigent un contexte sécurisé, `localhost` convient) :

```bash
python3 -m http.server 8000
```

Puis créer un projet Firebase (Realtime Database) et coller sa configuration dans `FIREBASE_CONFIG`, en haut de `app.js`. Les instructions détaillées sont en commentaire dans le fichier. Les règles de la base doivent autoriser la lecture et l'écriture de `/users`, `/rooms`, `/logs` et `/chat`.

Pour tester à plusieurs sur une même machine, il faut une identité par navigateur (l'identifiant est stocké dans `localStorage`) : par exemple `http://localhost:8000` dans un navigateur et `http://127.0.0.1:8000` dans un autre, ou une fenêtre de navigation privée.

## Assets

Les tuiles viennent des packs **Roguelike Modern City** et **Roguelike Indoors** de Kenney (CC0), extraites dans une petite planche par `tools/build_assets.py`, qui dessine aussi les sols, murs, écrans et autres props manquants. Les personnages (4 directions, 3 frames, 8 palettes) sont générés par `tools/gen_characters.py`. La carte est produite par `tools/make_map.py`, mais `world-map.js` se modifie aussi très bien à la main.

```bash
pip install pillow
python3 tools/gen_characters.py
python3 tools/gen_noel.py          # costumes de Noel (assets/noel/)
python3 tools/build_assets.py      # telecharge les packs Kenney dans tools/.cache/
python3 tools/make_map.py
```

## Licence

MIT. Voir [LICENSE](./LICENSE). Assets : voir [assets/CREDITS.md](./assets/CREDITS.md).
