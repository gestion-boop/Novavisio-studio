export type LinkPlaybackOptions={linkAutoplay?:boolean;linkMuteMusic?:boolean};

export function validLinkPlayback(value:LinkPlaybackOptions):boolean {
  return [value.linkAutoplay,value.linkMuteMusic].every(v=>v===undefined||typeof v==='boolean');
}

export function isDirectVideoLink(raw:string):boolean {
  try {
    const url=new URL(raw);
    return ['https:','http:'].includes(url.protocol)&&/\.(?:mp4|webm|ogv|m4v)$/i.test(url.pathname);
  } catch {return false;}
}

/** Only players with an explicit autoplay API receive a query parameter. */
export function embeddedPlaybackUrl(raw:string,autoplay?:boolean):string {
  if(autoplay===undefined)return raw;
  try {
    const url=new URL(raw);
    const host=url.hostname;
    const value=autoplay?'1':'0';
    if(['www.youtube.com','youtube.com','www.youtube-nocookie.com'].includes(host)&&url.pathname.startsWith('/embed/')){
      url.searchParams.set('autoplay',value);
    }else if((host==='novavisio-studio.vercel.app'||/^novavisio-studio-[\w-]+-crm-novasphere\.vercel\.app$/.test(host))&&/^\/(?:au-bureau-montage|inaya-b-video|souvenirs-augmentes-presentation)(?:\/index\.html|\/)?$/.test(url.pathname)){
      url.searchParams.set('nvAutoplay',value);
    }else return raw;
    return url.toString();
  } catch {return raw;}
}
