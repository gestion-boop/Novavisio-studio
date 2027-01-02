import {BackSide, CanvasTexture, Color, CylinderGeometry, LinearFilter, DoubleSide, Group, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, ShaderMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, Raycaster, Scene as ThreeScene, SphereGeometry, SRGBColorSpace, Vector3, VideoTexture, WebGLRenderer, RepeatWrapping, type Object3D, type Texture, LinearMipmapLinearFilter} from 'three';
import {defaultBarStyle,getFloorPlans,plansByLevel,planLevelLabel,roomNameVisible,type StudioProject,type Scene,type Hotspot,type BottomBarItem} from './storage';
import {galleryEntries} from './gallery';
import {displaySceneName} from './sceneDisplayName';
import {trimIcon} from './iconFit';
import {resolveLink} from './mediaLinks';
import {frameWorldCorners} from './sphericalFrame';
import {getPrefs,effectiveLang,setSound} from './visitorPrefs';
import {ui as uiText,pick,type UiKey} from './i18n';
import {makeVrControlTexture,type VrControlIcon} from './vrInterfaceIcons';
import {layoutColumns,resolveVrGalleryItem,resolveVrPhotosItem,vrMenuOf,VR_SHELL} from './vrMenu';
import {isReturnLink,displayPitch} from './returnLink';
import {setVrMusicPlaying} from './vrAudioBridge';
import {barKind} from './barKind';

/**
 * Mode VR de base (WebXR) pour casque Meta Quest : panorama 360° autour du spectateur, flèches de navigation cliquables
 * avec la manette, barre flottante, galerie de panoramas. Les panoramas sont allégés (4096 px max) pour le casque.
 * Dans le casque : points d'information (texte en pages, ou pages d'un mini-site via /vr.json), photos, vidéos MP4/WebM, galerie de photos de la barre.
 * Les cadres photo/vidéo en perspective dans le panorama ne sont pas encore affichés ; la musique continue de jouer via la page.
 */
// 8192 px = définition maximale des panoramas importés ; un casque dont la limite GPU est plus basse retombe automatiquement dessous (voir maxTex).
export const VR_MAX_TEXTURE=8192;
const SPHERE_R=10,HOTSPOT_R=6;

export async function vrSupported():Promise<boolean>{
  try{
    const xr=(navigator as Navigator&{xr?:{isSessionSupported:(m:string)=>Promise<boolean>}}).xr;
    return !!xr&&await xr.isSessionSupported('immersive-vr');
  }catch{return false;}
}

export type VrOptions={
  getProject:()=>StudioProject;
  startSceneId:string;
  /** Demande le téléchargement d'un panorama pas encore chargé (lien public). */
  ensureScene?:(id:string)=>void;
  previewScenes?:(ids:string[])=>void;
  onSceneChange?:(id:string)=>void;
  /** Afficher une page externe dans l'iframe absolue de la visite 2D après sortie de WebXR. */
  onOpenEmbedded?:(title:string,url:string)=>void;
  onEnd?:(lastSceneId:string)=>void;
};

type Clickable=Object3D&{userData:{onSelect?:()=>void;hoverScale?:number;baseScale?:number}};

const wait=(ms:number)=>new Promise(r=>setTimeout(r,ms));

/** Charge une image en la réduisant dès le décodage (évite de décoder une image géante en entier). */
async function loadReduced(src:string,maxWidth:number):Promise<HTMLCanvasElement>{
  const blob=await (await fetch(src)).blob();
  let bitmap:ImageBitmap|HTMLImageElement;
  try{
    const probe=await createImageBitmap(blob);
    const needs=probe.width>maxWidth;
    if(!needs){bitmap=probe;}
    else{
      probe.close();
      bitmap=await createImageBitmap(blob,{resizeWidth:maxWidth,resizeQuality:'high'});
    }
  }catch{
    const url=URL.createObjectURL(blob);
    bitmap=await new Promise<HTMLImageElement>((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ko(new Error('image'));i.src=url;});
    URL.revokeObjectURL(url);
  }
  const w0='width' in bitmap?bitmap.width:0,h0='height' in bitmap?bitmap.height:0;
  const scale=Math.min(1,maxWidth/Math.max(1,w0));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(w0*scale));canvas.height=Math.max(1,Math.round(h0*scale));
  canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);
  if('close' in bitmap)bitmap.close();
  return canvas;
}

/** Texte toujours contenu dans sa zone : réduit la police, puis ajoute une ellipse si nécessaire. */
function fitCanvasLabel(ctx:CanvasRenderingContext2D,label:string,maxWidth:number,maxSize:number,minSize:number):string{
  const clean=(label||'').replace(/\s+/g,' ').trim();
  let font=maxSize;
  ctx.font='bold '+font+'px sans-serif';
  while(font>minSize&&ctx.measureText(clean).width>maxWidth){
    font-=2;ctx.font='bold '+font+'px sans-serif';
  }
  let result=clean;
  while(result.length>2&&ctx.measureText(result).width>maxWidth){
    result=result.slice(0,-2).trimEnd()+'…';
  }
  return result;
}
function roundRect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
  c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
}
/** Facteur de définition des textures de panneaux : le casque a une résolution élevée, un panneau 1×1 px par pixel paraîtrait flou. */
const TEX_Q=2;
function canvasTexture(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void):CanvasTexture{
  const k=document.createElement('canvas');k.width=Math.round(w*TEX_Q);k.height=Math.round(h*TEX_Q);
  const c=k.getContext('2d')!;
  c.scale(TEX_Q,TEX_Q);            // on dessine toujours en coordonnées « logiques » w × h
  draw(c);
  const t=new CanvasTexture(k);t.colorSpace=SRGBColorSpace;t.anisotropy=16;t.generateMipmaps=true;t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;return t;
}
function loadImage(src:string):Promise<HTMLImageElement|null>{
  return new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src;});
}
function wrapText(c:CanvasRenderingContext2D,text:string,maxW:number):string[]{
  const out:string[]=[];
  for(const para of text.split('\n')){
    let line='';
    for(const word of para.split(' ')){
      const test=line?line+' '+word:word;
      if(c.measureText(test).width>maxW&&line){out.push(line);line=word;}else line=test;
    }
    out.push(line);
  }
  return out;
}
const GLYPH:Record<string,string>={home:'⌂',info:'i',calendar:'▦',map:'⌖',phone:'☎',web:'⊕',arrow:'➜',menu:'☰',star:'★',utensils:'✂',images:'▣',grid:'▦',wrench:'🔧'};

