/** A new namespace only after server-verified owner auth; never migrate legacy. */
let namespace:string|null=null,modelAllowed=false;
export const atelierRequested=typeof location!=='undefined'&&location.pathname.endsWith('/atelier.html');
export function initializeAtelierScope(value:string,allowModel=false){
 if(!atelierRequested||!/^owner-[a-f0-9]{32}$/.test(value)||namespace!==null)throw Error('Atelier: namespace non valide ou déjà ouvert.');
 namespace=value;modelAllowed=allowModel===true;
}
export function atelierStorageName(base:string){
 if(atelierRequested&&!namespace)throw Error('Atelier: session propriétaire requise avant ouverture du stockage.');
 return namespace?base+':atelier-v1:'+namespace:base;
}

export const atelierModelAllowed=()=>atelierRequested&&modelAllowed;
