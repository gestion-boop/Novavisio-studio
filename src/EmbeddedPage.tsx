import {useEffect,useRef} from 'react';

/**
 * Page intégrée (iframe) : plein cadre, sans bandeau d'avertissement.
 * Une page qui joue un son (vidéo avec son) le signale par postMessage({nvSound:true|false}) : la musique de la visite
 * ne se coupe alors que pour ces pages-là (une page d'informations ne la coupe pas).
 */
export function EmbeddedPage({url,title,onSound}:{url:string;title:string;onSound?:(on:boolean)=>void}){
 const frame=useRef<HTMLIFrameElement>(null);
 useEffect(()=>{
  if(!onSound)return;
  const listen=(e:MessageEvent)=>{
   if(e.source!==frame.current?.contentWindow)return;
   const d=e.data as {nvSound?:unknown}|null;
   if(d&&typeof d.nvSound==='boolean')onSound(d.nvSound);
  };
  window.addEventListener('message',listen);
  return ()=>{window.removeEventListener('message',listen);onSound(false);};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[url]);
 return <div className="nv-embedded-page">
 <iframe ref={frame} title={title} src={url} sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox" referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; fullscreen; encrypted-media"/></div>;
}
