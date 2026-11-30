/** Allow the browser/Three.js to restore a lost context without reloading the editor. */
export function watchWebGL(host:HTMLElement,onRestore:()=>void):()=>void{
  let overlay:HTMLDivElement|undefined,timer=0,dead=false;
  const clear=()=>{window.clearTimeout(timer);overlay?.remove();overlay=undefined;};
  const lost=(event:Event)=>{
    if(!(event.target instanceof HTMLCanvasElement))return;
    event.preventDefault();
    clear();
    overlay=document.createElement('div');
    overlay.setAttribute('role','status');
    Object.assign(overlay.style,{position:'absolute',inset:'0',zIndex:'30',display:'grid',placeItems:'center',padding:'24px',textAlign:'center',background:'#071925',color:'#fff'});
    overlay.textContent='Le moteur graphique se reconnecte…';
    host.appendChild(overlay);
    timer=window.setTimeout(()=>{if(overlay)overlay.textContent='Le moteur graphique ne répond plus. Enregistrez votre travail si possible avant de rouvrir la visite.';},12000);
  };
  const restored=(event:Event)=>{
    if(dead||!(event.target instanceof HTMLCanvasElement))return;
    clear();
    requestAnimationFrame(()=>{if(!dead)try{onRestore();}catch{/* Viewer already disposed */}});
  };
  host.addEventListener('webglcontextlost',lost,true);
  host.addEventListener('webglcontextrestored',restored,true);
  return ()=>{dead=true;clear();host.removeEventListener('webglcontextlost',lost,true);host.removeEventListener('webglcontextrestored',restored,true);};
}
