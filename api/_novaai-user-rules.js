/* Checked-in translations of controlled preference values, never feedback text. */
const RULES={
 transition:{id:'USR-01',topics:['transition','fondu','jour nuit','avant apres','passage'],values:{soft:'Transitions douces, sans flash.',instant:'Transitions instantanées.'}},
 palette:{id:'USR-02',topics:['palette','couleur','charte','barre','picto'],values:{project:'Conserver la charte propre au projet.',bar:'Reprendre les couleurs de la barre lorsque demandé.'}},
 preview:{id:'USR-03',topics:['apercu','edition','effet','rendu','vue'],values:{match:'Même rendu et même panorama en édition et aperçu.'}},
 cross:{id:'USR-04',topics:['croix','fermeture','popup','fenetre'],values:{consistent:'Croix de fermeture cohérentes avec la charte.'}},
 language:{id:'USR-05',topics:['langue','drapeau','traduction'],values:{'single-dropdown':'Afficher un seul drapeau, puis menu vertical.'}},
 plan:{id:'USR-06',topics:['plan','etage'],values:{'top-center':'Plan centré en haut, sous fenêtres.'}},
 media:{id:'USR-07',topics:['media','photo','video','vignette','poids','chargement'],values:{compress:'Alléger les vignettes/panoramas sans sacrifier la lisibilité.'}},
 navigation:{id:'USR-08',topics:['navigation','sphere','liaison','cadrage','vue cible'],values:{preserve:'Préserver cadrages et liaisons existants.'}},
 buttons:{id:'USR-09',topics:['bouton','picto','icone','monochrome'],values:{monochrome:'Pictogrammes monochromes selon la charte.'}},
 logo:{id:'USR-10',topics:['logo','proportion'],values:{'preserve-ratio':'Préserver les proportions du logo.'}},
};
const normalize=v=>v.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
export const USER_RULE_VALUES=Object.fromEntries(Object.entries(RULES).map(([k,r])=>[k,Object.keys(r.values)]));
export function selectUserMemoryRules(message,remembered){
 if(!Array.isArray(remembered)||remembered.length>20)return null;
 const byKey=new Map();
 for(const row of remembered){if(!row||Object.keys(row).length!==3||!['global','project'].includes(row.scope)||!Object.hasOwn(RULES,row.key)||!Object.hasOwn(RULES[row.key].values,row.value))return null;
  const previous=byKey.get(row.key);if(previous?.scope===row.scope)return null;if(!previous||row.scope==='project')byKey.set(row.key,row);}
 const q=normalize(message);
 return [...byKey.values()].map(row=>({row,def:RULES[row.key],score:RULES[row.key].topics.reduce((n,t)=>n+(q.includes(t)?1:0),0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.def.id.localeCompare(b.def.id)).slice(0,3).map(({row,def})=>({id:def.id,scope:row.scope==='project'?'scope':'global',status:'préférence',hint:'Préférence mémorisée, seulement si compatible avec la demande explicite : '+def.values[row.value]}));
}
