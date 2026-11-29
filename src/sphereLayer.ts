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
export type SphereData={effect?:InteractiveEffect;size:number;target:string;rim?:string;glow?:number;zoom?:number;fill?:string;accent?:string;themeColor?:'button'|'buttonOutline'|'icon'};
const DEFAULT_RIM='#9fe3ff', DEFAULT_GLOW=7;
const DEPTH=7;          // distance de la sphère à la caméra (le panorama est à 10 : elle passe devant)
const DEFAULT_ZOOM=25;  // réglage « Zoom vers nous » (0 à 100) : à 25, grossissement 16 % et approche de 0,9 (comportement historique)
const HOVER_GROW=0.65;  // grossissement apparent au survol pour un zoom de 100
const HOVER_PULL=3.6;   // et approche de la caméra pour un zoom de 100
const SPHERE_ALPHA=0.98; // La destination reste nette dans la goutte ; seuls les reflets évoquent le verre.
const SPIN=0.00035;     // radians / ms

type Entry={group:Group;ball:Mesh;halo:Mesh;mat:ShaderMaterial;haloMat:MeshBasicMaterial;hover:number;spin:number;key:string;texture?:Promise<CanvasTexture|null>};
const textures=new Map<string,Promise<CanvasTexture|null>>();
// Cache entries may still be referenced by a live sphere; dispose only when no consumer remains.
const refs=new Map<Promise<CanvasTexture|null>,number>();
function releaseTexture(p?:Promise<CanvasTexture|null>){if(!p)return;const n=(refs.get(p)??1)-1;if(n>0){refs.set(p,n);return;}refs.delete(p);if(![...textures.values()].includes(p))void p.then(t=>t?.dispose());}
function retainTexture(p:Promise<CanvasTexture|null>){refs.set(p,(refs.get(p)??0)+1);return p;}
function textureKey(id:string,url?:string){return id+':'+(url?.length??0)+':'+(url?.slice(-96)??'')+':'+(url?.slice(Math.floor((url?.length??0)/2),Math.floor((url?.length??0)/2)+64)??'');}

