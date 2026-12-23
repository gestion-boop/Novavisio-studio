// Prepend to existing Routage et contexte NovaStudio node. Preserve entire v2 & advice branch.
const dynamicActionInput=$input.first().json;
if(dynamicActionInput.mode==='actions-v3'){
 return [{json:{...dynamicActionInput,mode:'actions-v3',needsClaude:false,design:false}}];
}
