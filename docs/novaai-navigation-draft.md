# NovaAI TEST — proposition de sphères dans une visite existante

Module pur `src/novaAINavigationDraft.ts`, sans réseau, sans import, intégré au registre P4. Exactement la commande utilisateur « créer des sphères dans toute la visite » et formulations clairement relatives à navigation. Le résultat est une proposition, pas une reconstruction du lieu ni une carte physique.

## Algorithme et limites
- Périmètre Projet complet ou espace actif. Partition des panoramas par espace unique ; hors espaces constitue un groupe distinct. Une scène partagée entre plusieurs espaces reste intacte, même en Projet complet (une modification individuelle explicite est nécessaire). Les liaisons existantes via une scène partagée dans le même groupe servent seulement à éviter des ponts superflus. Ne relie pas deux groupes différents.
- Masqués, vidéos 360° et scènes utilisées comme sources de comparaison laissés intacts, et font obstacle à la chaîne supposée ; aucun saut automatique par-dessus une scène masquée, vidéo ou partagée. Les scènes visibles dans un groupe et les destinations dynamiques résolues fournissent le graphe existant.
- Aucun doublon, aucune suppression, aucun remplacement de point. Si un lien manuel direct n'a aucun trajet de retour, proposer un retour (jamais sur la seule foi d'un lien provisoire/dynamique). Les ponts entre composantes faiblement connexes ne sont suggérés qu'entre voisins de l'ordre stocké du groupe, sans sauter les barrières. Si deux scènes appartiennent à deux plans distincts, ou l'une à plusieurs plans, aucun nouveau pont d'ordre. Même plan n'implique pas une porte commune. Le graphe réel peut donc rester volontairement incomplet.
- Création de vraies sphères au style de la dernière sphère effectivement connue dans ce groupe, sinon style source/stocké via `lastPreviewSphere` existant, sinon couleur liée au thème. Positions provisoires réparties autour du centre, avec séparation angulaire minimale des points existants ; aucune estimation de direction, de façade ou de passage. Aucune vue d'arrivée propre inventée ; la vue existante de destination continue à s'appliquer. Identifiants déterministes sans collision. Maximum 60 panoramas éligibles et 120 sphères ; dépassement ou position occupée = aucun résultat partiel.
- Chaque sphère porte `novaAIProvisional:true`, reconnue par le contrôle P1. Vérifier direction, réciprocité et vue d'arrivée, puis marquer individuellement comme vérifiée. Le plan ou les données physiques ne sont pas interprétés. L'absence de plan ne justifie jamais une certitude de contiguïté.
- Analyse et application pure en mémoire ; ni fichier HTML, ni lien partagé, ni Cloud, ni export. Le test `tests/novaAINavigationDraft.test.ts` vérifie immutabilité du snapshot, références, absence de doublons, scope, contrôle P1, validation projet et idempotence.

## Contrat d’intégration initial (P4 intégré)
```ts
// Import proposeMissingNavigation from './novaAINavigationDraft'.
// Ajouter au Context un lastSphereId optionnel UNIQUEMENT si fourni par
// la dernière sphère de placement du contexte projet/espace actuel.
describe('navigation-draft',{},{
  doc:'Propose des sphères 3D manquantes dans la visite ouverte (provisoires).',
  synonyms:['sphere','navigation','liaison','visite'],
  scopes:['projet','espace'], defaultScope:'context',
  reads:['scenes','spaces','floorPlan','floorPlans'],
  writes:['scenes.*.hotspots'], risk:'R2', model:false, dynamicModel:true
},(p,_a,t,ctx)=>{
  // La cible projet explicite depuis un espace actif doit être refusée :
  // ouvre Projet complet pour demander une analyse complète.
  if(t.scope==='projet' && ctx.spaceId)throw Error('Ouvre Projet complet pour analyser tous les espaces.');
  const result=proposeMissingNavigation(p,{
    spaceId:t.scope==='espace'?t.spaceId:null,
    lastSphereId:ctx.lastSphereId
  });
  // Même sans proposition, afficher le résumé / barrières utiles
  // plutôt que lancer un appel IA. Aucun commit si next===p.
  return {next:result.next,lines:result.lines};
},q=>{
  // q normalisé et préfixe de politesse retiré ; correspondance stricte.
  if(/^(?:cree(?:r|s)?|ajoute(?:r|s)?|genere(?:r|s)?|propose(?:r|s)?) (?:des |les )?spheres?(?: de navigation)?(?: manquantes?)?(?: (?:dans |sur )?(?:toute la visite|tout le projet|l['’]espace actuel))?$/.test(q))
    return {kind:'navigation-draft',...(q.includes('tout le projet')?{cible:{portee:'projet' as const}}:{})};
});
```

**Important :** le registre doit afficher la liste dirigée exhaustive avant/après, pas seulement le nombre. « Appliquer au brouillon » demande la confirmation globale des couples provisoires ; Ctrl+Z restaure le snapshot d'origine. Si les utilisateurs souhaitent n'accepter que certains couples, un écran dédié devra permettre une sélection explicite, sans inférer. L'action reste locale à l'exécution ; le modèle v3 peut proposer le genre et la cible symbolique seulement. Le modèle v2 reste exclu (model:false). Le garde partage/publication P1 reste obligatoire. Aucune publication automatique.
