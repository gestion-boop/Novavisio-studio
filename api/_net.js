/* Aides communes aux fonctions /api/novagen-* : vérification du compte administrateur et protection contre les adresses privées (SSRF). */
import {lookup} from 'node:dns/promises';
import net from 'node:net';
import http from 'node:http';
import https from 'node:https';
import {Readable} from 'node:stream';
const SB_URL=(process.env.NEXT_PUBLIC_SUPABASE_URL||'').replace(/\/+$/,'');
const SB_KEY=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||'';
const AUTHORIZED_OWNER=process.env.NOVAGEN_DIRECTORY_OWNER_ID||'';

export async function verifyAdmin(req){
  const match=/^Bearer\s+(\S+)$/i.exec(String(req.headers.authorization||'').slice(0,5000));
  if(!match||!SB_URL||!SB_KEY||!AUTHORIZED_OWNER)return false;
  const result=await fetch(SB_URL+'/auth/v1/user',{headers:{Authorization:'Bearer '+match[1],apikey:SB_KEY,accept:'application/json'},signal:AbortSignal.timeout(9000)});
  if(!result.ok)return false;
  const u=await result.json().catch(()=>null);
  return !!u?.id&&u.id===AUTHORIZED_OWNER;
}
export const privateIp=(ip)=>{
  if(net.isIPv6(ip)){const v=ip.toLowerCase();return !/^[23]/.test(v)||/^2001:(?:db8|0|0000):|^2002:/i.test(v);}
  const p=ip.split('.').map(Number);
  return !net.isIPv4(ip)||p[0]===10||p[0]===127||p[0]===0||(p[0]===169&&p[1]===254)||(p[0]===172&&p[1]>=16&&p[1]<=31)||(p[0]===192&&p[1]===168)||(p[0]===100&&p[1]>=64&&p[1]<=127)||p[0]>=224;
};
async function resolvePublic(raw,{allowHttp=false}={}){
  const u=new URL(raw);
  const okScheme=u.protocol==='https:'?(!u.port||u.port==='443'):(allowHttp&&u.protocol==='http:'&&(!u.port||u.port==='80'));
  if(!okScheme||u.username||u.password)throw new Error('Adresse refusée');
  const host=u.hostname.toLowerCase().replace(/\.$/,'');
  if(!host.includes('.')||host==='localhost'||host.endsWith('.local')||host.endsWith('.internal')||net.isIP(host))throw new Error('Adresse refusée');
  const addresses=await lookup(host,{all:true});
  if(!addresses.length||addresses.some(a=>privateIp(a.address)))throw new Error('Adresse refusée');
  return {url:u,address:addresses.find(a=>a.family===4)||addresses[0]};
}
export async function assertPublic(raw, options){
  return (await resolvePublic(raw,options)).url;
}

/** Conserve le nom d’hôte pour TLS mais connecte uniquement l’adresse DNS contrôlée. */
function pinnedGet(target,address,accept,signal){
  return new Promise((resolve,reject)=>{
    const client=target.protocol==='https:'?https:http;
    const req=client.request(target,{
      method:'GET',
      agent:false,
      signal,
      lookup:(_host,options,callback)=>options.all
        ? callback(null,[address])
        : callback(null,address.address,address.family),
      headers:{accept:accept||'*/*','accept-encoding':'identity','user-agent':'NovaStudio/1.0 (aperçu de lien)'},
    },message=>{
      try{
        const status=message.statusCode||502;
        const headers=new Headers();
        for(const [name,value] of Object.entries(message.headers)){
          if(value!==undefined)headers.set(name,Array.isArray(value)?value.join(', '):value);
        }
        const bodyless=status===204||status===205||status===304;
        if(bodyless)message.resume();
        resolve(new Response(bodyless?null:Readable.toWeb(message),{status,headers}));
      }catch(error){message.destroy();reject(error);}
    });
    req.on('error',reject);
    req.end();
  });
}

/** GET suivant au plus 3 redirections, chacune revérifiée. */
export async function safeFetch(url,{accept,timeout=12000,allowHttp=false}={}){
  let current=url,response;
  for(let hop=0;hop<4;hop++){
    const {url:target,address}=await resolvePublic(current,{allowHttp});
    response=await pinnedGet(target,address,accept,AbortSignal.timeout(timeout));
    if(response.status>=300&&response.status<400&&response.headers.get('location')){
      await response.body?.cancel().catch(()=>{});
      current=new URL(response.headers.get('location'),target).href;continue;
    }
    return {response,finalUrl:target.href};
  }
  throw new Error('Trop de redirections');
}
