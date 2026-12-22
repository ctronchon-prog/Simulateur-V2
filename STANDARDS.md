# Les standards du site

Validés par Clément le 22 décembre 2026. Une modification est gardée si aucun de ces points ne recule.

Lancer tous les contrôles : `node --test tests/*.test.js`

## Qualité

| Standard | Cible | Comment le vérifier |
|---|---|---|
| Parcours testés automatiquement | 4 pages, 8 candidats, ordinateur et téléphone | `tests/parcours.test.js` |
| Résultats fidèles au modèle | Fichiers générés identiques à un nouveau calcul | `tests/donnees.test.js` |
| Aucune erreur à l'écran | 0 erreur, 0 débordement en largeur | `tests/parcours.test.js` |
| Accessibilité | 0 défaut de niveau AA relevé par l'outil axe, tout s'utilise au clavier | axe-core, à lancer à la main ; clavier dans les tests |
| Même chiffre partout | 0 écart d'une page à l'autre | tests |

## Sécurité

| Standard | Cible | Comment le vérifier |
|---|---|---|
| Ni mot de passe, ni clé, ni adresse mail personnelle dans le code et son historique | 0 | Recherche dans `git log --all -p` |
| Adresses et saisies anormales sans effet | 0 page cassée | tests |
| Aucun visiteur signalé à un tiers | 0 service extérieur contacté | tests |
| Code étranger bloqué par le navigateur | Règle (Content-Security-Policy) dans les 4 pages | tests |
| Seules les pages utiles sont publiées | 0 maquette | Liste des fichiers |

## Performance

Téléphone moyen simulé : processeur ralenti 4 fois, 1,6 Mbit/s, 150 ms par aller-retour, fichiers compressés. Valeur du milieu de trois essais.

| Standard | Départ (22 décembre 2026) | Cible |
|---|---|---|
| Chargement complet : accueil, Pour vous, Comparer, Expliquer | 1,8 / 2,3 / 2,4 / 2,7 s | 1,6 / 2,1 / 2,2 / 2,5 s |
| Poids téléchargé, dans le même ordre | 263 / 286 / 320 / 392 Ko | Pas plus |
| Page figée au démarrage | 181 ms au pire | Pas plus |
| Réponse des curseurs de « Comparer » | 8 ms | Pas plus |
