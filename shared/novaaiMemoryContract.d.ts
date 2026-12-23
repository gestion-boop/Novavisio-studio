export const MEMORY_RULE_VALUES: Readonly<{
 transition:readonly ['soft','instant'];
 palette:readonly ['project','bar'];
 preview:readonly ['match'];
 cross:readonly ['consistent'];
 language:readonly ['single-dropdown'];
 plan:readonly ['top-center'];
 media:readonly ['compress'];
 navigation:readonly ['preserve'];
 buttons:readonly ['monochrome'];
 logo:readonly ['preserve-ratio'];
}>;
export type MemoryRuleKey=keyof typeof MEMORY_RULE_VALUES;
export type MemoryRuleValue=(typeof MEMORY_RULE_VALUES)[MemoryRuleKey][number];
export type MemoryScope='global'|'project';
export type MemoryTarget={scope:'global';projectId:null}|{scope:'project';projectId:string};
export type MemoryRule={key:MemoryRuleKey;value:MemoryRuleValue};
export const FEEDBACK_CATEGORIES:readonly ['design','navigation','media','editor','export','sharing','language','accessibility','performance','other'];
export const FEEDBACK_SUMMARIES:readonly ['unsupported-action','missing-control','incorrect-result','visual-mismatch','workflow-friction','quality-issue'];
export const FEEDBACK_RESULTS:readonly ['implemented','documented','not-supported','duplicate'];
export type FeedbackCategory=(typeof FEEDBACK_CATEGORIES)[number];
export type FeedbackSummary=(typeof FEEDBACK_SUMMARIES)[number];
export type FeedbackResult=(typeof FEEDBACK_RESULTS)[number];
export type MemoryTicket={id:string;category:FeedbackCategory;summary:FeedbackSummary;descriptionTechnique:string;createdAt:string;updatedAt:string}&({status:'pending';result:null}|{status:'treated';result:FeedbackResult});
export type MemoryList={configured:true;rules:MemoryRule[];tickets:MemoryTicket[]};
export type MemoryOperation=MemoryTarget&(
 |{op:'list'}
 |{op:'save-rule';key:MemoryRuleKey;value:MemoryRuleValue;confirmed:true}
 |{op:'delete-rule';key:MemoryRuleKey;confirmed:true}
 |{op:'create-ticket';id:string;category:FeedbackCategory;summary:FeedbackSummary;descriptionTechnique:string;confirmed:true}
 |{op:'delete-ticket';id:string;confirmed:true}
 |{op:'treat-ticket';id:string;result:FeedbackResult;confirmed:true}
);
export const UUID_PATTERN:RegExp;
export const ZERO_UUID:string;
export function isMemoryUUID(v:unknown):v is string;
export function exactObject(v:unknown,keys:readonly string[]):v is Record<string,unknown>;
export function isRule(key:unknown,value:unknown):boolean;
export function isScope(scope:unknown,projectId:unknown):boolean;
export function safeTechnicalDescription(value:unknown):value is string;
