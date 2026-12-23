import {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {useNovaAITestAccount,novaAITestAccessToken,signOutNovaAITest,subscribeNovaAITestDisconnect} from './novaAITestAuth';
import {NovaAIAccount} from './NovaAIAccount';
import {initializeAtelierScope} from './atelierScope';
import './novaAIConversation.css';
const node=document.getElementById('root')!;
const gate=createRoot(node);
let mountedStudio:{mountStudio:()=>void;unmountStudio:()=>void}|null=null,revoked=false,opening=false;
const invalidate=()=>{revoked=true;mountedStudio?.unmountStudio();node.replaceChildren(document.createTextNode('Session propriétaire à vérifier. Atelier fermé.'));location.reload();};
subscribeNovaAITestDisconnect(()=>{if(opening||mountedStudio)invalidate();});
async function check(signal?:AbortSignal){
 const token=await novaAITestAccessToken();
 const r=await fetch('/api/agent/health?novaai-test=1&atelier=1',{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'same-origin',redirect:'error',signal});
 if(!r.ok)throw Error('Atelier réservé au compte propriétaire TEST autorisé.');
 const v=await r.json();if(typeof v.atelierNamespace!=='string'||!/^owner-[a-f0-9]{32}$/.test(v.atelierNamespace))throw Error('Atelier non configuré.');
 return {namespace:v.atelierNamespace as string,allowModel:v.modelAllowed===true};
}
function Gate(){
 const account=useNovaAITestAccount(),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const ctl=useRef<AbortController|null>(null);
 useEffect(()=>()=>{ctl.current?.abort();},[]);
 async function enter(){
  if(account.kind!=='signed-in'||busy)return;
  setBusy(true);setError('');const c=new AbortController();ctl.current=c;
  try{
   const grant=await check(c.signal),ns=grant.namespace;if(c.signal.aborted)return;
   initializeAtelierScope(ns,grant.allowModel);opening=true;gate.unmount();
   mountedStudio=await import('./main');
   if(revoked||(await check()).namespace!==ns){invalidate();return;}
   mountedStudio.mountStudio();
   const recheck=async()=>{try{const current=await check();if(current.namespace!==ns||current.allowModel!==grant.allowModel)invalidate();}catch{invalidate();}};
   window.addEventListener('focus',()=>void recheck());setInterval(()=>void recheck(),30000);
  }catch(e){if(opening){invalidate();return;}if(!c.signal.aborted)setError(e instanceof Error?e.message:'Atelier indisponible.');}
  finally{if(!c.signal.aborted)setBusy(false);}
 }
 return <div style={{maxWidth:560,margin:'12vh auto',padding:24,fontFamily:'system-ui'}}><h1>Atelier NovaAI TEST isolé</h1><p>Nouvel espace local réservé au propriétaire. Aucun brouillon existant n'est lu, migré ni publié. Importe une copie .nvstudio.json après connexion.</p><NovaAIAccount account={account} onDisconnect={()=>void signOutNovaAITest()} disabled={busy}/><button type="button" disabled={busy||account.kind!=='signed-in'} onClick={()=>void enter()}>Ouvrir mon atelier isolé</button>{error&&<p role="alert">{error}</p>}<p>Le TEST normal reste indépendant.</p></div>;
}
gate.render(<Gate/>);