function loadTexture(url:string,key:string):Promise<CanvasTexture|null>{
  let p=textures.get(key);
  if(p)return p;
  p=new Promise<CanvasTexture|null>(resolve=>{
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
  textures.set(key,p);
  if(textures.size>40){const first=textures.keys().next().value;if(first){const evicted=textures.get(first)!;textures.delete(first);if(!refs.has(evicted))void evicted.then(t=>t?.dispose());}}
  return p;
}

const geometry=new SphereGeometry(1,44,30);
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

/** Branche la couche « sphères » sur un visualiseur. `imageOf(sceneId)` donne l'image du panorama de destination. Retourne la fonction de nettoyage. */
export function attachSphereLayer(viewer:Viewer,imageOf:(sceneId:string)=>string|undefined):()=>void{
  const plugin=viewer.getPlugin(MarkersPlugin) as MarkersPlugin;
  const entries=new Map<string,Entry>();
  let hoverId='',alive=true;
  const themeVars={button:'--nv-button-bg',buttonOutline:'--nv-button-outline',icon:'--nv-icon-color'} as const;
  const rimOf=(data:SphereData)=>{const c=data.themeColor?getComputedStyle(viewer.container).getPropertyValue(themeVars[data.themeColor]).trim():'';return /^#[0-9a-f]{6}$/i.test(c)?c:data.rim??DEFAULT_RIM;};
  const tmp=new Vector3();

  const over=(e:Event)=>{const el=(e.target as HTMLElement|null)?.closest?.('.psv-marker');hoverId=el?.id?.replace(/^psv-marker-/,'')??'';};
  const out=()=>{hoverId='';};
  viewer.container.addEventListener('pointerover',over);
  viewer.container.addEventListener('pointerleave',out);

  const remove=(id:string)=>{
    const e=entries.get(id);if(!e)return;
    viewer.renderer.removeObject(e.group);
    e.mat.dispose();e.haloMat.dispose();releaseTexture(e.texture);entries.delete(id);
  };
  const create=(id:string,data:SphereData):Entry=>{
    // transparent:true même à pleine opacité : le panorama du visualiseur est dessiné après les objets opaques et les recouvrirait.
    const mat=waterDropMaterial();
    // Contour extérieur : anneau coloré qui dépasse le bord de la boule, dessiné sous elle (sans test de profondeur).
    const haloMat=new MeshBasicMaterial({color:data.rim??DEFAULT_RIM,transparent:true,opacity:(data.glow??DEFAULT_GLOW)/100,side:BackSide,depthWrite:false,depthTest:false});
    const ball=new Mesh(geometry,mat),halo=new Mesh(geometry,haloMat);
    halo.scale.setScalar(1.09);
    ball.renderOrder=10;halo.renderOrder=9;
    const group=new Group();group.add(ball,halo);
    viewer.renderer.addObject(group);
    const url=imageOf(data.target);
    const key=textureKey(data.target,url);
    const texture=url?retainTexture(loadTexture(url,key)):undefined;
    if(texture)void texture.then(t=>{if(t&&alive&&entries.get(id)?.group===group){mat.uniforms.panorama.value=t;mat.uniforms.hasPanorama.value=true;viewer.needsUpdate();}});
    const e:Entry={group,ball,halo,mat,haloMat,hover:0,spin:0,key,texture};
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
    const cam=viewer.getPosition();
    let needsRender=false;
    for(const m of markers){
      const id=m.id,cfg=m.config as unknown as {position?:{yaw:number;pitch:number};opacity?:number;data:{nvSphere:SphereData}};
      const data=cfg.data.nvSphere;
      if(!cfg.position||typeof cfg.position.yaw!=='number')continue;
      seen.add(id);
      let e=entries.get(id);
      const url=imageOf(data.target);
      if(e&&e.key!==textureKey(data.target,url)){remove(id);e=undefined;}
      if(!e)e=create(id,data);
      e.hover+=((hoverId===id?1:0)-e.hover)*Math.min(1,dt/90);
      const zoom=Math.max(0,Math.min(100,data.zoom??DEFAULT_ZOOM))/100;
      const fx=validInteractiveEffect(data.effect)?data.effect:undefined;const strength=fx&&fx.kind!=='none'&&!reducedMotion.matches?fx.intensity/100:0;
      const phase=fx?(1-Math.cos(performance.now()/1000/fx.duration*2*Math.PI+id.charCodeAt(0)))/2:0;
      const grow=fx?.kind==='pulse'||fx?.kind==='bounce'?1+strength*.2*phase:1;
      const ang=data.size/hpx*vfov*(1+HOVER_GROW*zoom*e.hover)*grow;
      const dist=DEPTH-HOVER_PULL*zoom*e.hover;
      viewer.dataHelper.sphericalCoordsToVector3(cfg.position,tmp,dist);
      e.group.position.copy(tmp);
      e.group.scale.setScalar(Math.max(0.001,dist*Math.tan(ang/2)));
      e.spin=(e.spin+dt*SPIN*(1+2.5*e.hover)/(2*Math.PI))%1;
      e.mat.uniforms.spin.value=e.spin;
      const op=Math.max(0,Math.min(1,cfg.opacity??1));
      e.group.visible=op>0.01;
      e.mat.uniforms.hasFill.value=!!data.fill;e.mat.uniforms.hasAccent.value=!!data.accent;if(data.fill)e.mat.uniforms.fillColor.value.set(data.fill);if(data.accent)e.mat.uniforms.accentColor.value.set(data.accent);
      e.mat.uniforms.opacity.value=op*SPHERE_ALPHA;e.haloMat.color.set(rimOf(data));
      e.haloMat.opacity=Math.min(1,((data.glow??DEFAULT_GLOW)/100)*op*(1+e.hover));
      if(fx&&strength&&['halo','outline','shine','dot'].includes(fx.kind)){e.haloMat.color.set(fx.color);e.haloMat.opacity=Math.min(1,e.haloMat.opacity+strength*phase);}
      // On ne redessine en continu que si une sphère est dans le champ de vision (batterie).
      const dy=Math.atan2(Math.sin(cfg.position.yaw-cam.yaw),Math.cos(cfg.position.yaw-cam.yaw)),dp=cfg.position.pitch-cam.pitch;
      if(Math.abs(dy)<vfov*2&&Math.abs(dp)<vfov)needsRender=true;
    }
    for(const id of [...entries.keys()])if(!seen.has(id)){remove(id);needsRender=true;}
    if(needsRender)viewer.needsUpdate();
  };
  viewer.addEventListener('before-render',tick);

  return ()=>{
    alive=false;viewer.removeEventListener<'before-render',events.BeforeRenderEvent>('before-render',tick);
    viewer.container.removeEventListener('pointerover',over);
    viewer.container.removeEventListener('pointerleave',out);
    try{for(const id of [...entries.keys()])remove(id);}catch{/* visualiseur déjà détruit */}
  };
}

/** Aperçu autonome : même géométrie, shader, texture et halo que les sphères de la visite. */
export function mountSpherePreview(host:HTMLElement,read:()=>{size:number;rim?:string;glow?:number;zoom?:number;fill?:string;accent?:string;hover:boolean;pressed:boolean},url?:string):()=>void{
  const scene=new Scene(),camera=new PerspectiveCamera(40,1,.1,100);camera.position.z=5;
  const renderer=new WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));renderer.setClearColor(0x000000,0);host.appendChild(renderer.domElement);
  const mat=waterDropMaterial(),haloMat=new MeshBasicMaterial({color:DEFAULT_RIM,transparent:true,side:BackSide,depthWrite:false,depthTest:false});
  const group=new Group(),ball=new Mesh(geometry,mat),halo=new Mesh(geometry,haloMat);halo.scale.setScalar(1.09);ball.renderOrder=10;halo.renderOrder=9;group.add(ball,halo);scene.add(group);
  let alive=true,raf=0,last=0,spin=0,hover=0,w=0,h=0;
  const texture=url?retainTexture(loadTexture(url,textureKey('preview',url))):undefined;
  if(texture)void texture.then(t=>{if(alive&&t){mat.uniforms.panorama.value=t;mat.uniforms.hasPanorama.value=true;}});
  function tick(now:number){if(!alive)return;if(document.hidden){last=now;raf=requestAnimationFrame(tick);return;}const dt=Math.min(64,now-(last||now));last=now;const p=read();hover+=((p.hover?1:0)-hover)*Math.min(1,dt/90);const zoom=Math.max(0,Math.min(100,p.zoom??DEFAULT_ZOOM))/100;
    const nw=host.clientWidth||240,nh=host.clientHeight||200;if(nw!==w||nh!==h){w=nw;h=nh;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
    const basePixels=Math.min(p.size*1.35,Math.min(w,h)*.82/(1+HOVER_GROW));const pixels=basePixels*(1+HOVER_GROW*zoom*hover)*(p.pressed?.94:1);group.scale.setScalar(5*Math.tan(20*Math.PI/180)*pixels/h);spin=(spin+dt*SPIN*(1+2.5*hover)/(2*Math.PI))%1;mat.uniforms.spin.value=spin;mat.uniforms.hasFill.value=!!p.fill;mat.uniforms.hasAccent.value=!!p.accent;if(p.fill)mat.uniforms.fillColor.value.set(p.fill);if(p.accent)mat.uniforms.accentColor.value.set(p.accent);haloMat.color.set(p.rim??DEFAULT_RIM);haloMat.opacity=Math.min(1,(p.glow??DEFAULT_GLOW)/100*(1+hover));renderer.render(scene,camera);raf=requestAnimationFrame(tick);}
  raf=requestAnimationFrame(tick);return()=>{alive=false;cancelAnimationFrame(raf);mat.dispose();haloMat.dispose();releaseTexture(texture);renderer.dispose();renderer.domElement.remove();};
}
