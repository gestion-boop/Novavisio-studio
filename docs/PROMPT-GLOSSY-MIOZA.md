# NovaStudio — Prompt de référence Glossy Mioza

Reprendre le style visuel des icônes du projet Le Mioza : boutons ronds glossy, relief doux, liseré fin, pictogramme centré lisible, pas de cercle parasite. Conserver les trois états Normal, Survol, Pressé. Seules les couleurs de fond, contour et pictogramme changent selon le thème du projet. Aucun bleu de survol imposé. PNG HD transparents ou WebP équivalents sans fond carré. Utiliser les pictogrammes adaptés aux actions existantes ; ne jamais changer les liens, actions, destinations ni panoramas. Application volontaire aux anciens projets, choix disponible à la création des nouveaux. Conserver les anciens packs et permettre leur réaffectation. Ne pas écraser un projet publié sans validation.

## Références techniques
- src/glossyThemes.ts : modèle mioza-glossy et applyMiozaGlossy.
- src/glossyIcon.ts : moteur de rendu actuel, à comparer aux véritables PNG Mioza avant validation de fidélité.
- src/main.tsx : rubrique Thèmes Glossy dans Icônes.

## Recette
Comparer les trois états aux PNG originaux Mioza ; tester deux projets aux palettes différentes ; vérifier actions, sauvegarde, rendu public, ancien pack conservé, absence de survol bleu. Ne pas annoncer une reproduction exacte tant que la comparaison n'a pas été faite.
