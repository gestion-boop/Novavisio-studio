import {sphereMotion,sphereProjectedRadius,spherePreviewMotion,SPHERE_LOCATOR_YELLOW} from './sphereMotion';
import {createSphereFade} from './sphereFade';
import {validInteractiveEffect,type InteractiveEffect} from './storage';
import {BackSide,CanvasTexture,Group,Mesh,MeshBasicMaterial,ShaderMaterial,SphereGeometry,SRGBColorSpace,Vector3,RepeatWrapping,Scene,PerspectiveCamera,WebGLRenderer,Color} from 'three';
import type {Viewer,events} from '@photo-sphere-viewer/core';
import {MarkersPlugin} from '@photo-sphere-viewer/markers-plugin';

/**
 * Flèches « Sphère » : une vraie boule 3D, placée dans la scène du visualiseur, qui montre le panorama de destination
 * et tourne doucement sur elle-même. Au survol elle grossit légèrement et vient vers le visiteur.
 *
 * Le clic, l'infobulle et l'édition restent gérés par un marqueur HTML transparent de même taille (data.nvSphere) :
 * la sphère est donc purement visuelle, et suit exactement la vie de ces marqueurs (ajout, retrait, fondu, déplacement).
 */
/** rim : couleur du contour lumineux (défaut bleu clair). glow : intensité du contour, 0 à 100 (défaut 7). */
export type SphereData={effect?:InteractiveEffect;size:number;target:string;rim?:string;glow?:number;zoom?:number;bounce?:number;ripple?:number;fill?:string;accent?:string;themeColor?:'button'|'buttonOutline'|'icon'};
const DEFAULT_RIM='#9fe3ff', DEFAULT_GLOW=7;
const DEPTH=7;          // distance de la sphère à la caméra (le panorama est à 10 : elle passe devant)
const DEFAULT_ZOOM=25;  // réglage « Zoom vers nous » (0 à 100) : à 25, grossissement 16 % et approche de 0,9 (comportement historique)
const HOVER_GROW=0.65;  // grossissement apparent au survol pour un zoom de 100
const HOVER_PULL=3.6;   // et approche de la caméra pour un zoom de 100
const SPHERE_ALPHA=0.98; // La destination reste nette dans la goutte ; seuls les reflets évoquent le verre.
const SPIN=0.00035;
/** Au-dessus de tous les calques 3D du lecteur (1000 + zIndex, zIndex ≤ 100 dans NovaStudio). */
const SPHERE_RENDER_ORDER=10_000;     // radians / ms

type Entry={group:Group;ball:Mesh;halo:Mesh;wave:Mesh;waveMat:MeshBasicMaterial;mat:ShaderMaterial;haloMat:MeshBasicMaterial;hover:number;spin:number;key:string;releaseTexture:()=>void};
type TextureLease={promise:Promise<CanvasTexture|null>;users:number};
const textures=new Map<string,TextureLease>();

function acquireTexture(url:string):{promise:Promise<CanvasTexture|null>;release:()=>void}{
  let lease=textures.get(url);
  if(!lease){
  const promise=new Promise<CanvasTexture|null>(resolve=>{
    const img=new Image();img.crossOrigin='anonymous';
    img.onload=()=>{
      try{
        const c=document.createElement('canvas');c.width=512;c.height=256;
        c.getContext('2d')!.drawImage(img,0,0,512,256);
        const t=new CanvasTexture(c);
        t.colorSpace=SRGBColorSpace;t.wrapS=RepeatWrapping;
        // Le shader inverse la longitude pour lire la destination à l’endroit depuis l’extérieur.
        resolve(t);
      }catch{resolve(null);}
    };
    img.onerror=()=>resolve(null);
    img.src=url;
  });
  lease={promise,users:0};textures.set(url,lease);
  }
  const current=lease;current.users++;
  let released=false;
  return {promise:current.promise,release:()=>{
    if(released)return;released=true;
    if(--current.users===0){
      if(textures.get(url)===current)textures.delete(url);
      void current.promise.then(texture=>texture?.dispose());
    }
  }};
}


