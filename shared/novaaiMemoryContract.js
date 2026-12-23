/** Declarative memory contract; no project data, no model, no side effects. */
export const MEMORY_RULE_VALUES=Object.freeze({
 transition:Object.freeze(['soft','instant']),
 palette:Object.freeze(['project','bar']),
 preview:Object.freeze(['match']),
 cross:Object.freeze(['consistent']),
 language:Object.freeze(['single-dropdown']),
 plan:Object.freeze(['top-center']),
 media:Object.freeze(['compress']),
 navigation:Object.freeze(['preserve']),
 buttons:Object.freeze(['monochrome']),
 logo:Object.freeze(['preserve-ratio']),
});
export const FEEDBACK_CATEGORIES=Object.freeze(['design','navigation','media','editor','export','sharing','language','accessibility','performance','other']);
export const FEEDBACK_SUMMARIES=Object.freeze(['unsupported-action','missing-control','incorrect-result','visual-mismatch','workflow-friction','quality-issue']);
export const FEEDBACK_RESULTS=Object.freeze(['implemented','documented','not-supported','duplicate']);
export const UUID_PATTERN=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ZERO_UUID='00000000-0000-0000-0000-000000000000';
export const isMemoryUUID=v=>typeof v==='string'&&UUID_PATTERN.test(v)&&v.toLowerCase()!==ZERO_UUID;
export const exactObject=(v,ks)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
export const isRule=(key,value)=>typeof key==='string'&&Object.hasOwn(MEMORY_RULE_VALUES,key)&&MEMORY_RULE_VALUES[key].includes(value);
export const isScope=(scope,projectId)=>scope==='global'?projectId===null:scope==='project'&&isMemoryUUID(projectId);
// Deliberately conservative; whitelist a single line of ordinary technical prose.
// Never call this guarantee an exhaustive detector of personal data.
const ALLOWED=/^[\p{L}\p{N} .,:;!?'"()_#%+–—’«»°-]+$/u;
const SUSPICIOUS=[
 /(?:https?|ftp|file|data|javascript)\s*:/iu,
 /www\.|[\p{L}\p{N}_-]+\.(?:fr|com|net|org|io|app|cloud)(?:[^\p{L}\p{N}]|$)/iu,
 /[0-9]{5,}|(?:\+?33|0)[ .()-]*[1-9](?:[ .()-]*[0-9]){8}/u,
 /\b[0-9]{1,4}\s+(?:rue|avenue|boulevard|impasse|chemin|all[ée]e|place|route)\b/iu,
 /(?:^|[^\p{L}\p{N}_])(?:iban|bic|rib|mot de passe|api[ _-]?key|token|secret|num[ée]ro de compte|carte bancaire|s[ée]curit[ée] sociale)(?:[^\p{L}\p{N}_]|$)/iu,
 /(?:^|[^\p{L}\p{N}_])(?:mme|mlle|monsieur|madame|m\.)\s+\p{L}/iu,
 /(?:nom|pr[ée]nom|client|adresse|email|courriel|t[ée]l[ée]phone)\s*:/iu,
 /[a-z0-9_-]{24,}/iu,
 /(?:^|[ .,:;!?])(?:sudo|chmod|curl|wget|powershell|bash)(?:[^\p{L}\p{N}]|$)|(?:^|[ .,:;!?])rm\s+-|(?:eval|function|alert)\s*\(/iu,
];
export function safeTechnicalDescription(value){
 return typeof value==='string'&&value.length>=1&&value.length<=500&&value.trim()===value&&value.normalize('NFC')===value&&
 ALLOWED.test(value)&&!SUSPICIOUS.some(re=>re.test(value));
}
