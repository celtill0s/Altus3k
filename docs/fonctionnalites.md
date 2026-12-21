# Fonctionnalités en détail

[← Retour au README](../README.md) · [English](en/features.md)

- **Filtres** (panneau ⚙ Paramètres) : par massif (Alpes/Pyrénées), par cotation (T2, T3, T4)
  et par statut (fait, à faire, envies) ; recherche texte libre (nom, massif) en haut de la liste.
- **Fonds de carte** : par défaut **« Auto »** — OpenStreetMap quand la
  carte est dézoomée, Plan IGN dès que l'échelle affiche 20 km — zoom 9 (constante
  `IGN_FROM_ZOOM` dans `static/js/map.js`) ; ou au choix Plan IGN, photos
  aériennes IGN, OpenStreetMap. Plus une surcouche IGN des **pentes > 30°** (zones
  potentiellement avalancheuses). Flux publics de la Géoplateforme IGN,
  sans clé. Les tuiles IGN sont vides hors de France : pour le versant
  espagnol ou italien d'un sommet frontalier, basculer sur OpenStreetMap.
  Le fond choisi est mémorisé par le navigateur. (Le SCAN 25, la carte
  topo « randonnée » IGN, n'est pas disponible sans clé personnelle.)
- **Apparence** (⚙ Paramètres › Apparence) : Automatique (suit le thème clair/sombre du
  téléphone ou de l'ordinateur), Clair ou Sombre ; en sombre, les fonds de carte sont légèrement
  assombris. Le choix est mémorisé par le navigateur.
- **Rotation de la carte** : à deux doigts sur téléphone, comme Google Maps (Maj + molette sur
  ordinateur). Zoom et rotation sont séparés : un pincement ne fait que zoomer ; la carte ne
  tourne que si les doigts tournent nettement (20°), et reste alors en mode « tourner » jusqu'à ce
  qu'on les lève. Une fois la carte tournée, plus de seuil : rotation et zoom sont fluides,
  jusqu'au retour au nord. La **boussole** (au-dessus des boutons de zoom) montre le nord ; un
  appui remet le nord en haut. Valable aussi dans les vues crampons, ski et raquettes.
- **Vue 3D** (bouton « Vue 3D » de la fiche d'un sommet) : le relief autour du sommet, incliné,
  en photos aériennes ou Plan IGN, avec la trace GPX si elle est chargée. On le fait tourner et
  pencher à deux doigts (clic droit + glisser sur ordinateur). MapLibre GL n'est téléchargé qu'à
  la première ouverture ; il faut un navigateur avec WebGL et du réseau.
- **Mise à jour** : quand une nouvelle version du site est déployée, une page restée ouverte
  (onglet, appli) affiche « Nouvelle version d'Altus disponible — Recharger ».
- **Échelle** métrique en bas de la carte.
- **Voir tous / Regrouper** (bouton œil) : affiche chaque sommet à sa vraie position au lieu de
  les regrouper par secteur.
- **Me localiser** : bouton cible (près du zoom) qui affiche ta position
  GPS en direct (point bleu + cercle de précision) et recentre la carte
  une fois ; second appui pour arrêter.
- **Application installable (PWA)** : sur Android, Chrome propose
  « Installer l'application » (menu ⋮) ; sur iPhone, Safari → Partager →
  « Sur l'écran d'accueil ». L'appli s'ouvre alors en plein écran avec sa
  propre icône, et se met à jour toute seule avec le site. Un service
  worker (`static/sw.js`) la rend utilisable **hors-ligne** pour ce qui a
  déjà été consulté avec du réseau : l'appli elle-même, la liste des
  sommets, les photos et les tuiles de carte déjà affichées (3 000 max).
  Le bouton **Paramètres › Hors-ligne › Télécharger pour le hors-ligne**
  récupère d'un coup le site lui-même (scripts, styles, icônes), les fiches, le carnet, les traces GPX, les photos
  (originales comprises), celles du catalogue et de quoi partager sa progression (Mes 3000) ;
  restent exclus la carte (seulement les zones déjà affichées), les vidéos et la météo (lien
  meteoblue). Un serveur arrêté
  derrière un relais (tunnel Cloudflare, réponse 502/530) compte aussi
  comme hors-ligne. Hors-ligne, les modifications (coché, commentaire, upload) échouent avec
  un message : elles ne sont pas mises en attente.
- **Appli Android (APK)** : alternative à la PWA qui ne dépend d'aucun
  navigateur, avec écran de connexion (compte du site ; seule la session
  est mémorisée, chiffrée — jamais le mot de passe). Téléchargeable depuis les **Releases** GitHub ; voir
  [`android/README.md`](../android/README.md) pour l'installation et la
  publication d'une nouvelle version.
- **Suivi "sommet fait"**, **commentaire personnel**, **photos et
  vidéos** (avec visionneuse plein écran et défilement entre médias) et
  **trace GPX par sommet** (import, profil altimétrique, dénivelé,
  export) : tout est enregistré immédiatement côté serveur, visible
  depuis n'importe quel appareil qui se connecte à la même instance.
- **Vidéos** servies avec support des requêtes `Range` (avance rapide,
  lecture sur iPhone/Safari) ; les uploads sont écrits sur disque au fil
  de l'eau, jamais chargés entièrement en mémoire (confortable sur un
  Raspberry Pi, même pour une vidéo de 500 Mo).
- **Miniatures et HEIC** : si [Pillow](https://python-pillow.org/) (et
  `pillow-heif`) est installé — c'est le cas dans l'image Docker —, la
  grille affiche des miniatures JPEG générées à la demande, et les photos
  HEIC d'iPhone sont converties en JPEG pour être visibles dans tous les
  navigateurs. Sans Pillow, les originaux sont servis tels quels.
  En local : `pip install -r requirements.txt`.
- **Vues crampons + piolet, ski et raquettes** : une carte par activité, avec sa liste
  (recherche, puces de cotation), ses avertissements de sécurité, la même fiche de sommet complétée
  d'un bloc itinéraire, et les pentes > 30° affichées par défaut. Données : champs `crampon`,
  `ski` et `snowshoe` du catalogue (voir [Modifier le catalogue](catalogue.md)). On peut y
  ajouter ses propres sommets, rattachés à l'activité.
- **Mes 3000** : anneau de progression sur les 59 sommets du catalogue, détail par massif,
  dernières ascensions datées et liste d'envies (dépliables, un toucher ouvre le sommet).
- **Date d'ascension et envies** : cocher « fait » enregistre la date du jour, modifiable dans
  la fiche ; ★ Envie marque les sommets à faire en priorité (marqueur étoile, filtre « Envies »).
- **Profil GPX interactif** : glisser sur le profil altimétrique déplace un point sur la trace,
  et survoler la trace place le curseur sur le profil.
