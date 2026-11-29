# NovaStudio — Prompt de référence Glossy Mioza

Reprendre le style visuel des icônes du projet Le Mioza : boutons ronds glossy, relief doux, liseré fin, pictogramme centré lisible, pas de cercle parasite. Conserver les trois états Normal, Survol, Pressé. Seules les couleurs de fond, contour et pictogramme changent selon le thème du projet. Aucun bleu de survol imposé. PNG HD transparents ou WebP équivalents sans fond carré. Utiliser les pictogrammes adaptés aux actions existantes ; ne jamais changer les liens, actions, destinations ni panoramas. Application volontaire aux anciens projets, choix disponible à la création des nouveaux. Conserver les anciens packs et permettre leur réaffectation. Ne pas écraser un projet publié sans validation.

## Références techniques
- src/glossyThemes.ts : modèle mioza-glossy et applyMiozaGlossy.
- src/glossyIcon.ts : moteur de rendu actuel, à comparer aux véritables PNG Mioza avant validation de fidélité.
- src/main.tsx : rubrique Thèmes Glossy dans Icônes.

## Recette
Comparer les trois états aux PNG originaux Mioza ; tester deux projets aux palettes différentes ; vérifier actions, sauvegarde, rendu public, ancien pack conservé, absence de survol bleu. Ne pas annoncer une reproduction exacte tant que la comparaison n'a pas été faite.

## V7.3 — Uniformité stricte de la barre
Pour les projets utilisant la palette maître, la capsule et le contour visible de chaque bouton de la barre utilisent exactement barStyle.buttonOutline dans le Studio, l’aperçu et le lecteur public. Le contour est opaque, sans filtre ni survol bleu global. Les reflets et les trois images Glossy restent inchangés. Ne pas modifier les autres rubriques déjà validées. Vérifier visuellement les trois états et comparer la valeur CSS du contour à la palette, sur deux projets de couleurs différentes. Les projets hors palette maître gardent leurs réglages historiques.

## V7.4 — Épaisseur et recette publique
Épaisseur du contour Glossy de 0 à 4 px à taille de référence 48 px, par 0,1 px, défaut 0,8 px. La capsule possède son propre réglage. Le PNG généré porte un seul contour ; supprimer toute superposition CSS. Régénérer explicitement les packs après modification. Pour vérifier la branche de test, ouvrir /share.html?t= avec le jeton de la visite publiée sur le domaine de preview Vercel, sans changer les liens publics de production. Vérifier les trois états, 0 px, 0,8 px et 4 px. Ne pas valider le rendu public sans test visuel.

## Validation V7.4.1 — 29 novembre 2026
Recette utilisateur : 7/7 OK (confirmation au premier plan, annulation et suppression sans fermeture, rubrique conservée, épaisseur boutons et capsule, rendu public identique). Référence technique : 70a48282fec089d34c65bea40480e48ad214e473, preview Vercel READY. Confirmation native dialog/showModal : conserver le premier plan et restituer le focus. Module Icônes figé sauf régression. Les prochaines refontes doivent préserver ces comportements. Validation utilisateur, pas une suite automatisée.
