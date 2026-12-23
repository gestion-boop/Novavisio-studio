import {useEffect,useSyncExternalStore} from 'react';
import {createClient,type Session,type SupabaseClient} from '@supabase/supabase-js';
import {isolatedTestBuild} from './testEnvironment';

/** Supabase Auth only, separate from cloud.ts (which remains disabled on TEST).
 * A session is scoped by the browser to the TEST origin. We intentionally reuse
 * Supabase's normal storage key on this origin, never read another site's storage. */
const env=import.meta.env;
const rawUrl=env.NEXT_PUBLIC_SUPABASE_URL??env.VITE_SUPABASE_URL;
const key=env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY??env.NEXT_PUBLIC_SUPABASE_ANON_KEY??env.VITE_SUPABASE_PUBLISHABLE_KEY??env.VITE_SUPABASE_ANON_KEY;
const validKey=(v:unknown):v is string=>{
  if(typeof v!=='string'||v.length>4096)return false;
  if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(v))return true;
  try{const p=v.split('.');if(p.length!==3)return false;const raw=p[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(raw.padEnd(Math.ceil(raw.length/4)*4,'='))).role==='anon';}catch{return false;}
};
const url=isolatedTestBuild&&typeof rawUrl==='string'&&/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(rawUrl)&&validKey(key)?rawUrl.replace(/\/$/,''):null;
const STABLE_TEST='https://novavisio-studio-git-test-chatgpt-crm-novasphere.vercel.app/';
const authPaths=new Set(['/auth/v1/token','/auth/v1/user','/auth/v1/logout','/auth/v1/otp','/auth/v1/verify']);
export type NovaAIAccountState={kind:'disabled'|'checking'|'signed-out'|'signed-in';email?:string};
let state:NovaAIAccountState={kind:url?'checking':'disabled'};
let client:Pick<SupabaseClient,'auth'>|null=null;
let startPromise:Promise<void>|null=null;
const subscribers=new Set<()=>void>();
const disconnectListeners=new Set<()=>void>();
export const subscribeNovaAITestDisconnect=(fn:()=>void)=>{disconnectListeners.add(fn);return()=>{disconnectListeners.delete(fn);};};
const announceDisconnect=()=>{for(const fn of disconnectListeners)fn();};
const subscribe=(fn:()=>void)=>{subscribers.add(fn);return()=>{subscribers.delete(fn);};};
const readState=()=>state;
function update(next:NovaAIAccountState){if(next.kind!==state.kind||next.email!==state.email){state=next;for(const fn of subscribers)fn();}}
const bearer=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const validSession=(session:Session|null):session is Session=>!!session&&typeof session.access_token==='string'&&session.access_token.length<=8192&&bearer.test(session.access_token);
let previousOwner:string|undefined;
function fromSession(session:Session|null){
  if(state.kind==='signed-in'&&(!validSession(session)||previousOwner!==session.user?.id))announceDisconnect();
  previousOwner=validSession(session)?session.user?.id:undefined;
  update(validSession(session)?{kind:'signed-in',email:session.user?.email}:{kind:'signed-out'});
}
function auth(){
  if(!url||!validKey(key))throw Error('Connexion au compte NovaStudio TEST non configurée.');
  if(!client){
    const onlyAuthFetch:typeof fetch=(input,init)=>{
      const target=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);
      if(target.origin!==url||!authPaths.has(target.pathname)||target.username||target.password||target.hash)throw Error('Requête hors authentification TEST refusée.');
      return fetch(input,{...init,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
    };
    const made=createClient(url,key,{global:{fetch:onlyAuthFetch},auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    client={auth:made.auth};
    // Callback must not perform an awaited Supabase request (Auth holds a lock).
    client.auth.onAuthStateChange((_event,session)=>fromSession(session));
  }
  return client.auth;
}
export function startNovaAITestAuth(){
  if(!url)return Promise.resolve();
  if(!startPromise)startPromise=Promise.resolve().then(async()=>{
    try{const {data,error}=await auth().getSession();fromSession(error?null:data.session);}catch{update({kind:'signed-out'});}
  });
  return startPromise;
}
export function useNovaAITestAccount(enabled=true){
  const current=useSyncExternalStore(subscribe,readState,readState);
  useEffect(()=>{if(enabled)void startNovaAITestAuth();},[enabled]);
  return current;
}
/** Fresh access token for a protected SAME-ORIGIN API request; Supabase refreshes
 * expired sessions. Identity/owner is verified independently on the server. */
export async function novaAITestAccessToken():Promise<string>{
  await startNovaAITestAuth();
  if(state.kind!=='signed-in')throw Error('Connecte-toi avec ton compte NovaStudio.');
  const {data,error}=await auth().getSession();
  if(error||!validSession(data.session)){fromSession(null);throw Error('Session NovaStudio expirée. Reconnecte-toi.');}
  return data.session.access_token;
}
export async function signInNovaAITest(email:string,password:string){
  const value=email.trim();
  if(!/^\S+@\S+\.\S+$/.test(value)||value.length>254||!password||password.length>1024)throw Error('Renseigne ton adresse NovaStudio et ton mot de passe.');
  const {data,error}=await auth().signInWithPassword({email:value,password});
  if(error||!validSession(data.session))throw Error('Connexion impossible. Vérifie ton adresse et ton mot de passe NovaStudio.');
  fromSession(data.session);
}
export function novaAITestMagicLinkAvailable(){
  return !!url&&typeof location!=='undefined'&&location.origin===new URL(STABLE_TEST).origin&&!location.pathname.endsWith('/atelier.html');
}
export async function sendNovaAITestMagicLink(email:string){
  const value=email.trim();
  if(!novaAITestMagicLinkAvailable()||!/^\S+@\S+\.\S+$/.test(value)||value.length>254)throw Error('Saisis ton adresse NovaStudio sur le lien TEST officiel.');
  const {error}=await auth().signInWithOtp({email:value,options:{shouldCreateUser:false,emailRedirectTo:STABLE_TEST}});
  if(error)throw Error('Impossible de demander le lien de connexion. Réessaie avec ton compte NovaStudio existant.');
}
export async function confirmNovaAITestEmailLink(tokenHash:string,type:string){
  if(!url||!['magiclink','email'].includes(type)||! /^[A-Za-z0-9_-]{10,200}$/.test(tokenHash))throw Error('Lien de connexion TEST incomplet ou invalide.');
  const {data,error}=await auth().verifyOtp({token_hash:tokenHash,type:type as 'email'|'magiclink'});
  if(error||!validSession(data.session))throw Error('Ce lien a expiré, a déjà été utilisé ou ne concerne pas ce compte.');
  fromSession(data.session);
}
export async function signOutNovaAITest(){
  announceDisconnect();update({kind:'signed-out'});
  if(!client)return;
  try{await client.auth.signOut({scope:'local'});}catch{/* Expired/offline: clear only the TEST origin session below. */}
  if(url)try{localStorage.removeItem('sb-'+new URL(url).hostname.split('.')[0]+'-auth-token');}catch{/* storage unavailable */}
  update({kind:'signed-out'});
}