export async function startVr(opts:VrOptions):Promise<()=>void>{
  const xr=(navigator as Navigator&{xr:{requestSession:(m:string,o?:object)=>Promise<any>}}).xr;
  // Doit être appelé tout de suite (geste de l'utilisateur), avant tout chargement.
  const session=await xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor','hand-tracking']});

  const canvas=document.createElement('canvas');
  const renderer=new WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.xr.enabled=true;
  renderer.setPixelRatio(1);
  // Netteté dans le casque : tampon d'image plus grand (avant le début de la session) et pas de dégradé de définition sur les bords.
  try{renderer.xr.setFramebufferScaleFactor(1.25);}catch{/* non pris en charge */}
  const maxTex=Math.min(VR_MAX_TEXTURE,renderer.capabilities.maxTextureSize);
  await renderer.xr.setSession(session);
  try{renderer.xr.setFoveation(.35);}catch{/* non pris en charge */}

  const scene=new ThreeScene();scene.background=new Color(0x000000);
  const camera=new PerspectiveCamera(70,1,0.05,50);
  const root=new Group();scene.add(root);          // panorama + flèches (alignés sur la direction du regard)
  const ui=new Group();scene.add(ui);              // barre / galerie / texte (devant le visage)
  const clickables:Clickable[]=[];
  const disposables:{dispose:()=>void}[]=[];

  // ---- sphère panoramique ------------------------------------------------------------------------------------
  const sphereMat=new MeshBasicMaterial({color:0x000000,side:DoubleSide,depthTest:false,depthWrite:false});
  const sphere=new Mesh(new SphereGeometry(SPHERE_R,64,32,-Math.PI/2,Math.PI*2,0,Math.PI).scale(-1,1,1),sphereMat);
  sphere.renderOrder=0;root.add(sphere);
  disposables.push(sphereMat,sphere.geometry);
  let panoTexture:Texture|null=null;

  const hotspotGroup=new Group();root.add(hotspotGroup);
  let currentId=opts.startSceneId;
  let busy=false;
  let ended=false;
  let alignPending=true;
  let alignYaw=0;
  let fade=1,fadeTarget=1;

  const project=()=>opts.getProject();
  /** Texte du casque dans la langue choisie par le visiteur (repli : français). */
  const vlang=()=>effectiveLang(getPrefs(),project().languages??['fr']);
  const tt=(key:UiKey,vars?:Record<string,string|number>)=>uiText(key,vlang(),vars);
  const sceneOf=(id:string):Scene|undefined=>project().scenes.find(s=>s.id===id);

  const headForward=():{x:number;y:number;z:number;phi:number}=>{
    const cam=renderer.xr.getCamera();
    const p=new Vector3(),d=new Vector3();
    cam.getWorldPosition(p);cam.getWorldDirection(d);
    return {x:p.x,y:p.y,z:p.z,phi:Math.atan2(d.x,d.z)};
  };
  /** Place le panorama de sorte que la vue d'arrivée (yaw) se trouve devant le visage actuel. */
  // Hauteur du regard réglée dans le projet (négative = panorama plus bas, pour retrouver une hauteur réaliste).
  const eyeOffset=()=>Math.max(-1,Math.min(.5,project().vrEyeOffset??0));
  const alignToHead=(yaw:number)=>{const h=headForward();root.position.set(h.x,h.y+eyeOffset(),h.z);root.rotation.y=yaw+h.phi;};

  const getIconUrl=(id?:string)=>id?project().icons?.find(i=>i.id===id)?.dataUrl:undefined;
  const pictoGold=():string=>{
    const bar=project().barStyle;
    if(vrMenuOf(project()).themed&&bar?.icon&&/^#[0-9a-f]{6}$/i.test(bar.icon))return bar.icon;
    return '#f3bb37';
  };
  // Les logos Cloud peuvent arriver après le chargement des panoramas.
  const currentIconSignature=()=>[...(project().icons??[]).map(i=>i.id+':'+(i.dataUrl??'')),...(project().bottomBar??[]).map(i=>i.id+':'+(i.iconId??''))].join('|');
  let iconSignature=currentIconSignature();
  let refreshBusy=false;
  /** Cadre photo/vidéo incrusté (TV) : affiché DANS le panorama, déformé sur la sphère comme dans la visite. Un clic ouvre la version en grand. */
  const makeFrame=async(h:Hotspot):Promise<Mesh|null>=>{
    const corners=frameWorldCorners(h);
    if(!corners||corners.length!==4)return null;
    const isVideo=h.type==='video';
    const src=isVideo?(h.videoDataUrl||h.videoUrl):h.imageDataUrl;
    if(!src)return null;
    let tex:Texture;let video:HTMLVideoElement|null=null;
    if(isVideo){
      const el=document.createElement('video');
      el.src=src;el.crossOrigin='anonymous';el.loop=h.videoLoop!==false;el.muted=true;el.playsInline=true;el.setAttribute('playsinline','');el.preload='auto';
      void el.play().catch(()=>{/* lecture relancée par le casque au premier geste */});
      const vt=new VideoTexture(el);vt.minFilter=LinearFilter;tex=vt;video=el;
    }else{
      const canvas=await loadReduced(src,1024).catch(()=>null);
      if(!canvas)return null;
      tex=new CanvasTexture(canvas);
    }
    tex.colorSpace=SRGBColorSpace;
    // Maillage 12×12 : chaque sommet est pris sur la sphère (direction interpolée puis normalisée) -> image sans cisaillement.
    const dirOf=(c:{yaw:number;pitch:number})=>new Vector3(-Math.cos(c.pitch)*Math.sin(c.yaw),Math.sin(c.pitch),Math.cos(c.pitch)*Math.cos(c.yaw)).normalize();
    const [tl,tr,br,bl]=corners.map(dirOf);
    const N=12,pos:number[]=[],uv:number[]=[],idx:number[]=[];
    for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
      const u=i/N,v=j/N;
      const top=tl.clone().lerp(tr,u),bottom=bl.clone().lerp(br,u);
      // Même surface que le panorama : le cadre est collé à l'écran de la télé, sans décalage quand la tête bouge.
      const d=top.lerp(bottom,v).normalize().multiplyScalar(SPHERE_R-.05);
      pos.push(d.x,d.y,d.z);uv.push(u,1-v);
    }
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const a=j*(N+1)+i,b=a+1,c=a+(N+1),d=c+1;
      idx.push(a,c,b,b,c,d);
    }
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
    geo.setIndex(idx);
    const mat=new MeshBasicMaterial({map:tex,depthTest:false,depthWrite:false,side:DoubleSide});
    const mesh=new Mesh(geo,mat);
    mesh.renderOrder=0.5;
    mesh.userData={isFrame:true,video,baseScale:1,hoverScale:1,onSelect:()=>{
      // Même ouverture que l'icône : la photo ou la vidéo s'affiche en grand dans le casque.
      const live=sceneOf(currentId)?.hotspots.find(p=>p.id===h.id)??h;
      if(live.type==='image'){void showPhoto(live);return;}
      const direct=live.videoDataUrl||live.videoUrl||video?.currentSrc||video?.src;
      if(direct)void showVideoPanel(direct,pick(live.title,live.titleTranslations,vlang())||tt('videoTitle'));
    }};
    return mesh;
  };
  const makeHotspot=async(h:Hotspot,all:readonly Hotspot[]=[]):Promise<Mesh|null>=>{
    const back=isReturnLink(h),k=back?.8:1,shownPitch=displayPitch(h,all); // flèche retour : plus petite et descendue si proche d'une flèche avant
    if((h.type==='image'||h.type==='video')&&h.mediaDisplay!=='popup'){const f=await makeFrame(h);if(f)return f;}
    if(h.type!=='navigation'&&h.type!=='information'&&h.type!=='lien'&&h.type!=='image'&&h.type!=='video')return null;
    if(h.type==='navigation'&&!h.target)return null;
    const iconUrl=getIconUrl(h.iconId);
    const img=iconUrl?await loadImage(iconUrl):null;
    if(h.type==='navigation'&&h.sphere&&h.target){
      const radius=k*Math.max(.14,Math.min(.24,(h.iconSize??48)/90*.21));
      const gold=pictoGold();
      const hitRadius=Math.max(.18,radius*1.44);
      const mesh=new Mesh(new SphereGeometry(hitRadius,16,12),new MeshBasicMaterial({transparent:true,opacity:0,depthTest:false,depthWrite:false}));
      const pos=new Vector3(-Math.cos(shownPitch)*Math.sin(h.yaw),Math.sin(shownPitch),Math.cos(shownPitch)*Math.cos(h.yaw)).multiplyScalar(HOTSPOT_R);
      mesh.position.copy(pos);mesh.renderOrder=2;
      // Shader 3D "bulle / goutte d'eau opaque" : rotation interne douce, courbure sphérique, anneau TIR, ménisque Fresnel et reflets vitreux.
      const dropMat=new ShaderMaterial({
        transparent:true,depthTest:false,depthWrite:false,
        uniforms:{
          panorama:{value:null as Texture|null},
          hasPanorama:{value:false},
          rimColor:{value:new Color(gold)},
          spin:{value:0},
          hover:{value:0},
          pressed:{value:0},
          opacity:{value:1.0},
        },
        vertexShader:`
          varying vec2 vUv;
          varying vec3 vViewNormal;
          varying vec3 vViewDir;
          void main(){
            vUv=uv;
            vec4 mvPos=modelViewMatrix*vec4(position,1.0);
            vViewNormal=normalize(normalMatrix*normal);
            vViewDir=normalize(-mvPos.xyz);
            gl_Position=projectionMatrix*mvPos;
          }`,
        fragmentShader:`
          uniform sampler2D panorama;
          uniform bool hasPanorama;
          uniform vec3 rimColor;
          uniform float spin;
          uniform float hover;
          uniform float pressed;
          uniform float opacity;
          varying vec2 vUv;
          varying vec3 vViewNormal;
          varying vec3 vViewDir;
          void main(){
            vec3 n=normalize(vViewNormal);
            vec3 v=normalize(vViewDir);
            float facing=clamp(dot(n,v),0.0,1.0);
            vec2 lensUv=vec2(1.0-vUv.x+spin,vUv.y)+n.xy*vec2(-0.055,0.055)*(1.0-facing);
            lensUv.y=clamp(lensUv.y,0.002,0.998);
            vec3 innerColor=hasPanorama
              ?texture2D(panorama,lensUv).rgb
              :mix(rimColor*0.20+vec3(0.05,0.12,0.19),rimColor*0.88,pow(facing,0.62));
            // Courbure 3D prononcée + anneau de réflexion interne totale (effet rond / goutte d'eau opaque).
            float sphereDepth=0.36+0.68*pow(facing,0.54);
            float tirRing=exp(-pow((facing-0.28)/0.14,2.0));
            vec3 color=innerColor*sphereDepth*(1.0-0.34*tirRing);
            // Ménisque Fresnel léger de goutte d'eau teinté par le jaune des pictos
            float fresnel=pow(1.0-facing,2.7);
            vec3 meniscus=mix(vec3(0.92,0.96,1.0),rimColor,0.65);
            color=mix(color,meniscus,clamp(fresnel*(0.65+0.25*hover),0.0,0.88));
            // Reflets spéculaires vitreux (croissant haut gauche + point brillant + caustique interne bas droite)
            vec3 light1=normalize(vec3(-0.38,0.56,0.73));
            float h1=max(dot(n,light1),0.0);
            float softDome=pow(h1,8.0)*0.26;
            float crispSpot=smoothstep(0.84,0.96,h1)*0.34+pow(h1,100.0)*0.94;
            float bounce=pow(max(dot(n,normalize(vec3(0.45,-0.66,0.60))),0.0),12.0);
            color=mix(color,vec3(1.0),min(0.95,softDome+crispSpot));
            color+=(vec3(0.55,0.85,1.0)*0.18+rimColor*0.28)*bounce;
            color*=(1.0+0.12*hover-0.28*pressed);
            gl_FragColor=vec4(color,opacity);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const visual=new Mesh(new SphereGeometry(radius,96,64),dropMat);
      visual.renderOrder=2;mesh.add(visual);
      // Liseré jaune fin et net autour de la sphère, strictement de la même couleur que les cercles et le contour des cases pièces.
      const rimOpacity=1.0;
      const outline=new Mesh(new SphereGeometry(radius*1.055,64,40),new MeshBasicMaterial({color:new Color(gold),side:BackSide,transparent:true,opacity:rimOpacity,toneMapped:false,depthTest:false,depthWrite:false}));
      outline.renderOrder=1;visual.add(outline);
      // Libellé horizontal sous la sphère (PlaneGeometry) : bordure jaune identique au liseré de la sphère.
      const destination=sceneOf(h.target);
      const destinationName=destination?pick(destination.name,destination.nameTranslations,vlang()):'';
      let labelMesh:Mesh|null=null;
      const baseLabelW=.56,baseLabelH=.132;
      if(destinationName){
        const labelTexture=canvasTexture(1024,240,ctx=>{
          const text=fitCanvasLabel(ctx,destinationName,876,94,46);
          const textW=ctx.measureText(text).width;
          const boxW=Math.min(996,Math.max(380,Math.ceil(textW+136)));
          const x0=(1024-boxW)/2;
          roundRect(ctx,x0,14,boxW,212,102);ctx.fillStyle='rgba(17,19,23,.95)';ctx.fill();
          ctx.lineWidth=10;ctx.strokeStyle=gold;ctx.stroke();
          ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.textBaseline='middle';
          ctx.fillText(text,512,124);
        });
        labelMesh=new Mesh(
          new PlaneGeometry(1,1),
          new MeshBasicMaterial({map:labelTexture,transparent:true,depthTest:false,depthWrite:false,side:DoubleSide}),
        );
        labelMesh.scale.set(baseLabelW,baseLabelH,1);
        labelMesh.position.set(0,-(radius+.075+baseLabelH*.5),radius*.12);
        labelMesh.renderOrder=3;
        mesh.add(labelMesh);
      }
      // Le collider reste fixe à 6 m ; la bulle et son libellé avancent strictement dans l'axe (+Z) vers les yeux au survol.
      mesh.userData={baseScale:1,hoverScale:1,spin:true,visualSphere:visual,rimOutline:outline,rimOpacity,
        labelMesh,baseLabelW,baseLabelH,sphereRadius:radius,
        onSelect:()=>void goTo(h.target,h)};
      const loadSphere=async()=>{
        for(let attempt=0;attempt<30&&!ended;attempt++){
          const url=sceneOf(h.target)?.dataUrl;
          if(url){
            try{
              const pano=await loadReduced(url,2048);
              if(ended||!mesh.parent)return;
              // Couleurs riches dans la bulle de verre pour rester nettes face aux murs clairs.
              const vivid=document.createElement('canvas');vivid.width=pano.width;vivid.height=pano.height;
              const vividCtx=vivid.getContext('2d');
              if(vividCtx){vividCtx.filter='saturate(1.65) contrast(1.10)';vividCtx.drawImage(pano,0,0);}
              const texture=new CanvasTexture(vividCtx?vivid:pano);texture.colorSpace=SRGBColorSpace;texture.wrapS=RepeatWrapping;
              dropMat.uniforms.panorama.value=texture;
              dropMat.uniforms.hasPanorama.value=true;
              dropMat.needsUpdate=true;
              return;
            }catch{}
          }
          await wait(450);
        }
      };
      void loadSphere();
      return mesh;
    }
    const tex=canvasTexture(256,256,c=>{
      if(img){c.drawImage(img,0,0,256,256);return;}
      c.fillStyle='rgba(20,20,24,.72)';c.beginPath();c.arc(128,128,120,0,Math.PI*2);c.fill();
      c.lineWidth=10;c.strokeStyle='#ffffff';c.stroke();
      c.strokeStyle='#ffffff';c.lineWidth=22;c.lineCap='round';c.lineJoin='round';
      if(back){c.font='bold 150px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('↩',128,130);}
      else if(h.type==='navigation'){c.beginPath();c.moveTo(88,148);c.lineTo(128,100);c.lineTo(168,148);c.stroke();}
      else {c.font='bold 144px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(h.type==='information'?'i':h.type==='lien'?'↗':h.type==='video'?'▶':'▣',128,130);}
    });
    const size=k*Math.min(.32,Math.max(.14,(h.iconSize??28)/48*.20));
    const mesh=new Mesh(new PlaneGeometry(size,size),new MeshBasicMaterial({map:tex,transparent:true,depthTest:false,depthWrite:false,side:DoubleSide}));
    mesh.renderOrder=1;
    const pos=new Vector3(-Math.cos(shownPitch)*Math.sin(h.yaw),Math.sin(shownPitch),Math.cos(shownPitch)*Math.cos(h.yaw)).multiplyScalar(HOTSPOT_R);
    mesh.position.copy(pos);
    mesh.userData={baseScale:1,hoverScale:1,onSelect:()=>{
      if(h.type==='navigation')void goTo(h.target,h);
      else {
        // Toujours lire la dernière version du point : les médias Cloud peuvent
        // finir de charger après la création des icônes WebXR.
        const live=sceneOf(currentId)?.hotspots.find(p=>p.id===h.id)??h;
        if(live.type==='information'){
          const detail=(live.text||'').trim();
          const body=infoText(live);
          if(!body&&(live.imageDataUrl||live.imageUrl)){void showPhoto(live);return;}
          const url=live.url||((body.match(/https?:\/\/[^\s]+/i)||[])[0]);
          if(body){showInfo(pick(live.title,live.titleTranslations,vlang())||tt('infoTitle'),body,url);return;}
          if(url){void showWebContent(pick(live.title,live.titleTranslations,vlang())||tt('infoTitle'),url,'');return;}
          showText(pick(live.title,live.titleTranslations,vlang())||tt('infoTitle'),detail||tt('noInfo'));
          return;
        }
        if(live.type==='image'){void showPhoto(live);return;}
        if(live.type==='lien'){
          const body=infoText(live);
          if(body)showInfo(pick(live.title,live.titleTranslations,vlang())||tt('linkTitle'),body,live.url);
          else void showWebContent(pick(live.title,live.titleTranslations,vlang())||tt('linkTitle'),live.url||'','');
          return;
        }
        if(live.type==='video'){
          const direct=live.videoDataUrl||live.videoUrl;
          if(direct)void showVideoPanel(direct,pick(live.title,live.titleTranslations,vlang())||tt('videoTitle'));
          else setNotice(tt('videoClassic'));
          return;
        }
      }
    }};
    return mesh;
  };

  const disposeNode=(node:Object3D)=>{
    for(const sub of [...node.children])disposeNode(sub);
    const m=node as Mesh;
    const mat=m.material as (MeshBasicMaterial|ShaderMaterial|undefined);
    if(mat&&'uniforms' in mat&&mat.uniforms?.panorama?.value)(mat.uniforms.panorama.value as Texture).dispose();
    const basic=mat as MeshBasicMaterial|undefined;
    const states=m.userData.vrIconStates as {normal?:Texture|null;hover?:Texture|null;pressed?:Texture|null}|undefined;
    for(const texture of [states?.normal,states?.hover,states?.pressed])if(texture&&texture!==basic?.map)texture.dispose();
    basic?.map?.dispose();mat?.dispose();m.geometry?.dispose();
    const vid=m.userData.video as HTMLVideoElement|null|undefined;
    if(vid){try{vid.pause();vid.removeAttribute('src');vid.load();}catch{/* déjà arrêtée */}}
  };
  const clearGroup=(g:Group)=>{
    for(const child of [...g.children]){
      g.remove(child);
      disposeNode(child);
      const idx=clickables.indexOf(child as Clickable);if(idx>=0)clickables.splice(idx,1);
    }
  };

  const showScene=async(id:string,via?:Hotspot):Promise<boolean>=>{
    const target=sceneOf(id);
    if(!target)return false;
    opts.ensureScene?.(id);
    // Panorama pas encore téléchargé (lien public) : on attend un peu.
    for(let i=0;i<120&&!ended&&!sceneOf(id)?.dataUrl;i++)await wait(250);
    if(ended)return false;
    const src=sceneOf(id)?.dataUrl;
    if(!src)return false;
    let canvasImg:HTMLCanvasElement;
    try{canvasImg=await loadReduced(src,maxTex);}catch{return false;}
    if(ended)return false;
    const tex=new CanvasTexture(canvasImg);tex.colorSpace=SRGBColorSpace;
    tex.generateMipmaps=false;tex.minFilter=LinearFilter;
    const previous=panoTexture;
    sphereMat.map=tex;sphereMat.color.setScalar(1);sphereMat.needsUpdate=true;
    panoTexture=tex;previous?.dispose();
    currentId=id;
    // Orientation d'arrivée : vue propre à la flèche utilisée, sinon celle du panorama.
    alignYaw=via?.arrivalYaw??target.arrivalYaw??0;
    alignPending=true;
    clearGroup(hotspotGroup);
    const latest=sceneOf(id)??target;
    opts.previewScenes?.(latest.hotspots.filter(h=>h.type==='navigation'&&!!h.target).map(h=>h.target));
    for(const h of latest.hotspots){
      if(ended)return false;
      if(h.type==='image'&&h.pdf&&!h.imageDataUrl&&!h.imageUrl)continue;
      const m=await makeHotspot(h,latest.hotspots);
      if(ended){if(m)disposeNode(m);return false;}
      if(m){hotspotGroup.add(m);clickables.push(m as Clickable);}
    }
    opts.onSceneChange?.(id);
    return true;
  };

  async function goTo(id:string,via?:Hotspot){
    if(busy||ended||id===currentId&&!via)return;
    busy=true;closePanels();
    fadeTarget=0;await wait(180);
    const ok=await showScene(id,via);
    // Arrivée sur le nouveau panorama : l'interface jaune (galerie, plan) se ferme.
    closePanels();
    fadeTarget=1;
    busy=false;
    if(!ok)setNotice(tt('unavailable'));
    else{
      renderRoomHeader();
      remoteTarget=null;remoteEngagedInWorld=false;
      // Arrivée sur le nouveau panorama : l'interface jaune se ferme entièrement (A/B la rouvre).
      if(referenceMode){
        referenceMode=false;panelAnchor=null;updateVrPalette();
        vrInterfaceGroup.position.set(0,0,0);vrInterfaceGroup.quaternion.identity();
        barGroup.position.set(0,0,0);barGroup.quaternion.identity();
        panelGroup.position.set(0,0,0);panelGroup.quaternion.identity();
      }
      clearGroup(barGroup);clearGroup(vrShellGroup);clearGroup(panelGroup);
    }
  }

  // ---- panneaux flottants (barre, galerie, texte) ----------------------------------------------------------
  // Le nouveau design ne s'active QUE dans le casque par A ou B.
  let referenceMode=false;
  const theme=project().barStyle;
  const barDefaults=defaultBarStyle();
  let panelBg=theme?.background??barDefaults.background,
    panelLine=theme?.outline??barDefaults.outline,
    btnBg=theme?.button??barDefaults.button,
    btnLine=theme?.buttonOutline??barDefaults.buttonOutline,
    iconColor=theme?.icon??barDefaults.icon;
  const updateVrPalette=()=>{
    const gold=pictoGold();
    panelBg=referenceMode?'rgba(37,38,42,.87)':theme?.background??barDefaults.background;
    panelLine=referenceMode?gold:theme?.outline??barDefaults.outline;
    btnBg=referenceMode?'#1c1d20':theme?.button??barDefaults.button;
    btnLine=referenceMode?gold:theme?.buttonOutline??barDefaults.buttonOutline;
    iconColor=referenceMode?gold:theme?.icon??barDefaults.icon;
  };
  // Les commandes gauche/droite et le contenu central sont dans LE MÊME
  // repère spatial. Déplacer le groupe parent déplace l'ensemble sans décalage.
  const vrInterfaceGroup=new Group();ui.add(vrInterfaceGroup);
  const vrShellGroup=new Group();vrInterfaceGroup.add(vrShellGroup);
  const barGroup=new Group();vrInterfaceGroup.add(barGroup);
  const panelGroup=new Group();vrInterfaceGroup.add(panelGroup);
  // En-tête nom + superficie indépendant, ancré à deux mètres du casque.
  const headerGroup=new Group();ui.add(headerGroup);
  const noticeGroup=new Group();ui.add(noticeGroup);

  const addPlane=(parent:Group,w:number,h:number,tex:Texture,order:number,x:number,y:number,z=0):Mesh=>{
    const m=new Mesh(new PlaneGeometry(w,h),new MeshBasicMaterial({map:tex,transparent:true,depthTest:false,depthWrite:false,side:DoubleSide}));
    m.renderOrder=order;m.position.set(x,y,z);parent.add(m);return m;
  };
  const backdrop=(w:number,h:number)=>canvasTexture(Math.round(w*600),Math.round(h*600),c=>{
    roundRect(c,6,6,Math.round(w*600)-12,Math.round(h*600)-12,36);
    c.fillStyle=panelBg;c.fill();c.lineWidth=8;c.strokeStyle=panelLine;c.stroke();
  });
  // Icônes de la barre Quest : mêmes boutons ronds que la visite NovaStudio.
  // Les PNG personnalisés conservent leur charte, mais leurs angles carrés
  // sont masqués par une découpe circulaire dans la texture WebXR.
  const barCircleTexture=async(iconSrc:string|undefined,glyph:string,zoom=100):Promise<CanvasTexture>=>{
    // Même recadrage transparent que la visite 360 classique.
    const trimmed=iconSrc&&project().barIconTrim===true?await trimIcon(iconSrc):iconSrc;
    const img=trimmed?await loadImage(trimmed):null;
    return canvasTexture(320,320,c=>{
      const cx=160,cy=160,r=151;
      c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);
      c.fillStyle=btnBg;c.fill();
      c.save();
      c.beginPath();c.arc(cx,cy,r-6,0,Math.PI*2);c.clip();
      if(img){
        // Respecte les proportions du vrai logo NovaStudio et son zoom défini
        // dans l'éditeur, plutôt que de le forcer dans une image carrée.
        const factor=Math.max(1,Math.min(2.5,zoom/100));
        const scale=Math.min(268/img.width,268/img.height)*factor;
        const w=img.width*scale,h=img.height*scale;
        c.drawImage(img,(320-w)/2,(320-h)/2,w,h);
      }else{
        c.fillStyle=iconColor;
        c.font='bold 168px sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.fillText(glyph,cx,cy+6);
      }
      c.restore();
      c.beginPath();c.arc(cx,cy,r-4,0,Math.PI*2);
      c.lineWidth=7;c.strokeStyle=btnLine;c.stroke();
    });
  };
  const addButton=(parent:Group,w:number,h:number,tex:Texture,x:number,y:number,onSelect:()=>void,order=4)=>{
    const m=addPlane(parent,w,h,tex,order,x,y,0.002) as unknown as Clickable;
    // Les boutons restent géométriquement fixes : le rayon du contrôleur ne
    // peut plus les faire grossir/rétrécir et provoquer un scintillement.
    m.userData={baseScale:1,hoverScale:1,onSelect};clickables.push(m);return m;
  };

  const placeInFront=(g:Group,distance:number,drop:number)=>{
    const h=headForward();
    // direction avant (phi mesuré depuis +z) : avant = (sin phi, cos phi)
    g.position.set(h.x+Math.sin(h.phi)*distance,h.y-drop,h.z+Math.cos(h.phi)*distance);
    g.lookAt(h.x,h.y-drop+drop*.6,h.z);
  };

  let barPlacedPhi=0;
  // Panneau du haut : à 4 m, désormais moins haut (1,12 m au-dessus du regard).
  // En coordonnées locales du casque, il suit aussi la rotation / inclinaison.
  const headerCameraPosition=new Vector3();
  const headerCameraRotation=new Quaternion();
  const headerTargetPosition=new Vector3();
  // Le bandeau reste éloigné mais descend d'environ 60 cm dans le champ visuel.
  const headerOffset=new Vector3(0,.98,-4);
  const syncRoomHeaderPose=(instant=false)=>{
    const xrCamera=renderer.xr.getCamera();
    xrCamera.updateMatrixWorld(true);
    xrCamera.getWorldPosition(headerCameraPosition);
    xrCamera.getWorldQuaternion(headerCameraRotation);
    headerTargetPosition.copy(headerOffset).applyQuaternion(headerCameraRotation).add(headerCameraPosition);
    const smooth=instant?1:.13;
    headerGroup.position.lerp(headerTargetPosition,smooth);
    headerGroup.quaternion.slerp(headerCameraRotation,smooth);
  };
  const renderRoomHeader=()=>{
    clearGroup(headerGroup);
    const room=sceneOf(currentId);
    // Rectangle du nom de la pièce désactivé pour ce panorama ou ce dossier (réglage « casque »).
    if(room&&!roomNameVisible(project(),room,'vr'))return;
    const name=room?pick(room.name,room.nameTranslations,vlang()):project().name;
    const area=room?.surfaceM2!==undefined?room.surfaceM2.toLocaleString('fr-FR',{maximumFractionDigits:2})+' m²':'';
    const gold=pictoGold();
    const measure=document.createElement('canvas').getContext('2d');
    let title=name,areaText=area,titleW=340,areaW=0;
    if(measure){
      title=fitCanvasLabel(measure,name,800,66,38);
      titleW=measure.measureText(title).width;
      if(area){
        areaText=fitCanvasLabel(measure,area,240,54,34);
        areaW=measure.measureText(areaText).width;
      }
    }
    const gap=area?56:0;
    const contentW=titleW+(area?gap+areaW:0);
    const canvasW=Math.min(1160,Math.max(420,Math.ceil(contentW+140)));
    const canvasH=160;
    const tex=canvasTexture(canvasW,canvasH,ctx=>{
      // Barre compacte noire avec liseré et écriture jaune (charte Immosphera / VR), texte centré.
      roundRect(ctx,6,6,canvasW-12,canvasH-12,74);
      ctx.fillStyle='#111317';ctx.fill();
      ctx.lineWidth=8;ctx.strokeStyle=gold;ctx.stroke();
      ctx.textBaseline='middle';
      const cy=canvasH/2+2;
      if(!area){
        ctx.fillStyle=gold;ctx.textAlign='center';
        ctx.fillText(fitCanvasLabel(ctx,name,canvasW-110,66,38),canvasW/2,cy);
      }else{
        const startX=(canvasW-contentW)/2;
        ctx.fillStyle=gold;ctx.textAlign='left';
        fitCanvasLabel(ctx,title,titleW+8,66,38);
        ctx.fillText(title,startX,cy);
        ctx.fillStyle='rgba(243,187,55,.45)';
        ctx.fillRect(Math.round(startX+titleW+gap/2-1.5),36,3,canvasH-72);
        ctx.fillStyle='#ffe3a1';ctx.textAlign='left';
        fitCanvasLabel(ctx,areaText,areaW+8,54,34);
        ctx.fillText(areaText,startX+titleW+gap,cy);
      }
    });
    // Largeur réduite adaptée au texte (distance inchangée à 2 m en haut).
    addPlane(headerGroup,canvasW/1400*1.04,.122,tex,6,0,0);
    syncRoomHeaderPose(true);
  };
  const buildBar=async()=>{
    // Le casque démarre sans barre. A/B ouvre ou ferme l'unique bloc VR.
    if(!referenceMode){
      clearGroup(barGroup);clearGroup(vrShellGroup);
      vrInterfaceGroup.position.set(0,0,0);vrInterfaceGroup.quaternion.identity();
      barGroup.position.set(0,0,0);barGroup.quaternion.identity();
      return;
    }
    if(referenceMode){
    clearGroup(barGroup);clearGroup(vrShellGroup);
    barGroup.position.set(0,0,0);barGroup.quaternion.identity();
    const menu=vrMenuOf(project());
    const grid=layoutColumns(menu.left,menu.right);
    // Couleurs du cadre et des boutons : jaune actuel, ou thème de la barre du bas si l'option est cochée.
    const hexOk=(c?:string)=>!!c&&/^#[0-9a-f]{6}$/i.test(c);
    const themed=!!menu.themed&&hexOk(theme?.button)&&hexOk(theme?.icon);
    const gold=pictoGold();
    const ctrlColors=themed?{button:theme.button,icon:theme.icon}:undefined;
    const shellFill=themed&&hexOk(theme.background)?theme.background+'e6':'rgba(30,31,35,.79)';
    const shellLine=themed&&hexOk(theme.outline)?theme.outline:gold;
    const labelBg=themed?theme.button:'#1c1d20',labelLine=themed?theme.icon:gold,labelInk=themed?theme.icon:'#ffffff';
    // Une plaque commune (fond + bord fin) soude les trois colonnes,
    // au lieu de les laisser flotter à des profondeurs indépendantes.
    addPlane(vrShellGroup,VR_SHELL.w,VR_SHELL.h,canvasTexture(1200,650,ctx=>{
      roundRect(ctx,7,7,1186,636,54);
      ctx.fillStyle=shellFill;ctx.fill();
      ctx.lineWidth=7;ctx.strokeStyle=shellLine;ctx.stroke();
    }),3,0,0,-.03);
    const button=(x:number,y:number,icon:VrControlIcon,onSelect:()=>void)=>{
      const normal=makeVrControlTexture(icon,'normal',ctrlColors);
      const hover=makeVrControlTexture(icon,'hover',ctrlColors);
      const pressed=makeVrControlTexture(icon,'pressed',ctrlColors);
      const mesh=addButton(barGroup,.114,.114,normal,x,y,onSelect,9);
      mesh.userData.vrIconStates={normal,hover,pressed,pressedUntil:0};
      mesh.userData.referenceUi=true;
      return mesh;
    };
    const floorLabel=(label:string)=>canvasTexture(280,180,ctx=>{
      roundRect(ctx,8,8,264,164,36);ctx.fillStyle=labelBg;ctx.fill();
      ctx.strokeStyle=labelLine;ctx.lineWidth=7;ctx.stroke();
      ctx.fillStyle=labelInk;ctx.font='bold 56px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(label,140,90);
    });
    const scenes=project().scenes.filter(scene=>!scene.excluded);
    const sceneIndex=Math.max(0,scenes.findIndex(scene=>scene.id===currentId));
    const galleryAction=resolveVrGalleryItem(project());
    const photosAction=resolveVrPhotosItem(project());
    const plan=project().bottomBar.find(item=>item.type==='plan');
    const planAction={id:'vr-menu-plan',title:getFloorPlans(project())[0]?.name||'Plans',type:'plan'} as BottomBarItem;
    // Colonnes configurables (onglet « Vue casque » de l'éditeur) : mêmes marges au cadre, même écart, lignes alignées.
    // Pictogramme d'après le rôle du bouton (photo, carte, téléphone…), comme dans l'éditeur.
    const iconOfItem=(item:BottomBarItem):VrControlIcon=>{
      const kind=barKind(item);
      if(kind==='photos'||item.type==='photos')return 'photos';
      if(kind==='map'||item.type==='plan')return 'plan';
      if(kind==='phone'||kind==='web'||item.type==='lien')return 'link';
      if(kind==='info'||kind==='menu'||item.type==='information')return 'info';
      return 'gallery';
    };
    const toggleSound=()=>{
      // "undecided" est traité comme éteint : le premier clic démarre la musique.
      // play() doit être appelé dans cet événement XR avant toute opération await.
      const enable=getPrefs().sound!=='on';
      setSound(enable?'on':'off');
      const playback=setVrMusicPlaying(enable);
      void playback.then(status=>{
        if(!enable)return;
        if(status==='no-source')setNotice('Aucune musique configurée pour cette pièce');
        else if(status==='paused')setNotice('Musique momentanément suspendue');
        else if(status==='blocked'||status==='unavailable')setNotice('Lecture audio indisponible : vérifier le son du casque');
      });
      void buildBar();
    };
    // La croix referme le menu VR, sans forcer la sortie du casque.
    const closeMenu=()=>{
      referenceMode=false;
      remoteTarget=null;
      remoteEngagedInWorld=false;
      panelAnchor=null;
      vrInterfaceGroup.position.set(0,0,0);vrInterfaceGroup.quaternion.identity();
      barGroup.position.set(0,0,0);barGroup.quaternion.identity();
      panelGroup.position.set(0,0,0);panelGroup.quaternion.identity();
      updateVrPalette();
      closePanels();
      clearGroup(barGroup);
      clearGroup(vrShellGroup);
      barGroup.visible=false;
      vrShellGroup.visible=false;
    };
    const labelForId=(id:string):string=>{
      switch(id){
        case 'gallery':return 'Panoramas';
        case 'photos':return 'Photos';
        case 'up':return 'Précédent';
        case 'down':return 'Suivant';
        case 'home':return 'Accueil';
        case 'sound':return getPrefs().sound==='on'?'Couper le son':'Activer le son';
        case 'plan':return 'Plan';
        case 'help':return 'Aide';
        case 'exit':return 'Fermer';
      }
      if(id.startsWith('bar:')){
        const item=project().bottomBar.find(b=>b.id===id.slice(4));
        if(item)return pick(item.title,item.titleTranslations,vlang())||'Action';
      }
      return '';
    };
    const togglePanel=(key:string,open:()=>void)=>{
      if(activePanelKey===key){closePanels();return;}
      open();
      activePanelKey=key;
    };
    const actionOf=(id:string):{icon:VrControlIcon;run:()=>void} | null=>{
      switch(id){
        case 'gallery':return {icon:'gallery',run:()=>togglePanel('gallery',()=>{void showGallery(galleryAction);})};
        case 'photos':return {icon:'photos',run:()=>togglePanel('photos',()=>{
          const resolved=resolveVrPhotosItem(project());
          if(resolved?.url&&!(resolved.photos?.length))void showWebContent(pick(resolved.title,resolved.titleTranslations,vlang())||'Photos',resolved.url,'');
          else void showPhotoGallery(resolved??photosAction??{id:'vr-photos',title:'Photos',type:'photos',photos:[],target:'',text:'',url:''});
        })};
        case 'up':return {icon:'up',run:()=>{const target=scenes[Math.max(0,sceneIndex-1)];if(target)void goTo(target.id);}};
        case 'down':return {icon:'down',run:()=>{const target=scenes[Math.min(scenes.length-1,sceneIndex+1)];if(target)void goTo(target.id);}};
        case 'home':return {icon:'home',run:()=>{if(scenes[0])void goTo(scenes[0].id);}};
        case 'sound':return {icon:getPrefs().sound==='on'?'sound':'mute',run:toggleSound};
        // Plan ≠ galerie. Prend le floorPlan enregistré, même sans bouton 2D.
        case 'plan':return {icon:'plan',run:()=>togglePanel('plan',()=>{void showFloorPlan(plan??planAction);})};
        case 'help':return {icon:'help',run:()=>togglePanel('help',()=>showText('Navigation VR',
          '1re gâchette utilisée : manette laser prioritaire (jaune + embout bleu). L’autre manette devient télécommande agent immobilier (joystick + gâchette sans prendre le contrôle). A/B ou X/Y : ouvrir/fermer.'))};
        case 'exit':return {icon:'exit',run:closeMenu};
      }
      if(id.startsWith('bar:')){
        const item=project().bottomBar.find(b=>b.id===id.slice(4));
        if(item)return {icon:iconOfItem(item),run:()=>togglePanel('bar:'+item.id,()=>onBarItem(item))};
      }
      return null;
    };
    for(const slot of [...grid.left,...grid.right]){
      if(slot.id==='counter'){addPlane(barGroup,.13,.076,floorLabel((sceneIndex+1)+' / '+scenes.length),8,slot.x,slot.y);continue;}
      const action=actionOf(slot.id);
      if(!action)continue;
      const mesh=button(slot.x,slot.y,action.icon,action.run);
      mesh.userData.vrTooltip=labelForId(slot.id);
      mesh.userData.vrSide=slot.x<0?'left':'right';
      // Seul le raccourci « Lien » avec une icône personnalisée (ex. logo Immosphera) affiche son image ;
      // tous les autres boutons restent plats, comme avant.
      const barItem=slot.id.startsWith('bar:')?project().bottomBar.find(b=>b.id===slot.id.slice(4)):undefined;
      const iconOf=(id?:string)=>id?project().icons?.find(i=>i.id===id)?.dataUrl:undefined;
      const normalSrc=iconOf(barItem?.iconId);
      if(barItem&&barItem.type==='lien'&&normalSrc){
        void (async()=>{
          const glyph=GLYPH[barItem.builtinIcon??'info']??'i',zoom=barItem.iconZoom??100;
          const normal=await barCircleTexture(normalSrc,glyph,zoom);
          const hoverSrc=iconOf(barItem.hoverIconId),pressedSrc=iconOf(barItem.pressedIconId);
          const hover=hoverSrc?await barCircleTexture(hoverSrc,glyph,zoom):null;
          const pressed=pressedSrc?await barCircleTexture(pressedSrc,glyph,zoom):null;
          const mat=(mesh as unknown as Mesh).material as MeshBasicMaterial;
          if(ended||!mesh.parent){normal.dispose();hover?.dispose();pressed?.dispose();return;}
          const old=mesh.userData.vrIconStates as {normal?:Texture|null;hover?:Texture|null;pressed?:Texture|null};
          for(const t of [old?.normal,old?.hover,old?.pressed])t?.dispose();
          mesh.userData.vrIconStates={normal,hover,pressed,pressedUntil:0};
          mat.map=normal;mat.needsUpdate=true;
        })();
      }
    }
    // Premier affichage : une seule pose pour le bloc complet.
    if(!panelAnchor){
      placeInFront(vrInterfaceGroup,VR_UI_DIST,.12);
      panelAnchor={pos:vrInterfaceGroup.position.clone(),quat:vrInterfaceGroup.quaternion.clone()};
    }
    barPlacedPhi=headForward().phi;
    return;
    }
    const items=project().bottomBar??[];
    const bw=.145,bh=.145,gap=.013;
    const entries:{item?:BottomBarItem;label:string}[]=[...items.map(item=>({item,label:pick(item.title,item.titleTranslations,vlang())})),{label:tt('quitVr')}];
    const total=entries.length*bw+(entries.length-1)*gap;
    const W=total+.08,H=bh+.045;
    addPlane(barGroup,W,H,backdrop(W,H),2,0,0);
    let x=-total/2+bw/2;
    for(const e of entries){
      if(e.item){
        const item=e.item;
        const icon=project().icons?.find(i=>i.id===item.iconId);
        const tex=await barCircleTexture(icon?.dataUrl,GLYPH[item.builtinIcon??'info']??'i',item.iconZoom??100);
        const hover=project().icons?.find(i=>i.id===item.hoverIconId);
        const pressed=project().icons?.find(i=>i.id===item.pressedIconId);
        const hoverTex=hover?.dataUrl?await barCircleTexture(hover.dataUrl,GLYPH[item.builtinIcon??'info']??'i',item.iconZoom??100):null;
        const pressedTex=pressed?.dataUrl?await barCircleTexture(pressed.dataUrl,GLYPH[item.builtinIcon??'info']??'i',item.iconZoom??100):null;
        const btn=addButton(barGroup,bw,bh,tex,x,0,()=>onBarItem(item));
        btn.userData.vrIconStates={normal:tex,hover:hoverTex,pressed:pressedTex,pressedUntil:0};
      }else{
        const tex=await barCircleTexture(undefined,'✕');
        addButton(barGroup,bw,bh,tex,x,0,()=>{void session.end();});
      }
      x+=bw+gap;
    }
    placeInFront(barGroup,1.55,1.22);
    barPlacedPhi=headForward().phi;
  };

  // Les fenêtres gardent leur place quand on passe de l'une à l'autre (photo suivante, page, retour galerie) : elles ne suivent plus le regard.
  // Distance des panneaux (galeries, textes, photos) : assez loin pour ne pas occuper tout le champ de vision.
  const PANEL_DIST=2.25;
  const VR_UI_DIST=2.0;
  let panelAnchor:{pos:Vector3;quat:Quaternion}|null=null;
  let panelReplace=false;
  const placePanel=(distance:number,drop:number)=>{
    if(referenceMode){
      // Ni la galerie ni le plan ne possèdent de pose autonome.
      // Ils restent au centre du groupe parent même si l'on change de panneau.
      panelGroup.position.set(0,0,0);
      panelGroup.quaternion.identity();
      if(!panelAnchor){
        placeInFront(vrInterfaceGroup,VR_UI_DIST,.12);
        panelAnchor={pos:vrInterfaceGroup.position.clone(),quat:vrInterfaceGroup.quaternion.clone()};
      }
      return;
    }
    vrInterfaceGroup.position.set(0,0,0);
    vrInterfaceGroup.quaternion.identity();
    if(panelReplace&&panelAnchor){
      panelGroup.position.copy(panelAnchor.pos);
      panelGroup.quaternion.copy(panelAnchor.quat);
      return;
    }
    placeInFront(panelGroup,distance,drop);
    panelAnchor={pos:panelGroup.position.clone(),quat:panelGroup.quaternion.clone()};
  };
  let activeVideo:{el:HTMLVideoElement;tex:VideoTexture}|null=null;
  const stopVideo=()=>{
    if(!activeVideo)return;
    try{activeVideo.el.pause();activeVideo.el.removeAttribute('src');activeVideo.el.load();}catch{/* déjà arrêtée */}
    activeVideo.tex.dispose();activeVideo=null;
  };
  let panelGen=0; // change à chaque fermeture / remplacement de fenêtre : un chargement en cours ne peut plus rien ajouter après coup
  let activePanelKey='';
  let fullscreenPlan=false;
  let fullscreenMedia=false;
  let lastGalleryItem:BottomBarItem|null=null;
  let planReturnGallery:BottomBarItem|null=null;
  function closePanels(){
    activePanelKey='';
    fullscreenPlan=false;
    fullscreenMedia=false;
    panelGen++;
    panelReplace=panelGroup.children.length>0;
    stopVideo();
    clearGroup(panelGroup);
    for(const c of [...clickables]){if((c as Object3D).userData.panel){const i=clickables.indexOf(c);if(i>=0)clickables.splice(i,1);}}
  }
  const addPanelButton=(w:number,h:number,tex:Texture,x:number,y:number,onSelect:()=>void,order=6)=>{
    const m=addButton(panelGroup,w,h,tex,x,y,onSelect,order);m.userData={...m.userData,hoverScale:1};(m as Object3D).userData.panel=true;return m;
  };
  // Vignettes : la tuile s'affiche tout de suite, l'image arrive ensuite (mise en cache, jamais rechargée).
  const thumbCache=new Map<string,Promise<HTMLCanvasElement|null>>();
  let thumbQueue:Promise<unknown>=Promise.resolve();
  const cachedThumb=(key:string,src:string)=>{
    key=key+':'+src.length+':'+src.slice(-64);
    let p=thumbCache.get(key);
    if(p){thumbCache.delete(key);thumbCache.set(key,p);}
    // Une vignette à la fois : décoder plusieurs grands panoramas en même temps fait saccader le casque.
    if(!p){
      p=thumbQueue.then(()=>ended?null:loadReduced(src,480))
        .catch(()=>{thumbCache.delete(key);return null;});
      thumbQueue=p.then(()=>wait(30));
      thumbCache.set(key,p);
      while(thumbCache.size>32){const oldest=thumbCache.keys().next();if(oldest.done)break;thumbCache.delete(oldest.value);}
    }
    return p;
  };
  const thumbTile=(key:string,src:string|undefined,tw:number,th:number,draw:(c:CanvasRenderingContext2D,thumb:HTMLCanvasElement|null)=>void,w:number,h:number,x:number,y:number,onSelect:()=>void,lateSource?:()=>string|undefined)=>{
    const btn=addPanelButton(w,h,canvasTexture(tw,th,c=>draw(c,null)),x,y,onSelect);
    const gen=panelGen;
    // Les panoramas Cloud peuvent ne pas être encore téléchargés au moment où
    // la galerie s'ouvre. La vignette attend sa source plutôt que de rester vide.
    void (async()=>{
      let source=src||lateSource?.();
      for(let i=0;!source&&lateSource&&i<65&&!ended&&gen===panelGen;i++){
        await wait(200);
        source=lateSource();
      }
      if(!source||ended||gen!==panelGen||!btn.parent)return;
      const thumb=await cachedThumb(key,source);
      if(!thumb||ended||gen!==panelGen||!btn.parent)return;
      const mat=(btn as unknown as Mesh).material as MeshBasicMaterial;
      const old=mat.map;
      mat.map=canvasTexture(tw,th,c=>draw(c,thumb));
      mat.needsUpdate=true;
      old?.dispose();
    })();
  };

  let noticeTimer=0;
  const setNotice=(text:string)=>{
    clearGroup(noticeGroup);
    const tex=canvasTexture(900,160,c=>{
      roundRect(c,6,6,888,148,40);c.fillStyle='rgba(20,20,24,.90)';c.fill();
      c.lineWidth=5;c.strokeStyle=pictoGold();c.stroke();
      c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
      c.fillText(fitCanvasLabel(c,text,830,42,24),450,82);
    });
    addPlane(noticeGroup,.62,.11,tex,7,0,0);
    placeInFront(noticeGroup,2.1,-.4);
    clearTimeout(noticeTimer);noticeTimer=window.setTimeout(()=>clearGroup(noticeGroup),2600);
  };

  /** Texte en pages : chaque page tient dans le panneau, avec ◀ ▶ quand le contenu est long (plus de coupure à 10 lignes). */
  const navTexture=(label:string,w=200)=>canvasTexture(w,110,c=>{
    roundRect(c,6,6,w-12,98,40);c.fillStyle=btnBg;c.fill();c.lineWidth=6;c.strokeStyle=btnLine;c.stroke();
    c.fillStyle=iconColor;c.textAlign='center';c.textBaseline='middle';
    c.fillText(fitCanvasLabel(c,label,w-38,48,26),w/2,57);
  });
  /** Cadre commun des galeries : titre en haut à gauche, compteur, bouton ✕ rond en haut à droite, flèches ◀ ▶ au milieu des côtés (hors des vignettes). */
  const closeIconTexture=()=>canvasTexture(110,110,c=>{
    c.beginPath();c.arc(55,55,49,0,Math.PI*2);c.fillStyle=btnBg;c.fill();c.lineWidth=6;c.strokeStyle=btnLine;c.stroke();
    c.strokeStyle=iconColor;c.lineWidth=9;c.lineCap='round';
    c.beginPath();c.moveTo(36,36);c.lineTo(74,74);c.moveTo(74,36);c.lineTo(36,74);c.stroke();
  });
  const sideArrowTexture=(label:string)=>canvasTexture(110,230,c=>{
    roundRect(c,6,6,98,218,44);c.fillStyle=btnBg;c.fill();c.lineWidth=6;c.strokeStyle=btnLine;c.stroke();
    c.fillStyle=iconColor;c.font='bold 62px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(label,55,120);
  });
  const galleryChrome=(W:number,H:number,title:string,count:string,pages:number,page:number,onPrev:()=>void,onNext:()=>void)=>{
    const cw=Math.round(W*1000),ch=Math.round(H*1000);
    const headY=referenceMode?54:92;
    addPlane(panelGroup,W,H,canvasTexture(cw,ch,c=>{
      roundRect(c,6,6,cw-12,ch-12,48);
      c.fillStyle=referenceMode?'rgba(12,15,20,.74)':panelBg;c.fill();
      c.lineWidth=referenceMode?3:8;c.strokeStyle=referenceMode?'rgba(225,165,37,.35)':panelLine;c.stroke();
      const rightEdge=referenceMode?(cw-50):(cw-180);
      const metadata=count+(pages>1?'  ·  '+tt('page')+' '+(page+1)+'/'+pages:'');
      const metaWidth=Math.min(440,Math.max(250,cw*.31));
      c.fillStyle=referenceMode?'#e8bf65':'#4a4a52';
      c.textAlign='right';c.textBaseline='middle';
      const meta=fitCanvasLabel(c,metadata,metaWidth,referenceMode?28:34,22);
      c.fillText(meta,rightEdge,headY);
      c.fillStyle=referenceMode?'#ffffff':'#1b1b1f';
      c.textAlign='left';
      const titleWidth=Math.max(160,rightEdge-metaWidth-70);
      const name=fitCanvasLabel(c,title,titleWidth,referenceMode?44:56,28);
      c.fillText(name,50,headY);
    }),5,0,0).userData.blocker=true;
    // Croix de fermeture : toujours en haut, au milieu (jamais en haut à droite).
    addPanelButton(.1,.1,closeIconTexture(),0,H/2-.095,closePanels);
    if(referenceMode){
      // Pagination tout en bas : Précédent / Suivant bien lisibles encadrant « n / N ».
      const yBottom=-H/2+.046;
      if(pages>1){
        addPanelButton(.27,.066,navTexture('‹ Précédent',280),-(W/2-.17),yBottom,onPrev);
        addPanelButton(.27,.066,navTexture('Suivant ›',280),W/2-.17,yBottom,onNext);
        const counterTexture=canvasTexture(360,120,c=>{c.fillStyle='#ffffff';c.font='bold 48px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText((page+1)+' / '+pages,180,60);});
        addPlane(panelGroup,.18,.06,counterTexture,6,0,yBottom);
      }
    }else if(pages>1){
      addPanelButton(.1,.21,sideArrowTexture('◀'),-(W/2-.075),-.04,onPrev);
      addPanelButton(.1,.21,sideArrowTexture('▶'),W/2-.075,-.04,onNext);
    }
  };
  const showPages=(title:string,pages:{title?:string;text:string}[],extra?:{label:string;onSelect:()=>void})=>{
    closePanels();
    const measure=document.createElement('canvas').getContext('2d')!;
    measure.font='40px sans-serif';
    const LINES=10;
    // Découpe chaque page de texte en blocs de 10 lignes.
    const chunks:{title:string;lines:string[]}[]=[];
    for(const pg of pages){
      const lines=wrapText(measure,(pg.text||'').trim()||tt('noInfo'),980);
      for(let i=0;i<lines.length;i+=LINES)chunks.push({title:pg.title||title,lines:lines.slice(i,i+LINES)});
    }
    if(!chunks.length)chunks.push({title,lines:[tt('noInfo')]});
    let page=0;
    const W=1.1,H=.82;
    const render=()=>{
      clearGroup(panelGroup);
      for(const c of [...clickables]){if((c as Object3D).userData.panel){const i=clickables.indexOf(c);if(i>=0)clickables.splice(i,1);}}
      const chunk=chunks[page];
      const tex=canvasTexture(1100,820,c=>{
        roundRect(c,6,6,1088,808,50);c.fillStyle=panelBg;c.fill();c.lineWidth=8;c.strokeStyle=panelLine;c.stroke();
        c.fillStyle=referenceMode?'#ffffff':'#1b1b1f';
        c.textAlign='left';c.textBaseline='top';
        const title=fitCanvasLabel(c,chunk.title,885,56,35);
        c.fillText(title,60,46);
        c.font='40px sans-serif';c.fillStyle=referenceMode?'#f4f3f0':'#1b1b1f';
        chunk.lines.forEach((line,i)=>{
          const fit=fitCanvasLabel(c,line,980,40,32);
          c.fillText(fit,60,140+i*54);
        });
        if(chunks.length>1){
          c.font='32px sans-serif';c.fillStyle=referenceMode?'#e8bf65':'#4a4a52';
          c.textAlign='right';c.fillText((page+1)+' / '+chunks.length,1040,52);
        }
      });
      addPlane(panelGroup,W,H,tex,5,0,0);
      if(chunks.length>1){
        addPanelButton(.2,.11,navTexture('◀'),-.5,-H/2+.1,()=>{page=(page-1+chunks.length)%chunks.length;render();});
        addPanelButton(.2,.11,navTexture('▶'),.5,-H/2+.1,()=>{page=(page+1)%chunks.length;render();});
      }
      if(extra){
        addPanelButton(.38,.11,navTexture(extra.label,380),0,-H/2+.1,extra.onSelect);
      }
      addPanelButton(.1,.1,closeIconTexture(),0,H/2-.095,closePanels);
    };
    render();
    placePanel(PANEL_DIST,-.0);
  };
  const showText=(title:string,text:string)=>showPages(title,[{text}]);
  /** Texte d'un point « i » dans la langue du visiteur (réglage Paramètres), avec le texte français en repli. */
  const infoText=(h:{text?:string;translations?:Partial<Record<string,string>>}):string=>{
    const lang=getPrefs().lang??project().languages?.[0]??'fr';
    return ((lang==='fr'?h.text:(h.translations?.[lang]||h.text))||'').trim();
  };
  const openSiteOutside=(title:string,url:string)=>{
    // Une page web ne peut pas être dessinée dans la scène immersive : on quitte le casque puis la page s'affiche dans NovaStudio.
    void session.end().then(()=>opts.onOpenEmbedded?.(title||tt('webPage'),url)).catch(()=>opts.onOpenEmbedded?.(title||tt('webPage'),url));
  };
  /** Point d'information : le contenu s'affiche TOUJOURS dans la fenêtre du casque ; s'il y a un site lié, un bouton « ↗ Site » est proposé en plus. */
  const showInfo=(title:string,text:string,url?:string)=>{
    const valid=url?safeWebUrl(url):null;
    showPages(title,[{text}],valid?{label:'↗ Site',onSelect:()=>openSiteOutside(title,valid)}:undefined);
  };

  /** Pages d'un mini-site NovaVisio (convention : /vr.json à côté de la page). Retourne null si le site n'en propose pas. */
  const fetchVrDoc=async(url:string):Promise<{title:string;pages:{title?:string;text:string}[]}|null>=>{
    try{
      const base=new URL(url);
      if(base.protocol!=='https:')return null;
      const doc=new URL('vr.json',base);
      const ctl=new AbortController();const timer=window.setTimeout(()=>ctl.abort(),6000);
      const res=await fetch(doc.href,{signal:ctl.signal,referrerPolicy:'no-referrer'});
      clearTimeout(timer);
      if(!res.ok)return null;
      type Doc={title?:string;pages?:{title?:string;text?:string}[];languages?:Record<string,Doc>};
      const data=await res.json() as Doc;
      // Plusieurs langues : on prend celle du visiteur (réglage Paramètres), sinon la première langue du projet, sinon le français.
      const wanted=getPrefs().lang??project().languages?.[0]??'fr';
      const pick=data.languages?(data.languages[wanted]??data.languages.fr??Object.values(data.languages)[0]):data;
      const pages=(pick?.pages??[]).filter(p=>p&&typeof p.text==='string').map(p=>({title:typeof p.title==='string'?p.title:undefined,text:p.text as string}));
      return pages.length?{title:typeof pick?.title==='string'?pick.title:'',pages}:null;
    }catch{return null;}
  };
  // Les pages web ne peuvent pas être rendues comme un panneau HTML dans
  // WebXR. Un vrai bouton ouvre la destination dans le navigateur du Quest
  // après sortie explicite de la session immersive.
  const safeWebUrl=(candidate:string):string|null=>{
    try{
      const u=new URL(candidate.trim());
      return u.protocol==='https:'||u.protocol==='http:'?u.href:null;
    }catch{return null;}
  };
  const showWebLink=(title:string,url:string,description='')=>{
    closePanels();
    const valid=safeWebUrl(url);
    const W=1.24,H=.80;
    const tex=canvasTexture(1240,800,c=>{
      roundRect(c,8,8,1224,784,52);c.fillStyle=panelBg;c.fill();
      c.lineWidth=8;c.strokeStyle=panelLine;c.stroke();
      c.fillStyle=referenceMode?'#ffffff':'#17232b';c.textAlign='left';c.textBaseline='top';
      c.fillText(fitCanvasLabel(c,title||tt('webLinkTitle'),1110,54,32),65,54);
      c.fillStyle=referenceMode?'#f1ede4':'#17232b';
      c.font='37px sans-serif';
      const caption=description.trim()||tt('openInBrowser');
      wrapText(c,caption,1100).slice(0,5).forEach((line,i)=>c.fillText(line,65,155+i*58));
      c.fillStyle=referenceMode?pictoGold():'#17232b';
      c.font='31px sans-serif';
      if(valid)c.fillText(new URL(valid).hostname,65,535,1100);
      else c.fillText(tt('badUrl'),65,535);
    });
    addPlane(panelGroup,W,H,tex,5,0,0);
    if(valid){
      const action=canvasTexture(650,150,c=>{
        roundRect(c,8,8,634,134,45);c.fillStyle=btnBg;c.fill();
        c.lineWidth=7;c.strokeStyle=btnLine;c.stroke();
        c.fillStyle=iconColor;c.font='bold 49px sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.fillText(tt('openSite'),325,78);
      });
      addPanelButton(.58,.135,action,0,-.19,()=>{
        // Un iframe HTML ne peut pas être dessiné à l'intérieur d'une
        // scène WebXR immersive. On quitte la session VR puis on affiche
        // l'iframe ABSOLUE existante dans le même onglet de NovaStudio.
        // Aucun window.open ni changement d'adresse.
        void session.end().then(()=>opts.onOpenEmbedded?.(title||tt('webPage'),valid))
          .catch(()=>opts.onOpenEmbedded?.(title||tt('webPage'),valid));
      });
    }
    addPanelButton(.1,.1,closeIconTexture(),0,H/2-.095,closePanels);
    placePanel(PANEL_DIST,0);
  };

  /** Contenu d'une page web : lu directement dans le casque si le site propose /vr.json, sinon panneau « Ouvrir le site » (sortie du casque puis page affichée dans NovaStudio). */
  const showWebContent=async(title:string,url:string,description=''):Promise<void>=>{
    if(!url){showText(title||tt('linkTitle'),tt('noLink'));return;}
    setNotice(tt('loading'));
    const gen=panelGen;
    const doc=await fetchVrDoc(url);
    if(ended||gen!==panelGen)return;
    if(doc){showPages(doc.title||title,doc.pages);return;}
    showWebLink(title,url,description);
  };

  // Image en grand dans un panneau 3D (fermable avec la gâchette). `nav` ajoute précédent / suivant / retour à la galerie.
  let imageReq=0;
  const showImagePanel=async(src:string|undefined,title:string,nav?:{index:number;count:number;prev:()=>void;next:()=>void;back:()=>void})=>{
    if(!src){setNotice(tt('photoLoading'));opts.ensureScene?.(currentId);return;}
    const shownFor=currentId,gen=panelGen,req=++imageReq;
    let bitmap:HTMLCanvasElement;
    try{bitmap=await loadReduced(src,2048);}
    catch{setNotice(tt('photoFail'));return;}
    if(ended||shownFor!==currentId||gen!==panelGen||req!==imageReq)return;
    const prevKey=activePanelKey;
    closePanels();
    activePanelKey=prevKey;
    fullscreenMedia=referenceMode;
    const ratio=bitmap.width/Math.max(1,bitmap.height);
    const W=referenceMode?VR_SHELL.w:Math.max(1.2,Math.min(1.86,1.12*ratio)+.08);
    const H=referenceMode?VR_SHELL.h:Math.min(1.12,1.86/ratio)+.16;
    const maxW=referenceMode?(W-.06):1.82;
    const maxH=referenceMode?(H-.145):1.06;
    const w=Math.min(maxW,maxH*ratio);
    const hgt=Math.min(maxH,maxW/ratio);
    const imgY=referenceMode?.052:.045;
    addPlane(panelGroup,W,H,backdrop(W,H),5,0,0).userData.blocker=true;
    const photoTex=new CanvasTexture(bitmap);photoTex.colorSpace=SRGBColorSpace;
    photoTex.generateMipmaps=true;photoTex.minFilter=LinearMipmapLinearFilter;photoTex.anisotropy=16;
    addPlane(panelGroup,w,hgt,photoTex,6,0,imgY);
    const yBottom=-H/2+.048;
    const pillBtn=(text:string,bw:number,x:number,onSelect:()=>void)=>{
      addPanelButton(bw,.068,navTexture(text,Math.round(bw*1150)),x,yBottom,onSelect,9);
    };
    if(nav){
      if(nav.count>1){
        pillBtn('‹ Précédent',.29,-(W/2-.185),nav.prev);
        pillBtn('Suivant ›',.29,W/2-.43,nav.next);
      }
      pillBtn('Galerie',.22,-.14,nav.back);
      const countTex=canvasTexture(360,120,c=>{
        c.fillStyle='#ffffff';c.font='bold 48px sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.fillText((nav.index+1)+' / '+nav.count,180,60);
      });
      addPlane(panelGroup,.18,.062,countTex,7,.13,yBottom);
      addPanelButton(.1,.1,closeIconTexture(),0,H/2-.095,closePanels,10);
    }else{
      const labelTex=canvasTexture(900,110,c=>{
        c.fillStyle='#ffeab5';c.textAlign='left';c.textBaseline='middle';
        c.fillText(fitCanvasLabel(c,title,860,40,26),16,56);
      });
      if(title)addPlane(panelGroup,.76,.058,labelTex,7,-W/2+.42,yBottom);
      addPanelButton(.1,.1,closeIconTexture(),0,H/2-.095,closePanels,10);
    }
    placePanel(PANEL_DIST,0);
  };
  const showPhoto=(h:Hotspot)=>showImagePanel(h.imageDataUrl||h.imageUrl,pick(h.title,h.titleTranslations,vlang())||'Photo');

  // Galerie de photos / vidéos d'un bouton de la barre (type « photos ») : vignettes grand format puis image plein écran.
  const showPhotoGallery=async(item:BottomBarItem)=>{
    const keepKey='bar:'+item.id;
    closePanels();
    activePanelKey=keepKey;
    const entries=(item.photos??[]).map(m=>({m,r:resolveLink(m)})).filter(e=>e.r.image||e.r.video||e.r.embed);
    if(!entries.length){showText(pick(item.title,item.titleTranslations,vlang())||tt('photos'),tt('noPhoto'));return;}
    let page=0;
    const open=async(i:number)=>{
      const e=entries[i];
      const count=entries.length;
      const nav={index:i,count,prev:()=>{void open((i-1+count)%count);},next:()=>{void open((i+1)%count);},back:()=>{void renderGrid();}};
      if(e.m.kind==='photo')await showImagePanel(e.r.image,e.m.name,nav);
      else if(e.r.video)await showVideoPanel(e.r.video,e.m.name);
      else setNotice(tt('videoClassic'));
    };
    const renderGrid=async()=>{
      closePanels();
      activePanelKey=keepKey;
      const cols=referenceMode?3:4,rows=2;
      const cw=referenceMode?.68:.34,ch=referenceMode?.52:.30,gx=referenceMode?.024:.04,gy=referenceMode?.024:.05;
      const perPageP=cols*rows;
      const slice=entries.slice(page*perPageP,page*perPageP+perPageP);
      const pages=Math.max(1,Math.ceil(entries.length/perPageP));
      const W=referenceMode?2.22:cols*cw+(cols-1)*gx+.32;
      const H=referenceMode?1.34:.17+rows*ch+(rows-1)*gy+.1;
      galleryChrome(W,H,pick(item.title,item.titleTranslations,vlang())||tt('photos'),entries.length+' '+tt('items'),pages,page,
        ()=>{page=(page-1+pages)%pages;void renderGrid();},()=>{page=(page+1)%pages;void renderGrid();});
      for(let k=0;k<slice.length;k++){
        const e=slice[k];
        const col=k%cols,row=Math.floor(k/cols);
        const x=(col-(cols-1)/2)*(cw+gx),y=(referenceMode?H/2-.102:H/2-.17)-ch/2-row*(ch+gy);
        const tw=referenceMode?680:340,th=referenceMode?520:300;
        thumbTile('media:'+e.m.id,e.m.kind==='photo'?(e.r.thumb??e.r.image):undefined,tw,th,(c,thumb)=>{
          roundRect(c,5,5,tw-10,th-10,24);c.fillStyle=btnBg;c.fill();c.lineWidth=6;c.strokeStyle=btnLine;c.stroke();
          const imgH=e.m.name?th-68:th-24;
          c.save();roundRect(c,12,12,tw-24,imgH,18);c.clip();
          if(thumb)c.drawImage(thumb,12,12,tw-24,imgH);else{c.fillStyle='#222';c.fillRect(12,12,tw-24,imgH);if(e.m.kind!=='photo'){c.fillStyle='#fff';c.font='bold 80px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('▶',tw/2,12+imgH/2);}}
          c.restore();
          if(e.m.name){
            c.fillStyle=referenceMode?pictoGold():iconColor;c.textAlign='center';c.textBaseline='middle';
            c.fillText(fitCanvasLabel(c,e.m.name,tw-44,referenceMode?30:26,20),tw/2,12+imgH+(th-17-imgH)/2);
          }
        },cw,ch,x,y,()=>{void open(page*perPageP+k);});
      }
      placePanel(PANEL_DIST,-.0);
    };
    await renderGrid();
  };

  // Vidéo lue dans le casque (fichier MP4/WebM du projet) : panneau 16:9 avec lecture / pause.
  const showVideoPanel=async(src:string|undefined,title:string)=>{
    if(!src){setNotice(tt('videoClassic'));return;}
    // Un seul clic sur la télé : on passe en interface jaune (sans appuyer sur A/B) et on affiche l'interface.
    if(!referenceMode){referenceMode=true;panelAnchor=null;remoteEngagedInWorld=false;updateVrPalette();void buildBar();}
    uiHidden=false;
    closePanels();
    const el=document.createElement('video');
    el.src=src;el.crossOrigin='anonymous';el.loop=true;el.playsInline=true;el.setAttribute('playsinline','');
    el.preload='auto';el.muted=true;
    const tex=new VideoTexture(el);tex.colorSpace=SRGBColorSpace;tex.minFilter=LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=16;
    activeVideo={el,tex};
    const W=VR_SHELL.w,H=VR_SHELL.h;
    const videoW=2.12,Hv=videoW*9/16;
    galleryChrome(W,H,title,'',1,0,()=>{},()=>{});
    const vy=.02;
    addPlane(panelGroup,videoW,Hv,tex,6,0,vy);
    addPanelButton(.28,.072,navTexture('❚❚ / ▶',280),-.17,-H/2+.048,()=>{if(el.paused)void el.play().catch(()=>setNotice(tt('playFail')));else el.pause();});
    // Colonnes latérales : mêmes actions que l'interface classique (galerie, haut, libellé, bas, accueil ; plan à droite).
    const scenesNow=project().scenes.filter(scene=>!scene.excluded);
    const idx=Math.max(0,scenesNow.findIndex(scene=>scene.id===currentId));
    const sideButton=(x:number,y:number,icon:VrControlIcon,onSelect:()=>void)=>{
      const tex2=makeVrControlTexture(icon,'normal');
      addButton(panelGroup,.114,.114,tex2,x,y,onSelect,9);
    };
    // Mêmes colonnes que l'interface jaune : mêmes marges au cadre du panneau, lignes alignées.
    const planFirst=getFloorPlans(project())[0];
    const planItem=planFirst?{id:'vr-menu-plan',title:planFirst.name||'Plans',type:'plan'} as BottomBarItem:null;
    const cols=layoutColumns(['gallery','up','counter','down','home'],planItem?['plan']:[],{w:W,h:H});
    const counterTex=canvasTexture(280,180,ctx=>{
      roundRect(ctx,8,8,264,164,36);ctx.fillStyle='#25262a';ctx.fill();
      ctx.strokeStyle=pictoGold();ctx.lineWidth=7;ctx.stroke();
      ctx.fillStyle='#ffffff';ctx.font='bold 56px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText((idx+1)+' / '+scenesNow.length,140,90);
    });
    for(const slot of [...cols.left,...cols.right]){
      if(slot.id==='counter'){addPlane(panelGroup,.13,.076,counterTex,8,slot.x,slot.y);continue;}
      if(slot.id==='gallery')sideButton(slot.x,slot.y,'gallery',()=>{void showGallery(resolveVrGalleryItem(project()));});
      if(slot.id==='photos'){const pItem=resolveVrPhotosItem(project());sideButton(slot.x,slot.y,'photos',()=>{void showPhotoGallery(pItem??{id:'vr-photos',title:'Photos',type:'photos',photos:[],target:'',text:'',url:''});});}
      if(slot.id==='up')sideButton(slot.x,slot.y,'up',()=>{const target=scenesNow[Math.max(0,idx-1)];if(target)void goTo(target.id);});
      if(slot.id==='down')sideButton(slot.x,slot.y,'down',()=>{const target=scenesNow[Math.min(scenesNow.length-1,idx+1)];if(target)void goTo(target.id);});
      if(slot.id==='home')sideButton(slot.x,slot.y,'home',()=>{if(scenesNow[0])void goTo(scenesNow[0].id);});
      if(slot.id==='plan'&&planItem)sideButton(slot.x,slot.y,'plan',()=>{void showFloorPlan(planItem);});
    }
    placePanel(PANEL_DIST,0);
    void el.play().catch(()=>setNotice(tt('videoPlayHint')));
  };

  const showGallery=async(item:BottomBarItem)=>{
    lastGalleryItem=item;
    closePanels();
    const configured=galleryEntries(item,project().scenes,project().spaces);
    // Un bouton galerie présent mais non configuré ne doit pas empêcher
    // l'affichage des panoramas existants dans la visite Immosphera.
    const baseEntries=configured.length?configured:
      project().scenes.filter(scene=>!scene.excluded)
        .map(scene=>({sceneId:scene.id,label:scene.name,custom:'',sceneName:scene.name}));
    const entries=baseEntries.filter(e=>!sceneOf(e.sceneId)?.excluded).map(e=>{
      const scene=sceneOf(e.sceneId);
      const label=scene&&scene.name===e.label?pick(scene.name,scene.nameTranslations,vlang()):e.label;
      // Jamais de suffixe technique « (PAN024) » dans la galerie du casque.
      return {...e,label:displaySceneName(label)};
    });
    // Deux colonnes plus larges : dans le casque les vignettes restent lisibles
    // et ne se chevauchent pas avec les flèches de navigation.
    // Maquette casque : grille 3×3 (9 panoramas par page) avec pagination en haut et en bas.
    const cols=referenceMode?3:2,rows=3,perPage=cols*rows;
    let page=0;
    const render=async()=>{
      closePanels();
      activePanelKey='gallery';
      const slice=entries.slice(page*perPage,page*perPage+perPage);
      const cw=referenceMode?.68:.62,ch=referenceMode?.355:.34,gx=referenceMode?.024:.06,gy=referenceMode?.022:.05;
      const menuNow=vrMenuOf(project());
      const placedIds=new Set([...menuNow.left,...menuNow.right]);
      const photoCandidate=referenceMode?resolveVrPhotosItem(project()):null;
      // Pas de deuxième bouton Photos si Photos est déjà présent sur une colonne du menu VR.
      const photoItem=photoCandidate&&(photoCandidate.photos?.length??0)>0&&!placedIds.has('photos')&&!placedIds.has('bar:'+photoCandidate.id)?photoCandidate:undefined;
      const W=referenceMode?2.22:cols*cw+(cols-1)*gx+.32;
      const H=referenceMode?1.34:.17+rows*ch+(rows-1)*gy+(photoItem?.19:.1);
      const pages=Math.max(1,Math.ceil(entries.length/perPage));
      galleryChrome(W,H,item.galleryTitle||pick(item.title,item.titleTranslations,vlang())||tt('panoramas'),entries.length+' '+tt('panoramaCount'),pages,page,
        ()=>{page=(page-1+pages)%pages;void render();},()=>{page=(page+1)%pages;void render();});
      if(photoItem)addPanelButton(.24,.064,navTexture('Photos',260),pages>1?-W/2+.56:0,-H/2+.046,()=>{void showPhotoGallery(photoItem);});
      for(let i=0;i<slice.length;i++){
        const e=slice[i];
        const col=i%cols,row=Math.floor(i/cols);
        const x=(col-(cols-1)/2)*(cw+gx),y=(referenceMode?H/2-.10:H/2-.17)-ch/2-row*(ch+gy);
        if(i===0)opts.previewScenes?.(slice.map(entry=>entry.sceneId));
        const tw=referenceMode?680:620,th=referenceMode?360:340;
        const imgW=tw-20,imgH=th-72;
        thumbTile('scene:'+e.sceneId,sceneOf(e.sceneId)?.dataUrl,tw,th,(c,thumb)=>{
          const activeTile=e.sceneId===currentId;
          roundRect(c,5,5,tw-10,th-10,24);
          c.fillStyle=activeTile?(referenceMode?'#2b2210':btnLine):btnBg;c.fill();
          c.lineWidth=activeTile?9:6;c.strokeStyle=activeTile?pictoGold():btnLine;c.stroke();
          c.save();roundRect(c,10,10,imgW,imgH,18);c.clip();
          if(thumb)c.drawImage(thumb,10,10,imgW,imgH);else{c.fillStyle='#333';c.fillRect(10,10,imgW,imgH);}
          c.restore();
          c.fillStyle=activeTile?(referenceMode?'#fff4c7':iconColor):(referenceMode?pictoGold():iconColor);
          c.textAlign='center';c.textBaseline='middle';
          const label=fitCanvasLabel(c,e.label,tw-44,32,22);
          c.fillText(label,tw/2,imgH+10+(th-15-imgH)/2);
        },cw,ch,x,y,()=>{void goTo(e.sceneId);},()=>sceneOf(e.sceneId)?.dataUrl||undefined);
      }
      placePanel(PANEL_DIST,-.0);
    };
    await render();
  };

  // Plan de visite dans le casque : image plane flottante et destinations
  // cliquables avec le laser des manettes Quest.
  // Les requêtes d'image sont asynchrones : un changement rapide de plan
  // ne doit jamais laisser revenir un ancien étage au-dessus du nouveau.
  let floorPlanRequest=0;
  const showFloorPlan=async(item:BottomBarItem,requestedIndex?:number)=>{
    const plans=plansByLevel(getFloorPlans(project()).filter(plan=>!!plan.imageDataUrl));
    if(!plans.length){
      showText(pick(item.title,item.titleTranslations,vlang())||tt('plan'),tt('planUnset'));
      return;
    }
    const found=plans.findIndex(plan=>plan.points.some(point=>point.sceneId===currentId));
    const index=requestedIndex===undefined?Math.max(0,found):Math.min(Math.max(0,requestedIndex),plans.length-1);
    const plan=plans[index];
    const req=++floorPlanRequest;
    const gen=panelGen;
    setNotice(tt('planLoading'));
    let bitmap:HTMLCanvasElement;
    try{bitmap=await loadReduced(plan.imageDataUrl,8192);}
    catch{if(req===floorPlanRequest)setNotice(tt('planFail'));return;}
    if(ended||req!==floorPlanRequest||gen!==panelGen)return;
    const wasGallery=!fullscreenPlan&&activePanelKey==='gallery';
    const savedReturn=fullscreenPlan?planReturnGallery:(wasGallery?lastGalleryItem:null);
    closePanels();
    planReturnGallery=savedReturn;
    activePanelKey='plan';
    fullscreenPlan=referenceMode;
    const closePlan=()=>{
      const back=planReturnGallery;
      planReturnGallery=null;
      closePanels();
      // Retour à l'interface jaune complète : cadre et toutes les icônes sont reconstruits.
      if(referenceMode)void buildBar();
      if(back)void showGallery(back);
    };
    const ratio=bitmap.width/Math.max(1,bitmap.height);
    const leftReserve=referenceMode?(plans.length>1?.22:.04):.16;
    const rightReserve=referenceMode?.04:.16;
    const topReserve=referenceMode?.035:.20;
    const bottomReserve=referenceMode?.035:.14;
    const W=referenceMode?VR_SHELL.w:Math.min(1.72,1.2*ratio)+.32;
    const H=referenceMode?VR_SHELL.h:Math.min(1.2,1.72/ratio)+.33;
    const maxW=referenceMode?(W-leftReserve-rightReserve):1.72;
    const maxH=referenceMode?(H-topReserve-bottomReserve):1.2;
    const imageW=Math.min(maxW,maxH*ratio),imageH=Math.min(maxH,maxW/ratio);
    const imgX=referenceMode?(leftReserve-rightReserve)/2:0;
    const imgY=referenceMode?-(topReserve-bottomReserve)/2:-.025;
    addPlane(panelGroup,W,H,backdrop(W,H),5,0,0).userData.blocker=true;
    const imageTex=new CanvasTexture(bitmap);imageTex.generateMipmaps=true;imageTex.minFilter=LinearMipmapLinearFilter;imageTex.anisotropy=16;
    imageTex.colorSpace=SRGBColorSpace;
    addPlane(panelGroup,imageW,imageH,imageTex,6,imgX,imgY);
    if(!referenceMode){
      addPlane(panelGroup,Math.min(.9,W/2-.25),.11,canvasTexture(1200,115,ctx=>{
        ctx.fillStyle=iconColor;
        ctx.textAlign='center';ctx.textBaseline='middle';
        const title=fitCanvasLabel(ctx,(plan.name||'Plan')+(plans.length>1?'  ·  '+(index+1)+' / '+plans.length:''),1100,46,28);
        ctx.fillText(title,600,57);
      }),7,-W/2+Math.min(.9,W/2-.25)/2+.08,H/2-.085);
    }
    addPanelButton(.12,.12,closeIconTexture(),0,H/2-.10,closePlan,10);
    const pointTexture=(label:string,current:boolean)=>canvasTexture(180,180,ctx=>{
      ctx.beginPath();ctx.arc(90,90,76,0,Math.PI*2);
      ctx.fillStyle=current?iconColor:btnBg;ctx.fill();
      ctx.lineWidth=8;ctx.strokeStyle=current?btnLine:iconColor;ctx.stroke();
      ctx.fillStyle=current?btnLine:iconColor;
      ctx.font='bold 64px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(label,90,94);
    });
    const visible=plan.points.filter(point=>{
      const sc=sceneOf(point.sceneId);return !!sc&&!sc.excluded;
    });
    // Numéros sur le plan ; la pièce où l'on se trouve a un halo qui scintille doucement.
    const haloTexture=canvasTexture(256,256,ctx=>{
      const g=ctx.createRadialGradient(128,128,40,128,128,124);
      g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.55,iconColor+'cc');g.addColorStop(1,iconColor+'00');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(128,128,124,0,Math.PI*2);ctx.fill();
    });
    visible.forEach((point,pointIndex)=>{
      const target=sceneOf(point.sceneId)!;
      const x=imgX+(point.x/100-.5)*imageW,y=imgY+(.5-point.y/100)*imageH;
      const here=target.id===currentId;
      const dot=addPanelButton(.12,.12,pointTexture(String(pointIndex+1),here),x,y,()=>{void goTo(target.id);},9);
      // Numéro visé : il s'avance (relief) en plus du cadre vert.
      dot.userData={...dot.userData,hoverScale:1.4};
      if(here){
        const halo=new Mesh(new PlaneGeometry(.3,.3),new MeshBasicMaterial({map:haloTexture,transparent:true,opacity:.7,depthTest:false,depthWrite:false}));
        halo.renderOrder=8;halo.position.z=-.001;dot.add(halo);
        dot.userData={...dot.userData,haloMesh:halo};
      }
    });
    // Plusieurs plans / étages : colonne à gauche (escalier + numéros 1, 2, 3...), le plan affiché est en surbrillance.
    if(plans.length>1){
      const step=.16,top=((plans.length-1)*step)/2+.04;
      const x=-W/2+.14;
      addPlane(panelGroup,.12,.12,canvasTexture(180,180,ctx=>{
        ctx.strokeStyle=iconColor;ctx.lineWidth=14;ctx.lineJoin='round';ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(26,148);ctx.lineTo(26,118);ctx.lineTo(62,118);ctx.lineTo(62,88);ctx.lineTo(98,88);ctx.lineTo(98,58);ctx.lineTo(134,58);ctx.lineTo(134,28);ctx.lineTo(160,28);ctx.stroke();
      }),8,x,top+.06);
      // L'étage le plus haut est en haut de la colonne : on « monte » en cliquant vers le haut.
      plans.forEach((other,i)=>{
        addPanelButton(.14,.14,pointTexture(planLevelLabel(other,i),i===index),x,top-.10-(plans.length-1-i)*step,()=>{void showFloorPlan(item,i);},8);
      });
    }
    placePanel(PANEL_DIST,0);
  };

  function onBarItem(item:BottomBarItem){
    if(item.type==='plan'){void showFloorPlan(item);return;}
    if(item.type==='gallery'){void showGallery(resolveVrGalleryItem({...project(),bottomBar:[item,...project().bottomBar.filter(b=>b.id!==item.id)]}));return;}
    if(item.type==='navigation'){
      if(item.target){void goTo(item.target);return;}
      // Bouton Espaces sans cible : affiche la liste des panoramas et espaces.
      void showGallery({...item,type:'gallery',galleryTitle:pick(item.title,item.titleTranslations,vlang())||tt('spaces'),gallery:project().scenes.map(scene=>({sceneId:scene.id,label:pick(scene.name,scene.nameTranslations,vlang())})),gallerySpaceIds:project().spaces?.map(space=>space.id)});return;
    }
    if(item.type==='photos'){void showPhotoGallery(item.photos?.length?item:(resolveVrPhotosItem(project())??item));return;}
    if(item.type==='information'){
      const body=infoText(item);
      const url=item.url||((body.match(/https?:\/\/[^\s]+/i)||[])[0]);
      if(body)showInfo(pick(item.title,item.titleTranslations,vlang())||tt('infoTitle'),body,url);
      else if(url)void showWebContent(pick(item.title,item.titleTranslations,vlang())||tt('infoTitle'),url,'');
      else showText(pick(item.title,item.titleTranslations,vlang())||tt('infoTitle'),tt('noInfo'));
      return;
    }
    if(item.type==='lien'){
      const body=infoText(item);
      if(body)showInfo(pick(item.title,item.titleTranslations,vlang())||tt('linkTitle'),body,item.url);
      else void showWebContent(pick(item.title,item.titleTranslations,vlang())||tt('linkTitle'),item.url||'','');
      return;
    }
    setNotice(tt('buttonClassic'));
  }

  // ---- manette prioritaire (1re gâchette) + télécommande agent immobilier --------
  const controllers=[0,1].map(i=>{
    const controller=renderer.xr.getController(i);
    scene.add(controller);
    return controller;
  });
  // La 1re manette dont on actionne la gâchette devient prioritaire (laser jaune + embout bleu) ;
  // l'autre manette devient automatiquement la télécommande agent immobilier (sans laser, sans jamais reprendre le contrôle).
  let activeLaserHand:'left'|'right'='right';
  let priorityChosen=false;
  let remoteEngagedInWorld=false;
  const laserRaycaster=new Raycaster();
  const makeLaser=()=>{
    // Cylindre fin bien visible en WebXR (contrairement à Line qui reste à 1 px sous WebGL2)
    const geo=new CylinderGeometry(.0018,.0024,1,12);
    geo.rotateX(Math.PI/2);
    geo.translate(0,0,-.5);
    const mat=new MeshBasicMaterial({color:0xffd43b,transparent:true,opacity:.96,depthTest:false,depthWrite:false});
    const line=new Mesh(geo,mat);
    line.renderOrder=25;
    // Embout bleu lumineux toujours visible au bout du rayon (coeur bleu vif + halo cyan)
    const dot=new Group();
    const coreGeo=new SphereGeometry(.0075,16,12),coreMat=new MeshBasicMaterial({color:0x009eff,depthTest:false,depthWrite:false});
    const core=new Mesh(coreGeo,coreMat);core.renderOrder=27;
    const haloGeo=new SphereGeometry(.014,16,12),haloMat=new MeshBasicMaterial({color:0x4ce3ff,transparent:true,opacity:.55,depthTest:false,depthWrite:false});
    const halo=new Mesh(haloGeo,haloMat);halo.renderOrder=26;
    dot.add(core,halo);dot.visible=false;
    disposables.push(geo,mat,coreGeo,coreMat,haloGeo,haloMat);
    return {line,dot,hoveredLast:null as Clickable|null,lastHapticTarget:null as Clickable|null,lastHapticAt:0};
  };
  const handLasers={left:makeLaser(),right:makeLaser()};
  const tooltipTextures=new Map<string,Texture>();
  const hoverTooltipGeo=new PlaneGeometry(.34,.09);
  const hoverTooltipMat=new MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,side:DoubleSide});
  const hoverTooltip=new Mesh(hoverTooltipGeo,hoverTooltipMat);
  hoverTooltip.renderOrder=15;hoverTooltip.visible=false;
  vrInterfaceGroup.add(hoverTooltip);
  let lastTooltipText='';
  let remoteTooltipUntil=0;
  disposables.push(hoverTooltipGeo,hoverTooltipMat);
  const controllerOfHand=(hand:'left'|'right')=>
    controllers.find(c=>(c.userData.source as {handedness?:string}|undefined)?.handedness===hand);
  const hideLaser=(hand:'left'|'right')=>{
    const L=handLasers[hand];
    L.line.visible=false;L.dot.visible=false;L.hoveredLast=null;
  };
  const shownInScene=(item:Object3D)=>{let p:Object3D|null=item;while(p){if(!p.visible)return false;p=p.parent;}return true;};
  const pointable=(controller:Object3D):{target:Clickable|null;point:Vector3|null;distance:number|null}=>{
    const pos=new Vector3(),dir=new Vector3(0,0,-1);
    controller.updateMatrixWorld(true);
    vrInterfaceGroup.updateMatrixWorld(true);
    hotspotGroup.updateMatrixWorld(true);
    controller.getWorldPosition(pos);
    dir.transformDirection(controller.matrixWorld).normalize();
    laserRaycaster.set(pos,dir);
    const buttons=clickables.filter(item=>item.parent&&shownInScene(item)&&!!item.userData.onSelect);
    // La plaque commune ne doit pas laisser le laser sélectionner un hotspot derrière elle.
    const blockers=[...panelGroup.children,...barGroup.children,...vrShellGroup.children].filter(item=>shownInScene(item)&&!item.userData.onSelect);
    const maskFilter=(hit:{object:Object3D;uv?:{x:number;y:number}})=>{
      const data=hit.object.userData.roomMaskData as Uint8ClampedArray|undefined;
      const w=hit.object.userData.roomMaskW as number|undefined;
      const h=hit.object.userData.roomMaskH as number|undefined;
      if(data&&w&&h&&hit.uv){
        const x=Math.min(w-1,Math.max(0,Math.floor(hit.uv.x*w)));
        const y=Math.min(h-1,Math.max(0,Math.floor((1-hit.uv.y)*h)));
        return data[(y*w+x)*4+3]>0;
      }
      const mask=hit.object.userData.roomMask as HTMLCanvasElement|undefined;
      if(!mask||!hit.uv)return true;
      const x=Math.min(mask.width-1,Math.max(0,Math.floor(hit.uv.x*mask.width)));
      const y=Math.min(mask.height-1,Math.max(0,Math.floor((1-hit.uv.y)*mask.height)));
      return (mask.getContext('2d')?.getImageData(x,y,1,1).data[3]??0)>0;
    };
    const btnHits=laserRaycaster.intersectObjects(buttons,false).filter(maskFilter);
    const blkHits=laserRaycaster.intersectObjects(blockers,false);
    // Priorité stricte aux boutons : un fond coplanaire ne vole jamais le clic ; seul un panneau nettement devant (> 3 cm) bloque.
    if(btnHits.length&&(!blkHits.length||blkHits[0].distance>=btnHits[0].distance-.03)){
      return {target:btnHits[0].object as Clickable,point:btnHits[0].point,distance:btnHits[0].distance};
    }
    if(blkHits.length)return {target:null,point:blkHits[0].point,distance:blkHits[0].distance};
    if(!referenceMode){
      const oc=pos.clone().sub(root.position);
      const b=oc.dot(dir);
      const c=oc.dot(oc)-HOTSPOT_R*HOTSPOT_R;
      const disc=b*b-c;
      if(disc>=0){
        const t=Math.max(.5,-b+Math.sqrt(disc));
        return {target:null,point:pos.clone().addScaledVector(dir,t),distance:t};
      }
    }
    return {target:null,point:null,distance:null};
  };
  let remoteTarget:Clickable|null=null;
  let remoteAxisArmed=true;
  let remoteAxisHeldSince=0;
  let remoteAxisLastStep=0;
  // Cadre doré autour du contrôle sélectionné. La bordure suit la cible,
  // elle n'est pas un laser et ne dépend pas de l'orientation de la manette.
  // Sélection VERTE par défaut (l'interface jaune est dorée : un survol jaune s'y confondrait).
  const SELECT_COLOR='#35d27f';
  const focusTextures=new Map<string,Texture>();
  const focusTexture=(w:number,h:number):Texture=>{
    const key=w.toFixed(2)+'x'+h.toFixed(2);
    let tex=focusTextures.get(key);
    if(!tex){
      const pw=Math.max(64,Math.min(512,Math.round(w*900))),ph=Math.max(64,Math.min(512,Math.round(h*900)));
      tex=canvasTexture(pw,ph,ctx=>{
        const round=Math.abs(w-h)<.02*Math.max(w,h)&&Math.max(w,h)<.3;
        const r=round?Math.min(pw,ph)/2:Math.min(pw,ph)*.2;
        const lw=Math.max(6,Math.min(pw,ph)*.06);
        ctx.shadowColor=SELECT_COLOR;ctx.shadowBlur=18;ctx.lineWidth=lw;ctx.strokeStyle=SELECT_COLOR;
        roundRect(ctx,lw/2+10,lw/2+10,pw-lw-20,ph-lw-20,r);ctx.stroke();ctx.stroke();
      });
      focusTextures.set(key,tex);
    }
    return tex;
  };
  let lastFocusKey='';
  const remoteFocus=new Mesh(new PlaneGeometry(1,1),new MeshBasicMaterial({
    color:0xffffff,transparent:true,side:DoubleSide,depthTest:false,depthWrite:false
  }));
  remoteFocus.visible=false;ui.add(remoteFocus);
  disposables.push(remoteFocus.geometry,remoteFocus.material as MeshBasicMaterial);
  const remoteCandidates=():Clickable[]=>{
    if(uiHidden)return [];
    const panel=clickables.filter(m=>m.parent===panelGroup&&shownInScene(m)&&!!m.userData.onSelect);
    const sides=clickables.filter(m=>m.parent===barGroup&&shownInScene(m)&&!!m.userData.onSelect);
    if(referenceMode||panel.length)return [...panel,...sides];
    const hotspots=clickables.filter(m=>m.parent===hotspotGroup&&shownInScene(m)&&!!m.userData.onSelect);
    return [...hotspots,...sides];
  };
  const remotePositions=(items:Clickable[])=>{
    vrInterfaceGroup.updateMatrixWorld(true);
    hotspotGroup.updateMatrixWorld(true);
    const allUi=items.every(m=>m.parent===panelGroup||m.parent===barGroup);
    if(allUi){
      return items.map(mesh=>{
        const p=new Vector3();
        if(mesh.userData.remotePos instanceof Vector3&&mesh.parent){
          p.copy(mesh.userData.remotePos);
          mesh.parent.localToWorld(p);
        }else mesh.getWorldPosition(p);
        vrInterfaceGroup.worldToLocal(p);
        return {mesh,x:p.x,y:p.y};
      });
    }
    const xrCamera=renderer.xr.getCamera();
    const camPos=new Vector3(),camDir=new Vector3(),camUp=new Vector3(),camRight=new Vector3();
    xrCamera.getWorldPosition(camPos);
    xrCamera.getWorldDirection(camDir).normalize();
    camUp.set(0,1,0).applyQuaternion(xrCamera.quaternion).normalize();
    camRight.crossVectors(camDir,camUp).normalize();
    return items.map(mesh=>{
      const p=new Vector3();
      if(mesh.userData.remotePos instanceof Vector3&&mesh.parent){
        p.copy(mesh.userData.remotePos);
        mesh.parent.localToWorld(p);
      }else mesh.getWorldPosition(p);
      const v=p.sub(camPos).normalize();
      const x=Math.atan2(v.dot(camRight),v.dot(camDir));
      const y=Math.asin(Math.max(-1,Math.min(1,v.dot(camUp))));
      return {mesh,x,y};
    });
  };
  const navigateRemote=(horizontal:number,vertical:number)=>{
    const items=remoteCandidates();
    if(!items.length){remoteTarget=null;return;}
    const coords=remotePositions(items);
    let current=coords.find(p=>p.mesh===remoteTarget);
    if(!current){
      // En vue libre (sans panneau), partir de l'élément le plus proche du centre du regard ; en interface, haut-gauche.
      current=referenceMode||panelGroup.children.length
        ?[...coords].sort((a,b)=>b.y-a.y||a.x-b.x)[0]
        :[...coords].sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y))[0];
      remoteTarget=current.mesh;
      return;
    }
    const xdir=Math.abs(horizontal)>=Math.abs(vertical)?Math.sign(horizontal):0;
    const ydir=xdir?0:-Math.sign(vertical);
    const options=coords.filter(p=>p!==current).map(p=>{
      const dx=p.x-current.x,dy=p.y-current.y;
      const forward=dx*xdir+dy*ydir,side=Math.abs(dx*ydir-dy*xdir);
      return {...p,forward,score:forward+side*2.2};
    }).filter(p=>p.forward>.012&&p.forward>Math.abs(p.x*ydir-p.y*xdir-(current.x*ydir-current.y*xdir))*.05);
    const next=options.sort((a,b)=>a.score-b.score)[0];
    if(next)remoteTarget=next.mesh;
  };
  const readStick=(axes?:readonly number[]):[number,number]=>{
    if(!axes||axes.length<2)return [0,0];
    if(axes.length>=4){
      const m2=Math.hypot(axes[2]??0,axes[3]??0),m0=Math.hypot(axes[0]??0,axes[1]??0);
      return m2>=m0||m2>.05?[axes[2]??0,axes[3]??0]:[axes[0]??0,axes[1]??0];
    }
    return [axes[0]??0,axes[1]??0];
  };
  /** Vibration de la manette (impulsion courte). Ignorée si le casque ne la prend pas en charge. */
  const pulse=(c:Object3D,intensity:number,ms:number)=>{
    try{
      type Haptic={pulse?:(intensity:number,duration:number)=>Promise<boolean>|boolean;playEffect?:(type:string,options:object)=>Promise<unknown>|unknown};
      const source=c.userData.source as {gamepad?:{hapticActuators?:Haptic[];vibrationActuator?:Haptic}}|undefined;
      const actuator=source?.gamepad?.hapticActuators?.[0]??source?.gamepad?.vibrationActuator;
      if(actuator?.pulse)void Promise.resolve(actuator.pulse(intensity,ms)).catch(()=>{});
      else if(actuator?.playEffect)void Promise.resolve(actuator.playEffect('dual-rumble',{startDelay:0,duration:ms,strongMagnitude:intensity,weakMagnitude:intensity})).catch(()=>{});
    }catch{/* La manette ou le navigateur ne gère pas les vibrations */}
  };
  controllers.forEach(controller=>{
    controller.addEventListener('connected',event=>{
      controller.userData.source=(event as unknown as {data?:unknown}).data;
    });
    controller.addEventListener('disconnected',()=>{
      controller.userData.source=undefined;
    });
    controller.addEventListener('selectstart',()=>{
      if(uiHidden)return;
      const source=controller.userData.source as {handedness?:string}|undefined;
      const detectedHand=source?.handedness==='left'?'left':source?.handedness==='right'?'right':undefined;
      const choices=remoteCandidates();
      let target:Clickable|null=null;
      if(!priorityChosen&&detectedHand){
        // Premier clic de gâchette : cette manette devient prioritaire (laser), l'autre devient télécommande.
        activeLaserHand=detectedHand;
        priorityChosen=true;
        hideLaser(detectedHand==='left'?'right':'left');
        target=pointable(controller).target;
        if(!target?.userData.onSelect){pulse(controller,.28,35);return;}
      }else if(!detectedHand||detectedHand===activeLaserHand){
        target=pointable(controller).target;
      }else{
        // Télécommande agent immobilier : la gâchette sélectionne un élément SANS jamais prendre le contrôle du laser.
        const remoteItem=choices.find(item=>item===remoteTarget)??null;
        if(remoteItem){
          target=remoteItem;
        }else{
          const hit=pointable(controller).target;
          if(hit)target=hit;
          else if(choices.length)target=remotePositions(choices).sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y))[0].mesh;
        }
      }
      if(!target?.userData.onSelect)return;
      target.userData.pressedUntil=performance.now()+260;
      const states=target.userData.vrIconStates as {pressed?:Texture|null;pressedUntil:number}|undefined;
      if(states){
        states.pressedUntil=performance.now()+260;
        if(states.pressed){const mat=(target as Mesh).material as MeshBasicMaterial;mat.map=states.pressed;mat.needsUpdate=true;}
      }
      pulse(controller,.75,60);
      target.userData.onSelect();
    });
    // Prise latérale : recentrer le panneau sans en modifier l'état.
    controller.addEventListener('squeezestart',()=>{
      if(referenceMode)void buildBar();
    });
  });
  // ---- boucle de rendu --------------------------------------------------------------------------------------
  let lastRefreshCheck=0;
  let turnArmed=true;
  // Clic sur le joystick : masque toute l'interface (barre, fenêtres, repères) ; un second clic la fait réapparaître.
  let uiHidden=false;
  const thumbDown:Record<string,boolean>={};
  let faceButtonDown=false;
  let switchingReference=false;
  let lastTick=performance.now();
  const tick=()=>{
    const tnow=performance.now();const dt=Math.min(.1,(tnow-lastTick)/1000);lastTick=tnow;
    const inputs=Array.from(renderer.xr.getSession()?.inputSources??[]);
    if(!priorityChosen){
      const hasRight=inputs.some(s=>s.handedness==='right');
      const hasLeft=inputs.some(s=>s.handedness==='left');
      if(!hasRight&&hasLeft)activeLaserHand='left';
      else if(hasRight)activeLaserHand='right';
    }
    for(const source of inputs){
      const pressed=!!source.gamepad?.buttons?.[3]?.pressed;
      const key=source.handedness||'x';
      if(pressed&&!thumbDown[key])uiHidden=!uiHidden;
      thumbDown[key]=pressed;
    }
    // A/B de la manette droite ou X/Y de la manette gauche.
    // Les touches de façade occupent les mêmes indices WebXR (4 et 5).
    // Une seule détection globale évite deux inversions si les deux manettes
    // sont pressées simultanément. Il faut relâcher pour changer à nouveau.
    const facesPressed=inputs.some(source=>
      (source.handedness==='right'||source.handedness==='left')&&
      (!!source.gamepad?.buttons?.[4]?.pressed||!!source.gamepad?.buttons?.[5]?.pressed));
    if(facesPressed&&!faceButtonDown&&!switchingReference){
      switchingReference=true;
      referenceMode=!referenceMode;
      remoteTarget=null;
      remoteEngagedInWorld=false;
      panelAnchor=null;
      if(!referenceMode){
        vrInterfaceGroup.position.set(0,0,0);vrInterfaceGroup.quaternion.identity();
        barGroup.position.set(0,0,0);barGroup.quaternion.identity();
        panelGroup.position.set(0,0,0);panelGroup.quaternion.identity();
      }
      updateVrPalette();
      closePanels();
      uiHidden=false;
      void buildBar().then(()=>{
        if(referenceMode&&!ended){
          void showGallery(resolveVrGalleryItem(project()));
        }
      }).finally(()=>{switchingReference=false;});
    }
    faceButtonDown=facesPressed;
    const shellHidden=fullscreenPlan||fullscreenMedia;
    barGroup.visible=referenceMode&&!uiHidden&&!activeVideo&&!shellHidden;
    vrShellGroup.visible=referenceMode&&!uiHidden&&!activeVideo&&!shellHidden;
    panelGroup.visible=!uiHidden;
    headerGroup.visible=!uiHidden&&!shellHidden;
    noticeGroup.visible=!uiHidden;
    const remoteHand: 'left'|'right'=activeLaserHand==='right'?'left':'right';
    const remoteList=remoteCandidates();
    let turn=0;
    for(const source of inputs){
      const [horizontal,vertical]=readStick(source.gamepad?.axes);
      // Télécommande agent immobilier (manette non prioritaire) : joystick pour choisir un élément et gâchette pour le valider.
      if(source.handedness===remoteHand){
        if(remoteList.length&&!uiHidden){
          const magnitude=Math.hypot(horizontal,vertical);
          if(magnitude<.25){remoteAxisArmed=true;remoteAxisHeldSince=0;}
          else if(magnitude>.48){
            const firstStep=remoteAxisArmed;
            const heldRepeat=!firstStep&&remoteAxisHeldSince>0&&tnow-remoteAxisHeldSince>360&&tnow-remoteAxisLastStep>=170;
            if(firstStep||heldRepeat){
              remoteEngagedInWorld=true;
              const before=remoteTarget;
              navigateRemote(horizontal,vertical);
              if(remoteTarget!==before){
                remoteTooltipUntil=tnow+2200;
                const c=controllerOfHand(remoteHand);
                if(c)pulse(c,.2,25);
              }
              remoteAxisArmed=false;
              if(firstStep)remoteAxisHeldSince=tnow;
              remoteAxisLastStep=tnow;
            }
          }
        }else if(Math.abs(horizontal)>Math.abs(turn)){
          turn=horizontal;
        }
      }else if(source.handedness===activeLaserHand){
        if(Math.abs(horizontal)>Math.abs(turn))turn=horizontal;
      }
    }
    if(Math.abs(turn)<.25)turnArmed=true;
    else if(Math.abs(turn)>.72&&turnArmed&&!alignPending&&!busy){
      root.rotation.y+=Math.sign(turn)*Math.PI/2;
      turnArmed=false;
    }
    const now=performance.now();
    if(now-lastRefreshCheck>900&&!refreshBusy&&!ended){
      lastRefreshCheck=now;
      const signature=currentIconSignature();
      if(signature!==iconSignature){
        iconSignature=signature;refreshBusy=true;
        void (async()=>{
          await buildBar();
          const active=sceneOf(currentId);
          if(active){
            clearGroup(hotspotGroup);
            for(const h of active.hotspots){const m=await makeHotspot(h,active.hotspots);if(m){hotspotGroup.add(m);clickables.push(m as Clickable);}}
          }
        })().finally(()=>{refreshBusy=false;});
      }
    }
    if(alignPending){
      const h=headForward();
      // Attend la première vraie pose de la tête.
      if(h.x!==0||h.y!==0||h.z!==0){alignToHead(alignYaw);alignPending=false;}
    }
    // Seul le bandeau supérieur accompagne doucement le regard. Le monobloc,
    // lui, reste fixe pour permettre à la manette de pointer sans oscillation.
    syncRoomHeaderPose();
    fade+=(fadeTarget-fade)*.35;
    if(Math.abs(fadeTarget-fade)<.01)fade=fadeTarget;
    if(panoTexture)sphereMat.color.setScalar(fade);
    hotspotGroup.visible=fade>.6&&!uiHidden;
    // Flèches toujours face au spectateur.
    const cam=renderer.xr.getCamera();const camPos=new Vector3();cam.getWorldPosition(camPos);
    for(const m of hotspotGroup.children)if(!m.userData.isFrame)m.lookAt(camPos);
    // Sphères : la texture (le panorama) défile en continu, la sphère tourne sur elle-même sans bouger de place.
    for(const m of hotspotGroup.children){
      const visual=(m.userData.visualSphere as Mesh|undefined)??(m as Mesh);
      const mat=visual.material as MeshBasicMaterial|undefined;
      if(m.userData.spin&&mat?.map)mat.map.offset.x=(mat.map.offset.x+dt*.05)%1;
    }
    // Le monobloc reste ancré dans l'espace : il ne suit pas chaque mouvement de tête.
    const hf=headForward();
    let diff=hf.phi-barPlacedPhi;diff=Math.atan2(Math.sin(diff),Math.cos(diff));
    if(!referenceMode&&Math.abs(diff)>1.1&&barGroup.children.length&&!panelGroup.children.length){void buildBar();}
    // Seule la manette prioritaire affiche le rayon jaune + embout bleu ; l'autre sert de télécommande sans rayon.
    const hovered=new Set<Clickable>();
    let activeLaserHover:Clickable|null=null;
    for(const hand of ['left','right'] as const){
      const ctrl=controllerOfHand(hand);
      const L=handLasers[hand];
      if(ctrl&&hand===activeLaserHand){
        if(L.line.parent!==ctrl)ctrl.add(L.line);
        if(L.dot.parent!==ctrl)ctrl.add(L.dot);
        const impact=pointable(ctrl);
        L.hoveredLast=!uiHidden?impact.target:null;
        if(L.hoveredLast&&L.hoveredLast!==L.lastHapticTarget&&now-L.lastHapticAt>=45){
          L.lastHapticTarget=L.hoveredLast;L.lastHapticAt=now;
          pulse(ctrl,.12,18);
        }else if(!L.hoveredLast){
          L.lastHapticTarget=null;
        }
        if(L.hoveredLast){hovered.add(L.hoveredLast);activeLaserHover=L.hoveredLast;}
        const rawDist=impact.distance!==null?Math.max(.08,impact.distance):(referenceMode?2.6:HOTSPOT_R);
        const hTarget=impact.target;
        const spherePull=hTarget?.userData.spin
          ?((hTarget.userData.pushOut as number|undefined)??0)+((hTarget.userData.sphereRadius as number|undefined)??.18)*((hTarget.userData.visualSphere as Mesh|undefined)?.scale?.x??1)
          :0;
        const dist=Math.max(.35,rawDist-spherePull);
        L.line.scale.set(1,1,dist);
        L.dot.position.set(0,0,-dist);
        L.dot.scale.setScalar(Math.max(.75,Math.min(2.2,dist/2.2)));
        L.line.visible=!uiHidden;
        L.dot.visible=!uiHidden;
      }else{hideLaser(hand);}
    }
    if(activeLaserHover)remoteTooltipUntil=0;
    const tipTarget=activeLaserHover??(remoteTarget&&now<remoteTooltipUntil?remoteTarget:null);
    const tipLabel=tipTarget&&referenceMode&&!uiHidden&&!fullscreenPlan&&!fullscreenMedia?(tipTarget.userData.vrTooltip as string|undefined):undefined;
    if(tipTarget&&tipLabel&&tipTarget.parent===barGroup){
      if(hoverTooltip.parent!==vrInterfaceGroup)vrInterfaceGroup.add(hoverTooltip);
      if(lastTooltipText!==tipLabel){
        lastTooltipText=tipLabel;
        const gold=pictoGold();
        let tex=tooltipTextures.get(tipLabel+':'+gold);
        if(!tex){
          tex=canvasTexture(380,96,c=>{
            roundRect(c,4,4,372,88,44);c.fillStyle='rgba(17,19,23,.95)';c.fill();
            c.lineWidth=6;c.strokeStyle=gold;c.stroke();
            c.fillStyle='#ffffff';c.textAlign='center';c.textBaseline='middle';
            c.fillText(fitCanvasLabel(c,tipLabel,330,36,24),190,50);
          });
          tooltipTextures.set(tipLabel+':'+gold,tex);
        }
        hoverTooltipMat.map=tex;hoverTooltipMat.needsUpdate=true;
      }
      const side=tipTarget.userData.vrSide==='right'?-1:1;
      hoverTooltip.position.set(tipTarget.position.x+side*.26,tipTarget.position.y,.03);
      hoverTooltip.visible=true;
    }else hoverTooltip.visible=false;
    // Le joystick de la télécommande choisit un élément : halo doré sur la cible, aucun laser.
    const choices=remoteList;
    if(remoteTarget&&!choices.includes(remoteTarget))remoteTarget=null;
    const panelHasControls=clickables.some(m=>m.parent===panelGroup&&shownInScene(m)&&!!m.userData.onSelect);
    if(!remoteTarget&&choices.length&&(referenceMode||panelHasControls||remoteEngagedInWorld)){
      const sorted=remotePositions(choices).sort((a,b)=>(referenceMode||panelHasControls)?(b.y-a.y||a.x-b.x):(Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y)));
      remoteTarget=sorted[0].mesh;
    }
    if(remoteTarget)hovered.add(remoteTarget);
    // Cadre vert sur ce que la manette vise (rayon ou joystick) : on voit la sélection AVANT d'appuyer sur la gâchette.
    const focusTarget=activeLaserHover??remoteTarget;
    if(focusTarget&&!focusTarget.userData.roomHighlight&&!focusTarget.userData.spin&&!uiHidden){
      const mesh=focusTarget as Mesh;
      const params=(mesh.geometry as {parameters?:{width?:number;height?:number;radius?:number}}).parameters;
      const sc=mesh.scale.x||1;
      const w=(params?.width??((params?.radius??.14)*2.2))*sc;
      const h=(params?.height??((params?.radius??.14)*2.2))*sc;
      const pad=focusTarget.parent===hotspotGroup?.08:.04;
      mesh.getWorldPosition(remoteFocus.position);
      mesh.getWorldQuaternion(remoteFocus.quaternion);
      remoteFocus.translateZ(.004);
      remoteFocus.scale.set(w+pad,h+pad,1);
      remoteFocus.renderOrder=mesh.renderOrder+.15;
      const focusMat=remoteFocus.material as MeshBasicMaterial;
      const key=(w+pad).toFixed(2)+'x'+(h+pad).toFixed(2);
      if(key!==lastFocusKey){lastFocusKey=key;focusMat.map=focusTexture(w+pad,h+pad);focusMat.needsUpdate=true;}
      focusMat.opacity=.85+.15*Math.sin(now/180);
      remoteFocus.visible=true;
    }else remoteFocus.visible=false;
    for(const m of clickables){
      const haloMesh=m.userData.haloMesh as Mesh|undefined;
      if(haloMesh&&haloMesh.material instanceof MeshBasicMaterial){
        // Petit scintillement du halo (la pièce où l'on se trouve).
        haloMesh.material.opacity=.55+.3*Math.sin(now/230)+.1*Math.sin(now/97);
        haloMesh.scale.setScalar(1+.08*Math.sin(now/310));
      }
      const isPressed=(m.userData.pressedUntil??0)>now;
      const isHovered=hovered.has(m);
      const base=m.userData.baseScale??1,wanted=isPressed?.9:isHovered?(m.userData.hoverScale??1):base;
      // Surbrillance de pièce : fondu progressif (pas de saut entre 0 et 0,8) pour éviter le scintillement au survol.
      if(m.userData.roomHighlight){const rm=(m as Mesh).material;if(rm instanceof MeshBasicMaterial){const goal=isPressed?.95:isHovered?.8:0;rm.color.set(isPressed?'#ffd84a':'#ffffff');rm.opacity+=(goal-rm.opacity)*.25;if(Math.abs(goal-rm.opacity)<.005)rm.opacity=goal;}continue;}
      if(m.userData.spin){
        const visual=(m.userData.visualSphere as Mesh|undefined)??(m as Mesh);
        // `m.lookAt(camPos)` oriente le +Z local exactement vers les yeux du client (axe pur, zéro dérive gauche/droite).
        const pushTarget=isPressed?1.35:isHovered?1.65:0;
        const prevPush=(m.userData.pushOut as number|undefined)??0;
        const nextPush=prevPush+(pushTarget-prevPush)*.16;
        m.userData.pushOut=Math.abs(pushTarget-nextPush)<.002?pushTarget:nextPush;
        visual.position.set(0,0,m.userData.pushOut as number);
        const rim=m.userData.rimOutline as Mesh|undefined;
        const baseRim=(m.userData.rimOpacity as number|undefined)??.15;
        const vs=isPressed?.96:isHovered?1.34:1;
        const curVS=visual.scale.x+(vs-visual.scale.x)*.20;
        visual.scale.setScalar(curVS);
        // Libellé horizontal fixe (PlaneGeometry sous `m` avec up = (0,1,0)) : ne bascule jamais avec l'inclinaison de la tête, réduit au repos et très gros au survol.
        const label=m.userData.labelMesh as Mesh|undefined;
        if(label){
          const baseW=(m.userData.baseLabelW as number|undefined)??.56;
          const baseH=(m.userData.baseLabelH as number|undefined)??.132;
          const r=(m.userData.sphereRadius as number|undefined)??.18;
          const goalLF=isPressed?1.0:isHovered?2.05:1;
          const prevLF=(m.userData.labelFactor as number|undefined)??1;
          const nextLF=prevLF+(goalLF-prevLF)*.20;
          m.userData.labelFactor=nextLF;
          label.scale.set(baseW*nextLF,baseH*nextLF,1);
          label.position.set(0,-(r*curVS+.075+baseH*nextLF*.5),(m.userData.pushOut as number)+r*curVS*.12);
        }
        const vm=visual.material;
        if(vm instanceof ShaderMaterial){
          const curH=(vm.uniforms.hover.value as number|undefined)??0;
          const goalH=isHovered||isPressed?1:0;
          vm.uniforms.hover.value=curH+(goalH-curH)*.22;
          const curP=(vm.uniforms.pressed.value as number|undefined)??0;
          vm.uniforms.pressed.value=curP+((isPressed?1:0)-curP)*.3;
          const curS=(vm.uniforms.spin.value as number|undefined)??0;
          vm.uniforms.spin.value=(curS+dt*(isHovered?.10:.055))%1;
        }else if(vm instanceof MeshBasicMaterial){
          vm.color.setScalar(isPressed?.7:isHovered?1.25:1);
        }
        if(rim&&rim.material instanceof MeshBasicMaterial){
          rim.material.opacity=isHovered?1.0:baseRim;
        }
        continue;
      }
      // Survol (plus clair) et pressé (plus sombre) pour tous les boutons de l'interface.
      if(!m.userData.isFrame&&(m as Mesh).material instanceof MeshBasicMaterial){
        const mm=(m as Mesh).material as MeshBasicMaterial;
        const tint=isPressed?.55:isHovered?1.5:1;
        if(!m.userData.spin)mm.color.setScalar(tint);
      }
      const cur=m.scale.x;m.scale.setScalar(cur+(wanted-cur)*.3);
      const states=m.userData.vrIconStates as {normal:Texture;hover:Texture|null;pressed:Texture|null;pressedUntil:number}|undefined;
      if(states){
        // Les trois véritables états du pack : Pressé > Survol > Normal.
        const selected=states.pressedUntil>now&&states.pressed?states.pressed:
          hovered.has(m)&&states.hover?states.hover:states.normal;
        const material=(m as Mesh).material as MeshBasicMaterial;
        if(material.map!==selected){material.map=selected;material.needsUpdate=true;}
      }
    }
    renderer.render(scene,camera);
  };
  renderer.setAnimationLoop(tick);

  const stop=()=>{
    if(ended)return;
    ended=true;
    thumbCache.clear();
    renderer.setAnimationLoop(null);
    clearTimeout(noticeTimer);
    clearGroup(hotspotGroup);clearGroup(headerGroup);clearGroup(barGroup);clearGroup(panelGroup);clearGroup(vrShellGroup);clearGroup(noticeGroup);
    tooltipTextures.forEach(t=>t.dispose());tooltipTextures.clear();
    panoTexture?.dispose();disposables.forEach(d=>d.dispose());
    renderer.dispose();
    opts.onEnd?.(currentId);
  };
  session.addEventListener('end',stop);

  // Première scène + barre.
  const first=await showScene(opts.startSceneId);
  if(!first&&!ended){setNotice(tt('unavailableAny'));}
  fade=1;fadeTarget=1;
  renderRoomHeader();
  await buildBar();
  // Option « s'ouvre dès l'entrée dans le casque » (onglet Vue casque de l'éditeur) : même ouverture que A/B, une seule fois.
  if(!ended&&vrMenuOf(project()).autoOpen){
    referenceMode=true;remoteTarget=null;panelAnchor=null;
    updateVrPalette();closePanels();uiHidden=false;
    await buildBar();
    void showGallery(resolveVrGalleryItem(project()));
  }
  return ()=>{if(!ended)void session.end();};
}
