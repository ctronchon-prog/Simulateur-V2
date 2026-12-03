# La France de… : pistes de design

Dépôt de travail pour trouver le nouveau design du simulateur de l'économie française, version grand public. Le simulateur actuel ne bouge pas : il reste en ligne à son adresse et sert de mode expert complet.

- Simulateur actuel : https://ctronchon-prog.github.io/Simulateur-economie-France-/
- Son code : https://github.com/ctronchon-prog/Simulateur-economie-France-

## Ce qu'il y a ici

| Dossier ou fichier | Rôle |
|---|---|
| `index.html` | Les cinq pistes côte à côte, ce qui marche, ce qui coince, et les questions à trancher |
| `piste-1-la-france-de/` | Galerie de portraits, la France de chaque candidat en 2032, capsules |
| `piste-2-et-vous/` | Votre foyer, puis un ticket de caisse par candidat |
| `piste-3-le-quinquennat/` | Récit année par année, mode expert dans la marge |
| `piste-4-la-machine/` | L'économie en circuit de flux, rouages réglables en direct |
| `piste-5-les-questions/` | Entrée par les questions, tableau des compromis |
| `atelier.html` | Mode expert commun : changer le programme, economic fiction, comment on l'a construit |
| `commun/moteur.js`, `commun/programmes.js` | Copie conforme du modèle du site actuel (commit 3211b5c, 2 décembre 2026) |
| `commun/resultats.js` | Résultats précalculés (généré, ne pas modifier) |
| `commun/france.js` | Lecture des résultats, phrases de résumé, glossaire, graphiques |
| `commun/proto.js` | Bandeau de navigation entre maquettes (ne fait pas partie des designs) |
| `outils/precalculer.js` | Regénère `commun/resultats.js` |

## Mettre à jour les résultats

Quand le modèle ou un programme change dans le dépôt du simulateur, recopier `js/moteur.js` et `js/programmes.js` dans `commun/`, puis :

```
node outils/precalculer.js
```

Le script lance le moteur pour la référence et chaque programme, calcule les fourchettes (cinq calculs, comme le site actuel) et l'apport de chaque mesure (le programme moins le programme sans cette mesure).

## Mettre en ligne

GitHub Pages : Settings › Pages › Source « Deploy from a branch », branche `main`, dossier `/ (root)`. Les maquettes s'ouvrent aussi en local, en ouvrant `index.html` dans un navigateur.

## Limites des maquettes

- Portraits : emplacements réservés, pas de photos.
- Piste 4 : les flux du circuit sont des ordres de grandeur reconstruits à partir des comptes du modèle.
- Piste 2 : seuils des dixièmes de niveau de vie d'après l'Insee (2023), seuils intermédiaires approchés.
- Programmes saisis par extrapolation, pas des chiffrages officiels.
