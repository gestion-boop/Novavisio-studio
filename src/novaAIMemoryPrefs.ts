import {safeTechnicalDescription,isMemoryUUID} from '../shared/novaaiMemoryContract.js';
import {assertNovaAIRequestPrivacy} from './novaAIActions';
export const MEMORY_RULES={
 transition:{label:'Transitions',values:{soft:'Douces, sans flash',instant:'Instantanées'}},
 palette:{label:'Palette',values:{project:'Charte propre au projet',bar:'Reprendre les couleurs de la barre'}},
 preview:{label:'Édition / aperçu',values:{match:'Même rendu et même panorama'}},
 cross:{label:'Croix de fermeture',values:{consistent:'Couleurs cohérentes avec la charte'}},
 language:{label:'Langues',values:{'single-dropdown':'Un drapeau, menu de langues vertical'}},
 plan:{label:'Plan',values:{'top-center':'Centré en haut, sous fenêtres'}},
 media:{label:'Médias',values:{compress:'Alléger vignettes/panoramas'}},
 navigation:{label:'Navigation',values:{preserve:'Préserver cadrages et liaisons existants'}},
 buttons:{label:'Pictogrammes',values:{monochrome:'Monochromes selon la charte'}},
 logo:{label:'Logo',values:{'preserve-ratio':'Conserver les proportions'}},
} as const;
export type RuleKey=keyof typeof MEMORY_RULES;
export const FEEDBACK_CATEGORIES={design:'Design',navigation:'Navigation',media:'Médias',editor:'Éditeur',export:'Export',sharing:'Partage',language:'Langues',accessibility:'Accessibilité',performance:'Performance',other:'Autre'} as const;
export const FEEDBACK_SUMMARIES={'unsupported-action':'Action inconnue','missing-control':'Contrôle manquant','incorrect-result':'Résultat incorrect','visual-mismatch':'Rendu différent','workflow-friction':'Étapes trop complexes','quality-issue':'Problème de qualité'} as const;
export const FEEDBACK_RESULTS={implemented:'Implémenté',documented:'Documenté','not-supported':'Hors périmètre',duplicate:'Doublon'} as const;
export function validateTechnicalFeedback(text:string,sensitive:readonly string[]=[]){
 const value=text.trim();if(!value||value.length>500||/[\r\n\u0000-\u001f<>`{}]/.test(value))throw Error('Description technique de 1 à 500 caractères sur une ligne, sans code.');
 assertNovaAIRequestPrivacy(value,sensitive);
 if(!safeTechnicalDescription(value))throw Error('Description technique suspecte. Retire coordonnées, identifiants, code ou secrets.');
 if(/[@]|\b(?:https?|ftp):|(?:^|\s)(?:\/Users\/|\/home\/|~\/|[A-Za-z]:\\)|\b(?:secret|mot de passe|api[-_ ]?key|token|password|credential|bearer)\b|\b(?:Mme|Madame|M\.|Monsieur)\s+\p{L}+|\b\d{7,}\b/iu.test(value))throw Error('Retire les identifiants, coordonnées, chemins, noms clients et secrets.');
 return value;
}
export function memoryRuleLabel(key:string,value:string){const rule=MEMORY_RULES[key as RuleKey];return rule?`${rule.label} : ${(rule.values as Record<string,string>)[value]??'Préférence inconnue'}`:'Préférence inconnue';}
export const projectMemoryScope=(link:unknown):string|null=>isMemoryUUID(link)?link as string:null;

/** Suggest a controlled preference for review, never save it automatically. */
export function suggestMemoryRule(request:string):{key:RuleKey;value:string}|null{const q=request.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
 if(/transition|fondu|flash/.test(q))return {key:'transition',value:/instantane/.test(q)?'instant':'soft'};
 if(/couleur|palette|charte/.test(q))return {key:'palette',value:/barre/.test(q)?'bar':'project'};
 if(/apercu|edition|rendu/.test(q))return {key:'preview',value:'match'};
 if(/croix|fermeture/.test(q))return {key:'cross',value:'consistent'};
 if(/langue|drapeau/.test(q))return {key:'language',value:'single-dropdown'};
 if(/\bplan\b/.test(q))return {key:'plan',value:'top-center'};
 if(/vignette|compression|alleg/.test(q))return {key:'media',value:'compress'};
 if(/liaison|navigation|cadrage/.test(q))return {key:'navigation',value:'preserve'};
 if(/picto|monochrome/.test(q))return {key:'buttons',value:'monochrome'};
 if(/logo|proportion/.test(q))return {key:'logo',value:'preserve-ratio'};
 return null;}
