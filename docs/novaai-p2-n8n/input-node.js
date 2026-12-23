// Proposed replacement of Demande de Sylvain (offline only).
const b=$input.first().json.body;
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,ks)=>object(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const v3=b?.mode==='actions-v3';
if(!exact(b,v3?['mode','message','requestId','registryRevision','catalogue','schema','memoryVersion','rules']:['message','requestId'])||typeof b.message!=='string'||b.message.trim().length<3||b.message.length>3000||typeof b.requestId!=='string'||!/^[a-zA-Z0-9_-]{16,80}$/.test(b.requestId))throw Error('Demande invalide.');
if(v3){
 const kinds=new Set(),scope=['projet','espace','panorama','point'];
 const PRIV=/https?:\/\/|\bwww\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:sk-|gh[pousr]_)[a-z0-9_-]{20,}|\b[a-f0-9]{32,}\b|\beyJ[a-z0-9_-]{15,}\.[a-z0-9_-]{10,}\.|\b(?:api[_ -]?key|secret|mot de passe|token)\s*[:=]|(?:\+33|0)[1-9](?:[ .-]?\d){8}\b|\b\d{1,4}\s+(?:rue|avenue|boulevard|impasse|chemin|all[ée]e)\b/i;
 if(PRIV.test(b.message)||!(/^[a-f0-9]{64}$/.test(b.registryRevision))||!Array.isArray(b.catalogue)||b.catalogue.length<1||b.catalogue.length>10||JSON.stringify(b).length>24000)throw Error('Catalogue invalide.');
 for(const d of b.catalogue){
  if(!exact(d,['kind','doc','scopes','defaultScope'])||!(/^[a-z][a-z-]{1,39}$/.test(d.kind))||kinds.has(d.kind)||typeof d.doc!=='string'||d.doc.length>250||!Array.isArray(d.scopes)||!d.scopes.length||d.scopes.some(s=>!scope.includes(s))||!['context',...d.scopes].includes(d.defaultScope))throw Error('Catalogue invalide.');kinds.add(d.kind);
 }
 // Closed structural schema subset: no defaults, code, refs or arbitrary schemas.
 const s=b.schema, p=s?.properties;
 const defs=p?.actions?.items?.anyOf;
 if(!exact(s,['type','additionalProperties','properties','required'])||s.type!=='object'||s.additionalProperties!==false||JSON.stringify(s.required)!=='["version","actions"]'||!exact(p,['version','actions'])||JSON.stringify(p.version)!=='{"type":"integer","enum":[1]}'||!exact(p.actions,['type','items'])||p.actions.type!=='array'||!exact(p.actions.items,['anyOf'])||!Array.isArray(defs)||defs.length!==kinds.size)throw Error('Schéma invalide.');
 const validKinds=new Set();
 for(const def of defs){
  const k=def?.properties?.kind?.enum?.[0],d=b.catalogue.find(x=>x.kind===k);
  if(!d||validKinds.has(k)||!exact(def,['type','additionalProperties','properties','required'])||def.type!=='object'||def.additionalProperties!==false||!object(def.properties)||Object.keys(def.properties).length>12||!Array.isArray(def.required)||new Set(def.required).size!==Object.keys(def.properties).length||def.required.length!==Object.keys(def.properties).length||def.required.some(x=>!Object.hasOwn(def.properties,x)))throw Error('Schéma invalide.');
  validKinds.add(k);
  if(!exact(def.properties.kind,['type','enum'])||def.properties.kind.type!=='string'||def.properties.kind.enum.length!==1)throw Error('Type invalide.');
  const c=def.properties.cible?.anyOf;
  if(!exact(def.properties.cible,['anyOf'])||!Array.isArray(c)||c.length!==2||JSON.stringify(c[0])!=='{"type":"null"}'||!exact(c[1],['type','additionalProperties','properties','required'])||c[1].type!=='object'||c[1].additionalProperties!==false||!exact(c[1].properties,['portee','ref'])||JSON.stringify(c[1].required)!=='["portee","ref"]'||!exact(c[1].properties.portee,['type','enum'])||c[1].properties.portee.type!=='string'||JSON.stringify(c[1].properties.portee.enum)!==JSON.stringify(d.scopes)||!exact(c[1].properties.ref,['type','description'])||JSON.stringify(c[1].properties.ref.type)!=='["string","null"]'||typeof c[1].properties.ref.description!=='string'||c[1].properties.ref.description.length>220)throw Error('Cible invalide.');
  for(const [name,field] of Object.entries(def.properties)){
   if(name==='kind'||name==='cible')continue;
   if(!/^[a-z][a-zA-Z]{0,40}$/.test(name)||!object(field)||Object.keys(field).some(x=>!['type','enum','description'].includes(x))||!['boolean','integer','number','string'].includes(field.type)||('description'in field&&(typeof field.description!=='string'||field.description.length>250))||('enum'in field&&(!Array.isArray(field.enum)||!field.enum.length||field.enum.length>30||field.enum.some(v=>typeof v!=='string'||v.length>80))))throw Error('Champ invalide.');
  }
 }
 const mandatory=['SEC-01','SEC-02','SEC-03','SEC-04','SEC-05'];
 if(typeof b.memoryVersion!=='string'||!/^\d{4}-\d{2}-\d{2}\.\d+$/.test(b.memoryVersion)||!Array.isArray(b.rules)||b.rules.length<mandatory.length||b.rules.length>8||new Set(b.rules.map(r=>r?.id)).size!==b.rules.length||mandatory.some(id=>!b.rules.some(r=>r?.id===id&&r.scope==='global'&&r.status==='obligatoire')))throw Error('Mémoire métier invalide.');
 for(const r of b.rules)if(!exact(r,['id','scope','status','hint'])||typeof r.id!=='string'||!/^[A-Z]{2,6}-\d{2}$/.test(r.id)||!['global','scope'].includes(r.scope)||!['obligatoire','préférence'].includes(r.status)||typeof r.hint!=='string'||r.hint.length<3||r.hint.length>220||PRIV.test(r.hint))throw Error('Règle métier invalide.');
 const ruleText=b.rules.map(r=>r.id+' '+r.scope+' '+r.status+' : '+r.hint).join('\n');
 const docs=b.catalogue.map(d=>d.kind+' : '+d.doc+' Cibles:'+d.scopes.join('/')+'; défaut:'+d.defaultScope).join('\n');
 if(docs.length+b.message.length+ruleText.length>3000)throw Error('Demande trop longue.');
}
const q=$getWorkflowStaticData('global'),day=new Date().toISOString().slice(0,10);
if(q.day!==day){q.day=day;q.count=0;q.ids=[];}
if(q.count>=8||(q.ids??[]).includes(b.requestId))throw Error('Limite de test atteinte, ou demande déjà reçue.');
q.count=(q.count??0)+1;q.ids=[...(q.ids??[]),b.requestId].slice(-8);
return [{json:{request:b.message.trim(),...(v3?{mode:'actions-v3',registryRevision:b.registryRevision,catalogue:b.catalogue,schema:b.schema,memoryVersion:b.memoryVersion,rules:b.rules}:{})}}];
