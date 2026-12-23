import {useState} from 'react';
import {Lock} from 'lucide-react';
import {novaAITestMagicLinkAvailable,sendNovaAITestMagicLink,signInNovaAITest,type NovaAIAccountState} from './novaAITestAuth';

/** Sign-in controls deliberately not a nested <form>: NovaAI has its own form. */
export function NovaAIAccount({account,disabled=false,unauthorized=false,onDisconnect}:{account:NovaAIAccountState;disabled?:boolean;unauthorized?:boolean;onDisconnect:()=>void}){
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  async function submit(magic=false){
    if(disabled||busy)return;
    setBusy(true);setError('');setNotice('');
    try{
      if(magic){await sendNovaAITestMagicLink(email);setNotice('Vérifie ta boîte mail. Le lien doit revenir sur NovaStudio TEST ; si la redirection n’est pas autorisée, utilise ton mot de passe.');}
      else await signInNovaAITest(email,password);
    }catch(e){setError(e instanceof Error?e.message:'Connexion impossible.');}
    finally{setPassword('');setBusy(false);}
  }
  return <section className="nv-novaai-account" aria-label="Compte NovaStudio TEST">
    {account.kind==='disabled'?<p>Connexion compte indisponible dans cette version TEST.</p>:account.kind==='checking'?<p role="status">Vérification de ta session NovaStudio…</p>:account.kind==='signed-in'?<div className="nv-novaai-account-connected"><span><Lock size={15}/> {unauthorized?'Compte non autorisé':'Compte NovaStudio connecté'}</span><button type="button" disabled={disabled} onClick={onDisconnect}>{unauthorized?'Utiliser un autre compte':'Déconnecter NovaAI'}</button></div>:<>
      <strong><Lock size={15}/> Connecte ton compte NovaStudio</strong>
      <p>Une seule connexion à TEST, partagée entre NovaAI et les imports. Ton brouillon reste local.</p>
      <label>Adresse e-mail NovaStudio<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();}}} disabled={disabled||busy} /></label>
      <label>Mot de passe NovaStudio<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();void submit();}}} disabled={disabled||busy} /></label>
      <div className="nv-novaai-account-buttons"><button type="button" disabled={disabled||busy||!email.trim()||!password} onClick={()=>void submit()}>{busy?'Connexion…':'Se connecter à NovaStudio'}</button>
      {novaAITestMagicLinkAvailable()&&<button type="button" disabled={disabled||busy||!email.trim()} onClick={()=>void submit(true)}>Recevoir un lien de connexion</button>}</div>
      {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
    </>}
  </section>;
}
