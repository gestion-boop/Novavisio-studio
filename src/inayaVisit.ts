import type {StudioProject} from './storage';

const names:Record<string,string>={
 'd829458e-e537-4f93-abaf-82565ec3449a':'Pasillo 1',
 '8dfd22d4-8f91-430d-a3a5-a65fef4abda6':'Pasillo 2',
 '11b77bbd-fcb7-4ee3-ba27-b0e9bcbee802':'Entrada',
 '9092cdba-0741-43b9-8144-270bd2b98d92':'Mostrador',
 'e33258ef-b492-4f1d-8fa3-3956962db9d9':'Tienda · Joyas',
 '55a88e7d-0c94-4d54-8874-bcf897dc601b':'Tienda · Vitrina de joyas',
 'e40f68a5-8f02-4f0a-9bdb-cae43f22ee65':'Tienda · Espejo',
 '0953728b-4157-4368-95c2-ec12ede604a1':'Tienda · Mesa de joyas',
 '17de0c0b-06a8-4be8-8026-9b026a8731ac':'Tienda · Zona central',
};
const labels:Record<string,string>={
 'edf4f64e-fb83-4181-8ceb-de486d404967':'Servicios',
 '3a26b9cb-4fc9-4b2b-b8e3-d3520b54d527':'Llamar',
 'ce76037f-4082-4c7a-944f-5c35f628bcc6':'Panoramas',
 'a5ffe7e9-8fcf-473c-8053-37703baeb0dd':'Fotos',
 '744c72e1-bf22-4786-9df2-cf0e9c4cfcb2':'Información',
};
const galleryPath=/^\/inaya-b-galerie-prestige(?:\/index\.html|\/)?$/;
const infoId='744c72e1-bf22-4786-9df2-cf0e9c4cfcb2';
const infoUrl='https://novavisio-studio.vercel.app/inaya-b-infos-prestige/';

/** Default labels for this specific visit, only when its saved language list already enables Spanish. */
export function inayaVisitSpanish(p:StudioProject):StudioProject{
 if(!p.languages?.includes('es')||!p.bottomBar.some(b=>b.id===infoId&&b.url===infoUrl))return p;
 return {...p,bottomBar:p.bottomBar.map(b=>!labels[b.id]?b:{...b,titleTranslations:{es:labels[b.id],...b.titleTranslations},
   ...(b.text==='Découvrez les services proposés par Inaya.b.'?{translations:{es:'Descubre los servicios de Inaya.B.',...b.translations}}:{})}),
  scenes:p.scenes.map(s=>({...s,...(names[s.id]?{nameTranslations:{es:names[s.id],...s.nameTranslations}}:{}),
   hotspots:s.hotspots.map(h=>h.title==='Aller vers…'?{...h,titleTranslations:{es:'Ir a…',...h.titleTranslations}}:h)})),
 };
}

/** Inside Studio only: the parent already has its color-matched close button. The public gallery page is not modified. */
export function prepareEmbeddedInayaGallery(frame:HTMLIFrameElement,expectedSrc:string){
 try{
  const expected=new URL(expectedSrc,window.location.href);
  if(expected.origin!==window.location.origin||!galleryPath.test(expected.pathname))return;
  const src=frame.contentWindow?.location;
  if(!src||src.origin!==expected.origin||!galleryPath.test(src.pathname))return;
  const doc=frame.contentDocument;
  if(!doc)return;
  const close=doc.querySelector<HTMLButtonElement>('#lb button#lbx');
  const next=doc.querySelector<HTMLButtonElement>('#lb button#lbn');
  if(!close||!next)return;
  close.hidden=true;
  close.style.setProperty('display','none','important');
  close.removeAttribute('autofocus');
  next.autofocus=true;
  const lang=expected.searchParams.get('lang');
  if(lang!=='es')return;
  doc.documentElement.lang='es';
  doc.title='Inaya.B · Galería';
  const subtitle=doc.querySelector('header .sub');
  if(subtitle)subtitle.textContent='Joyas y accesorios para mujer';
  const footer=doc.querySelector('footer');
  if(footer){
   for(const node of [...footer.childNodes])if(node.nodeType===3&&node.textContent?.includes('Visite immersive'))
    node.textContent=' · Visita inmersiva de NovaVisio';
  }
  doc.getElementById('lb')?.setAttribute('aria-label','Fotos de Inaya.B');
  doc.querySelector('.lb-controls')?.setAttribute('aria-label','Navegación por las fotos');
  doc.getElementById('lbp')?.setAttribute('aria-label','Foto anterior');
  next.setAttribute('aria-label','Foto siguiente');
  doc.querySelectorAll('figure.p').forEach((photo,i)=>{
   photo.setAttribute('aria-label','Ampliar foto '+(i+1));
   photo.querySelector('img')?.setAttribute('alt','Inaya.B · Foto '+(i+1));
  });
 }catch{/* Cross-origin and unexpected frame content are left unchanged. */}
}
