import {prepareEmbeddedInayaGallery} from './inayaVisit';
import {useEffect,useRef} from 'react';
import {embeddedPlaybackUrl,isDirectVideoLink,type LinkPlaybackOptions} from './linkPlayback';

/** Iframe plein cadre. Les notifications sonores proviennent uniquement de son propre lecteur. */
export function EmbeddedPage({url,title,playback,onSound}:{url:string;title:string;playback?:LinkPlaybackOptions;onSound?:(on:boolean)=>void}){
 const frame=useRef<HTMLIFrameElement>(null);
 const src=embeddedPlaybackUrl(url,playback?.linkAutoplay);
 const native=(playback?.linkAutoplay!==undefined||playback?.linkMuteMusic===true)&&isDirectVideoLink(url);
 const syncVideo=(video:HTMLVideoElement)=>onSound?.(!video.paused&&!video.ended&&!video.muted&&video.volume>0);
 useEffect(()=>{
  if(!onSound)return;
  const listen=(e:MessageEvent)=>{
   if(!frame.current||e.source!==frame.current.contentWindow)return;
   const d=e.data as {nvSound?:unknown}|null;
   if(d&&typeof d.nvSound==='boolean')onSound(d.nvSound);
  };
  window.addEventListener('message',listen);
  return ()=>{window.removeEventListener('message',listen);onSound(false);};
 },[src,native,onSound]);
 return <div className="nv-embedded-page">
 {native?<video key={src} src={src} aria-label={title} controls playsInline autoPlay={playback?.linkAutoplay===true}
    preload="metadata" style={{width:'100%',height:'100%',minHeight:0,objectFit:'contain',background:'#000'}}
    onPlaying={e=>syncVideo(e.currentTarget)} onVolumeChange={e=>syncVideo(e.currentTarget)}
    onPause={()=>onSound?.(false)} onEnded={()=>onSound?.(false)} onError={()=>onSound?.(false)}/>
 :<iframe ref={frame} title={title} src={src} onLoad={event=>prepareEmbeddedInayaGallery(event.currentTarget,src)} sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox" referrerPolicy="strict-origin-when-cross-origin" allow={playback?.linkAutoplay===false?"autoplay 'none'; fullscreen; encrypted-media":"autoplay; fullscreen; encrypted-media"}/>}</div>;
}
