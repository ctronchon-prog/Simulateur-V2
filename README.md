# Le Crash-test des programmes

Version grand public du simulateur de l'économie française : la France que dessinerait, en 2032, le programme économique de chaque candidat à la présidentielle. Le simulateur actuel ne bouge pas : il reste en ligne à son adresse et sert de mode expert complet.

- Simulateur actuel : https://ctronchon-prog.github.io/Simulateur-economie-France-/
- Son code : https://github.com/ctronchon-prog/Simulateur-economie-France-

## Le site

| Page | Rôle |
|---|---|
| `index.html` | La France de… : les dix portraits en grille, puis la fiche 2032 du candidat (quatre chiffres, pourquoi, cinq capsules), avec les miniatures en haut |
| `comparer.html` | Comparer les programmes : question par question, l'échelle en 2032, les trajectoires 2027-2032, le tableau des compromis |
| `pour-vous.html` | Ce que ça change pour vous : le foyer, sa place parmi les Français, un ticket de caisse par candidat |
| `expliquer.html` | Comment expliquer ces résultats : la machine (circuit de flux, rouages et tous les réglages), le conseil des économistes (six écoles, jouées par une IA : ce qu'elles défendent, et les résultats selon elles), comment on l'a construit |
| `labo.html` | Le labo : provoquer une crise, changer un programme, créer le sien et relever un des trois défis |
| `mentions.html` | Mentions légales : éditeur, hébergeur, données. Le nom et l'adresse de contact se remplissent en haut de `commun/page-mentions.js` (`NOM`, `CONTACT`) |

Le nom du site se change à un seul endroit : `NOM_SITE` dans `commun/site.js`.

## Les fichiers communs

| Fichier | Rôle |
|---|---|
| `commun/moteur.js`, `commun/programmes.js` | Modèle du site actuel (commit 3211b5c, 2 décembre 2026) ; `programmes.js` recopié le 10 décembre 2026 avec les programmes Roussel et Arthaud ; `moteur.js` : leviers « salaires du privé », « nationalisation », « SMIC sans allègements », « interdiction des licenciements », « très forte hausse de l'impôt sur les sociétés » et « réaction des marchés » ajoutés le 10 décembre 2026 |
| `commun/resultats.js` | Résultats précalculés pour les huit candidats (généré, ne pas modifier) |
| `commun/france.js` | Lecture des résultats, phrases de résumé, glossaire, graphiques ; verdicts « bon ou mauvais signe pour l'économie » (`SIGNES`, `signe`, `icone`) : le bleu et le rouge gardent le sens (ça monte, ça baisse), l'icône ✓, ✗ ou i donne le verdict |
| `commun/portraits.js`, `commun/portraits/` | Portraits illustrés des candidats : une grande image pour l'accueil et une petite pour les miniatures |
| `polices/` | Polices du site et leurs licences (rien n'est demandé à Google) |
| `commun/site.css`, `commun/site.js` | Styles, en-tête, onglets, pied de page |
| `commun/frise.js` | Frise des candidats sous les onglets (toutes les pages sauf la page de garde) : un seul candidat choisi, partagé par toutes les pages et gardé dans l'adresse (`#melenchon` sur l'accueil, `?c=melenchon` ailleurs) ; l'en-tête se cache quand on descend et revient quand on remonte |
| `commun/page-*.js` | Le script propre à chaque page. Chaque page porte une règle (Content-Security-Policy) qui bloque tout script écrit dans le HTML ou venu d'un autre site : un nouveau service extérieur (statistiques, vidéo) devra y être ajouté |
| `commun/calcul.js` | Passe du moteur aux résultats affichés ; partagé par les précalculs et par les pages qui recalculent en direct |
| `commun/reglages.js` | Les deux réglages du visiteur, gardés pour tout le site s'il coche la case (session de l'onglet) ; le rappel sous la frise est dans `commun/frise.js` |
| `commun/ecoles.js` | Résultats de 2032 selon chacune des six écoles d'économistes (généré, ne pas modifier) |
| `commun/conseil.js` | Le conseil des économistes : textes des six écoles et affichage |
| `commun/foyer.js`, `commun/foyer-mesures.js` | « Pour vous » : impôt, prestations et retraite d'un foyer en 2027, puis ce que chaque mesure des dix programmes lui change, ligne par ligne, avec sa source |
| `commun/foyer-moyennes.js` | Moyennes du modèle utiles à « Pour vous » : prix et économie en 2032 (généré, ne pas modifier) |
| `commun/services.js`, `ecole-hopital.html` | L'école et l'hôpital : chiffres de départ, promesses et sources |
| `commun/euro.js`, `commun/trajet-euro.js` | « Où passe un euro ? » dans « Expliquer » : ce que l'État garde d'un euro, et la comparaison avec le modèle du ministère de l'Économie (`euro.js` généré, ne pas modifier) |
| `commun/machine-mobile.js` | « La machine » dans « Expliquer » : le plan (en hauteur sur téléphone, en largeur sur ordinateur), un acteur à la fois, la visite pas à pas |
| `commun/rouages.js` | Les roues dentées et les personnages de la machine, et leur place ; partagé par le plan et par le film |
| `commun/film-machine.js` | Le film qui explique la machine (1 min 36, sous-titres), dessiné image par image et chargé seulement quand on le regarde. Ses chiffres sont écrits dans le fichier : `tests/donnees.test.js` signale s'ils ne correspondent plus au modèle |
| `commun/film.js` | « Le film des cinq ans » dans « Comparer » |
| `commun/essai.js` | L'essai du visiteur (crises, mesures changées, programme composé), partagé par le labo et la machine. Il reste dans son navigateur |
| `commun/curseurs.js` | Résultats des deux curseurs de la page « Comparer » : 9 lectures × 5 efficacités par candidat (généré, ne pas modifier) |
| `commun/courbes-vivantes.js` | Les deux curseurs, les courbes des dix candidats et leur fourchette complète ; une couleur par candidat (`COULEURS`), sans lien avec les partis |
| `outils/mettre-a-jour.js` | Refait tous les fichiers générés et contrôle les données |
| `outils/version.js` | Écrit le numéro de version des fichiers communs dans les sept pages |
| `outils/mesurer-vitesse.js`, `outils/controler-accessibilite.js` | Mesurent la vitesse et l'accessibilité (voir `STANDARDS.md`) |
| `outils/calibrer-multiplicateur.js` | Regénère `commun/multiplicateur.js` |
| `outils/precalculer.js` | Regénère `commun/resultats.js` |
| `outils/precalculer-curseurs.js` | Regénère `commun/curseurs.js` |
| `outils/precalculer-foyer.js`, `outils/precalculer-euro.js` | Regénèrent `commun/foyer-moyennes.js` et `commun/euro.js` |
| `outils/precalculer-ecoles.js`, `outils/moteur-ecoles.js` | Regénèrent `commun/ecoles.js` : le modèle du site, avec les hypothèses de chaque école |

