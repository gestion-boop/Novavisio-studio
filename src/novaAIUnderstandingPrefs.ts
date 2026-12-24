type StorageLike=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
const key=(owner:string)=>'nvstudio-novaai-understanding-v1:'+owner;
export function readAutomaticUnderstanding(owner:string,store?:StorageLike):boolean{
 if(!owner)return false;
 try{return (store??localStorage).getItem(key(owner))==='enabled';}catch{return false;}
}
export function writeAutomaticUnderstanding(owner:string,enabled:boolean,store?:StorageLike):void{
 if(!owner)return;
 try{const s=store??localStorage;if(enabled)s.setItem(key(owner),'enabled');else s.removeItem(key(owner));}catch{/* consent remains tab-local if persistence is unavailable */}
}
