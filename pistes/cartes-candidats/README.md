# Cartes photo des candidats (prêtes, pas encore branchées)

Démonstration : `pistes/cartes-candidats/index.html`.

## Ce que font les cartes
- Au repos : carte en noir et blanc, un peu plus petite (90 %).
- Au survol, au focus clavier ou pour le candidat sélectionné : la carte grandit, le drapeau tricolore se déploie bande par bande derrière la photo puis ondule, et la photo reprend ses couleurs.
- Sur téléphone et tablette (pas de survol) : cartes en couleur, drapeau déployé, sans boucle d'animation.
- Si l'utilisateur a demandé moins d'animations dans son système : couleur et drapeau, sans mouvement.
- Si la photo manque : monogramme du candidat (aujourd'hui Arthaud et Lisnard).

## Fichiers
- `commun/cartes-candidats.js` : liste des 11 candidats (ordre alphabétique), `FR.cartePhoto(id)`, `FR.creditsPhotos()`.
- `commun/cartes-candidats.css` : styles et animations.
- `commun/photos/*.jpg` : photos recadrées tête et épaules, 480 × 576 (format 5:6 des cadres du site).

## Brancher sur le site (index.html)
1. Dans `<head>`, après `site.css` : `<link rel="stylesheet" href="commun/cartes-candidats.css">`.
2. Avant le script de la page : `<script src="commun/cartes-candidats.js"></script>`.
3. Galerie : ajouter `carte-cp` à la classe des boutons (`class="portrait carte-cp"`) et remplacer `F.portrait(c.id)` par `FR.cartePhoto(c.id)`.
4. Miniatures : `class="mini carte-cp"` et `FR.cartePhoto(c.id)`.
5. Les six nouveaux candidats (Arthaud, Attal, Glucksmann, Retailleau, Roussel, Zemmour) n'ont pas encore de programme dans le modèle : la galerie du site continue de suivre `F.CANDIDATS` de `france.js` tant qu'ils n'y sont pas.
6. À onze candidats, la galerie en une seule ligne défile beaucoup : prévoir une grille sur deux lignes.

## Ajouter ou changer une photo
Déposer le fichier dans `commun/photos/` (portrait tête et épaules, au moins 600 px de haut), puis renseigner `photo: 'nom.jpg'` dans `CANDIDATS`. Une photo détourée (PNG transparent) se déclare en plus avec `detoure: true` : elle est alors posée directement sur le drapeau, sans fenêtre.

## Crédits : à compléter avant mise en ligne
Les licences libres (CC BY, CC BY-SA) obligent à citer l'auteur. Remplir le champ `credit` de chaque candidat (par exemple `'Prénom Nom, CC BY-SA 4.0, Wikimedia Commons'`) ; `FR.creditsPhotos()` en fait la liste pour la page Méthode.
À vérifier : la photo de Fabien Roussel ressemble à une capture d'émission de télévision, qui n'est en général pas sous licence libre.