## Mettre à jour les résultats

Quand le modèle ou un programme change dans le dépôt du simulateur, recopier `js/moteur.js` et `js/programmes.js` dans `commun/`, puis :

```
node outils/mettre-a-jour.js
```

Cette commande refait les six fichiers générés (`multiplicateur.js`, `resultats.js`, `curseurs.js`, `ecoles.js`, `foyer-moyennes.js`, `euro.js`) et contrôle les données. Attention avant de recopier `moteur.js` : les leviers ajoutés ici le 10 décembre 2026 (voir plus haut) seraient perdus s'ils ne sont pas aussi dans le dépôt du simulateur.

`precalculer.js` lance le moteur pour la référence et chaque programme, calcule les fourchettes complètes (135 calculs : 9 lectures de l'économie × 5 efficacités des mesures × 3 parts des hausses de salaires payées par les marges) et l'apport de chaque mesure (le programme moins le programme sans cette mesure). `precalculer-curseurs.js` prépare les deux curseurs de « Comparer ». La machine et le labo font tourner le moteur en direct ; les autres aussi, quand le visiteur change les curseurs ou garde ses réglages pour tout le site.

## Numéro de version

Après chaque changement d'un fichier de `commun/`, et avant de mettre en ligne : `node outils/version.js`. Sans cela, un visiteur déjà venu peut mélanger une nouvelle page et d'anciens scripts pendant 10 minutes. Un test vérifie que c'est fait.

## Tester

```
node --test tests/*.test.js
```

`tests/donnees.test.js` contrôle les données ; `tests/foyer.test.js` contrôle le calcul d'un foyer sur des cas connus ; `tests/parcours.test.js` ouvre les pages dans un navigateur (Playwright, déjà présent dans Claude Code en ligne). Ce que le site doit respecter est écrit dans `STANDARDS.md`.

## Mettre en ligne

GitHub Pages : Settings › Pages › Source « Deploy from a branch », branche `main`, dossier `/ (root)`.

## Limites

- Programmes saisis par extrapolation, pas des chiffrages officiels.
- La machine : les flux du circuit sont des ordres de grandeur reconstruits à partir des comptes du modèle.
- Ce que ça change pour vous : seuils des dixièmes d'après l'Insee (niveaux de vie 2024), seuils intermédiaires approchés ; le modèle donne un écart moyen par dixième.