// Reflets en coordonnées caméra : ils restent sur le verre pendant que la destination tourne.
function waterDropMaterial(){
  return new ShaderMaterial({
    transparent:true,
    uniforms:{panorama:{value:null},hasPanorama:{value:false},spin:{value:0},opacity:{value:SPHERE_ALPHA},fillColor:{value:new Color('#ffffff')},accentColor:{value:new Color('#c2efff')},hasFill:{value:false},hasAccent:{value:false}},
    vertexShader:`
      varying vec2 panoramaUv;
      varying vec3 viewNormal;
      void main(){
        panoramaUv=uv;
        viewNormal=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader:`
      uniform sampler2D panorama;
      uniform bool hasPanorama;
      uniform float spin;
      uniform float opacity;
      uniform vec3 fillColor;
      uniform vec3 accentColor;
      uniform bool hasFill;
      uniform bool hasAccent;
      varying vec2 panoramaUv;
      varying vec3 viewNormal;
      void main(){
        vec3 n=normalize(viewNormal);
        vec3 destination=hasPanorama
          ?texture2D(panorama,vec2(1.0-panoramaUv.x+spin,panoramaUv.y)).rgb
          :vec3(0.13,0.3,0.38);
        float facing=max(n.z,0.0);
        float fresnel=pow(1.0-facing,3.5);
        // Une lentille claire : le panorama garde sa couleur, avec du volume au bord.
        vec3 color=destination*(0.84+0.16*facing);
        if(hasFill)color=mix(color,fillColor,0.18);
        color=mix(color,(hasAccent?accentColor:vec3(0.76,0.94,1.0)),fresnel*0.42);
        // Grande réflexion douce en haut à gauche, point brillant et rappel en bas à droite.
        float soft=pow(max(dot(n,normalize(vec3(-0.4,0.58,0.72))),0.0),18.0);
        float shine=pow(max(dot(n,normalize(vec3(-0.32,0.5,0.81))),0.0),100.0);
        float bounce=pow(max(dot(n,normalize(vec3(0.5,-0.65,0.57))),0.0),45.0);
        color=mix(color,vec3(1.0),min(0.88,soft*0.28+shine*0.78));
        color+=(hasAccent?accentColor:vec3(0.55,0.82,0.9))*bounce*0.24;
        gl_FragColor=vec4(color,opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

/** Commandes de la couche « sphères » rendues à l'appelant (nettoyage + fondu pendant les transitions). */
export type SphereLayerHandle={
  detach:()=>void;
  /** Arme le fondu des sphères pour la prochaine transition enchaînée (durée du fondu du panorama). */
  prepareCrossfade:(durationMs:number)=>void;
  /** Fait réapparaître les sphères en douceur (marqueurs de la nouvelle scène en place). */
  revealSpheres:()=>void;
  /** Désarme le fondu et réaffiche les sphères en douceur. */
  cancelCrossfade:()=>void;
};

/** Branche la couche « sphères » sur un visualiseur. `imageOf(sceneId)` donne l'image du panorama de destination. */
export function attachSphereLayer(viewer:Viewer,imageOf:(sceneId:string)=>string|undefined):SphereLayerHandle{
  const plugin=viewer.getPlugin(MarkersPlugin) as MarkersPlugin;
  const entries=new Map<string,Entry>();
  // Fondu de la couche pendant les transitions enchaînées : les sphères fondent avec l'image
  // sortante au lieu de flotter à pleine opacité sur le mélange puis de sauter à la fin.
  const fade=createSphereFade();
  let lastMarkerIds='';
  const onPanoramaLoaded=()=>fade.panoramaLoaded(performance.now());
  viewer.addEventListener('panorama-loaded',onPanoramaLoaded);
  const geometry=new SphereGeometry(1,44,30);
  let hoverId='',alive=true;
  const themeVars={button:'--nv-button-bg',buttonOutline:'--nv-button-outline',icon:'--nv-icon-color'} as const;
  const rimOf=(data:SphereData)=>{const c=data.themeColor?getComputedStyle(viewer.container).getPropertyValue(themeVars[data.themeColor]).trim():'';return /^#[0-9a-f]{6}$/i.test(c)?c:data.rim??DEFAULT_RIM;};
  const tmp=new Vector3(),forward=new Vector3(),offset=new Vector3();

  const over=(e:Event)=>{const el=(e.target as HTMLElement|null)?.closest?.('.psv-marker');hoverId=el?.id?.replace(/^psv-marker-/,'')??'';};
  const out=()=>{hoverId='';};
  viewer.container.addEventListener('pointerover',over);
  viewer.container.addEventListener('pointerleave',out);

  const remove=(id:string)=>{
    const e=entries.get(id);if(!e)return;
    entries.delete(id);
    try{viewer.renderer.removeObject(e.group);}finally{e.mat.dispose();e.haloMat.dispose();e.waveMat.dispose();e.releaseTexture();}
  };
  const create=(id:string,data:SphereData):Entry=>{
    // transparent:true même à pleine opacité : le panorama du visualiseur est dessiné après les objets opaques et les recouvrirait.
    const mat=waterDropMaterial();
    // Contour extérieur : anneau coloré qui dépasse le bord de la boule, dessiné sous elle (sans test de profondeur).
    const haloMat=new MeshBasicMaterial({color:data.rim??DEFAULT_RIM,transparent:true,opacity:(data.glow??DEFAULT_GLOW)/100,side:BackSide,depthWrite:false,depthTest:false});
    const ball=new Mesh(geometry,mat),halo=new Mesh(geometry,haloMat);
    halo.scale.setScalar(1.09);
    // Les cadres photo / vidéo (calques 3D du lecteur) sont dessinés avec un ordre 1000 + zIndex : la sphère doit passer APRÈS eux, sinon elle disparaît sous la télé.
    ball.renderOrder=SPHERE_RENDER_ORDER;halo.renderOrder=SPHERE_RENDER_ORDER-1;
    const waveMat=new MeshBasicMaterial({transparent:true,opacity:0,side:BackSide,depthWrite:false,depthTest:false});
    const wave=new Mesh(geometry,waveMat);wave.renderOrder=SPHERE_RENDER_ORDER-2;wave.visible=false;
    const group=new Group();group.matrixAutoUpdate=false;group.add(ball,halo,wave);
    viewer.renderer.addObject(group);
    const url=imageOf(data.target);
    const key=url??'';
    const lease=url?acquireTexture(url):undefined;
    if(lease)void lease.promise.then(t=>{if(t&&alive&&entries.get(id)?.group===group){mat.uniforms.panorama.value=t;mat.uniforms.hasPanorama.value=true;viewer.needsUpdate();}});
    const e:Entry={group,ball,halo,wave,waveMat,mat,haloMat,hover:0,spin:0,key,releaseTexture:lease?.release??(()=>{})};
    entries.set(id,e);return e;
  };

  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const tick=({elapsed}:{elapsed:number})=>{
    const dt=Math.min(64,elapsed);
    if(document.hidden)return;
    const markers=plugin.getMarkers().filter(m=>(m.config as {data?:{nvSphere?:SphereData}}).data?.nvSphere);
    const seen=new Set<string>();
    const hpx=viewer.container.clientHeight||600;
    const vfov=((viewer.state as unknown as {vFov:number}).vFov||60)*Math.PI/180;
    const cam=viewer.getPosition(),now=performance.now();
    forward.copy(viewer.state.direction).normalize();
    // Fondu de transition : un changement d'ensemble de marqueurs pendant que la couche est
    // fondue signifie que la nouvelle scène est en place → réapparition (filet de sécurité,
    // en plus de l'appel explicite à la validation de la transition).
    const markerIds=markers.map(m=>m.id).join('|');
    if(markerIds!==lastMarkerIds){lastMarkerIds=markerIds;fade.markersChanged(now);}
    const layerOpacity=fade.opacity(now);
    let needsRender=false;
    for(const m of markers){
      const id=m.id,cfg=m.config as unknown as {position?:{yaw:number;pitch:number};opacity?:number;data:{nvSphere:SphereData}};
      const data=cfg.data.nvSphere;
      if(!cfg.position||typeof cfg.position.yaw!=='number')continue;
      seen.add(id);
      let e=entries.get(id);
      const url=imageOf(data.target);
      if(e&&e.key!==(url??'')){remove(id);e=undefined;}
      if(!e)e=create(id,data);
      e.hover+=((hoverId===id?1:0)-e.hover)*Math.min(1,dt/90);
      const zoom=Math.max(0,Math.min(100,data.zoom??DEFAULT_ZOOM))/100;
      const fx=validInteractiveEffect(data.effect)?data.effect:undefined;const strength=fx&&fx.kind!=='none'&&!reducedMotion.matches?fx.intensity/100:0;
      const phase=fx?(1-Math.cos(now/1000/fx.duration*2*Math.PI+id.charCodeAt(0)))/2:0;
      const grow=fx?.kind==='pulse'||fx?.kind==='bounce'?1+strength*.2*phase:1;
      const motion=sphereMotion(now,id,data.bounce,data.ripple,reducedMotion.matches);
      const diameter=data.size*(1+HOVER_GROW*zoom*e.hover)*grow*motion.grow;
      const dist=DEPTH-HOVER_PULL*zoom*e.hover-motion.pull;
      viewer.dataHelper.sphericalCoordsToVector3(cfg.position,tmp,dist);
      const z=tmp.dot(forward);
      // Ce cisaillement proportionnel à la profondeur conserve le diamètre projeté.
      if(z<=.1){e.group.visible=false;continue;}
      offset.copy(tmp).divideScalar(z).sub(forward);
      const r=sphereProjectedRadius(z,diameter,hpx,vfov),u=offset,n=forward;
      e.group.matrix.set(
        r*(1+u.x*n.x),r*u.x*n.y,r*u.x*n.z,tmp.x,
        r*u.y*n.x,r*(1+u.y*n.y),r*u.y*n.z,tmp.y,
        r*u.z*n.x,r*u.z*n.y,r*(1+u.z*n.z),tmp.z,
        0,0,0,1);
      e.group.matrixWorldNeedsUpdate=true;
      e.spin=(e.spin+dt*SPIN*(1+2.5*e.hover)/(2*Math.PI))%1;
      e.mat.uniforms.spin.value=e.spin;
      const op=Math.max(0,Math.min(1,cfg.opacity??1))*layerOpacity;
      e.group.visible=op>0.01;
      e.mat.uniforms.hasFill.value=!!data.fill;e.mat.uniforms.hasAccent.value=!!data.accent;if(data.fill)e.mat.uniforms.fillColor.value.set(data.fill);if(data.accent)e.mat.uniforms.accentColor.value.set(data.accent);
      e.mat.uniforms.opacity.value=op*SPHERE_ALPHA;e.haloMat.color.set(rimOf(data));
      e.haloMat.opacity=Math.min(1,((data.glow??DEFAULT_GLOW)/100)*op*(1+e.hover));
      e.wave.visible=motion.rippleAlpha>0.005;e.wave.scale.setScalar(motion.rippleSize);
      if(e.wave.visible){e.waveMat.color.set(SPHERE_LOCATOR_YELLOW);e.waveMat.opacity=motion.rippleAlpha*op;}
      if(fx&&strength&&['halo','outline','shine','dot'].includes(fx.kind)){e.haloMat.color.set(fx.color);e.haloMat.opacity=Math.min(1,e.haloMat.opacity+strength*phase);}
      // On ne redessine en continu que si une sphère est dans le champ de vision (batterie).
      const dy=Math.atan2(Math.sin(cfg.position.yaw-cam.yaw),Math.cos(cfg.position.yaw-cam.yaw)),dp=cfg.position.pitch-cam.pitch;
      if(Math.abs(dy)<vfov*2&&Math.abs(dp)<vfov)needsRender=true;
    }
    for(const id of [...entries.keys()])if(!seen.has(id)){remove(id);needsRender=true;}
    // Pendant une rampe du fondu de transition, on continue à redessiner jusqu'à son terme.
    if(fade.animating&&entries.size)needsRender=true;
    if(needsRender)viewer.needsUpdate();
  };
  viewer.addEventListener('before-render',tick);

  return {
    detach(){
      alive=false;viewer.removeEventListener<'before-render',events.BeforeRenderEvent>('before-render',tick);
      viewer.removeEventListener<'panorama-loaded',events.PanoramaLoadedEvent>('panorama-loaded',onPanoramaLoaded);
      viewer.container.removeEventListener('pointerover',over);
      viewer.container.removeEventListener('pointerleave',out);
      for(const id of [...entries.keys()]){try{remove(id);}catch{/* visualiseur déjà détruit */}}
      geometry.dispose();
    },
    prepareCrossfade:(durationMs)=>fade.prepare(durationMs),
    revealSpheres:()=>fade.reveal(performance.now()),
    cancelCrossfade:()=>fade.cancel(performance.now()),
  };
}

/** Aperçu autonome : même géométrie, shader, texture et halo que les sphères de la visite. */
export function mountSpherePreview(host:HTMLElement,read:()=>{size:number;rim?:string;glow?:number;zoom?:number;bounce?:number;ripple?:number;replayAt:number;fill?:string;accent?:string;hover:boolean;pressed:boolean},url?:string):()=>void{
  const geometry=new SphereGeometry(1,44,30);
  const scene=new Scene(),camera=new PerspectiveCamera(40,1,.1,100);camera.position.z=5;
  const renderer=new WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));renderer.setClearColor(0x000000,0);host.appendChild(renderer.domElement);
  const mat=waterDropMaterial(),haloMat=new MeshBasicMaterial({color:DEFAULT_RIM,transparent:true,side:BackSide,depthWrite:false,depthTest:false});
  const waveMat=new MeshBasicMaterial({transparent:true,opacity:0,side:BackSide,depthWrite:false,depthTest:false});
  const group=new Group(),ball=new Mesh(geometry,mat),halo=new Mesh(geometry,haloMat),wave=new Mesh(geometry,waveMat);halo.scale.setScalar(1.09);ball.renderOrder=10;halo.renderOrder=9;wave.renderOrder=8;group.add(ball,halo,wave);scene.add(group);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let alive=true,raf=0,last=0,spin=0,hover=0,w=0,h=0;
  const lease=url?acquireTexture(url):undefined;
  if(lease)void lease.promise.then(t=>{if(alive&&t){mat.uniforms.panorama.value=t;mat.uniforms.hasPanorama.value=true;}});
  function tick(now:number){if(!alive)return;if(document.hidden){last=now;raf=requestAnimationFrame(tick);return;}const dt=Math.min(64,now-(last||now));last=now;const p=read();hover+=((p.hover?1:0)-hover)*Math.min(1,dt/90);const zoom=Math.max(0,Math.min(100,p.zoom??DEFAULT_ZOOM))/100;
    const nw=host.clientWidth||240,nh=host.clientHeight||200;if(nw!==w||nh!==h){w=nw;h=nh;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
    const basePixels=Math.min(p.size*1.35,Math.min(w,h)*.82/(1+HOVER_GROW));const motion=spherePreviewMotion(now-p.replayAt,p.bounce,p.ripple,reduced.matches);const pixels=basePixels*(1+HOVER_GROW*zoom*hover)*(p.pressed?.94:1)*motion.grow;group.position.z=motion.pull;group.scale.setScalar((5-motion.pull)*Math.tan(20*Math.PI/180)*pixels/h);wave.visible=motion.rippleAlpha>.005;wave.scale.setScalar(motion.rippleSize);waveMat.opacity=motion.rippleAlpha;waveMat.color.set(SPHERE_LOCATOR_YELLOW);spin=(spin+dt*SPIN*(1+2.5*hover)/(2*Math.PI))%1;mat.uniforms.spin.value=spin;mat.uniforms.hasFill.value=!!p.fill;mat.uniforms.hasAccent.value=!!p.accent;if(p.fill)mat.uniforms.fillColor.value.set(p.fill);if(p.accent)mat.uniforms.accentColor.value.set(p.accent);haloMat.color.set(p.rim??DEFAULT_RIM);haloMat.opacity=Math.min(1,(p.glow??DEFAULT_GLOW)/100*(1+hover));renderer.render(scene,camera);raf=requestAnimationFrame(tick);}
  raf=requestAnimationFrame(tick);return()=>{alive=false;cancelAnimationFrame(raf);mat.dispose();haloMat.dispose();waveMat.dispose();lease?.release();geometry.dispose();renderer.dispose();renderer.domElement.remove();};
}
