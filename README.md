# Les mots de la paracha

Appli web pour apprendre les mots de la Torah et comprendre la paracha sans traduction. Elle s'installe sur un téléphone et marche hors connexion.

- `app.js` : tout le code. `lexique.json` : les mots de la Torah et leur sens français (une ligne par mot, à corriger ici). `lexique2.json` : ceux des Nevim et Ketouvim seulement.
- `sw.js` est généré avec un numéro calculé sur les fichiers. Après une modification à la main, change la fin du nom `A` (appli) ou `D` (textes) en haut de ce fichier pour que les téléphones se mettent à jour.

Texte et analyse : Open Scriptures Hebrew Bible (CC BY 4.0), codex de Leningrad. Dictionnaire de base : Open Scriptures HebrewLexicon (CC BY 4.0). Découpage des aliyot : @hebcal/leyning (BSD-2-Clause). Polices : Noto Serif Hebrew et Instrument Sans (SIL OFL). Sens français : rédigés par Claude.
