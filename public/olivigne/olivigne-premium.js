/* L'Olivigne premium : visionneuse, visite immersive (affiche + fenêtre), rayons, rideau. */
(()=>{
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=(s,r=document)=>[...r.querySelectorAll(s)];
const TOUR='https://novavisio-studio.vercel.app/share.html?t=beaf23efec3448459431bf60d3cac0c6cdab1a659d3f40a2b0877132739ed03a';
/* rideau d'entrée : une seule fois par visite */
try{if(!sessionStorage.getItem('olCurtain')&&!reduced){sessionStorage.setItem('olCurtain','1');const c=document.createElement('div');c.className='ol-curtain';c.innerHTML='<img src="assets/LOLIVIGNE_4Etoiles-1.png" alt="">';document.body.append(c);setTimeout(()=>c.classList.add('up'),900);setTimeout(()=>c.remove(),2400)}}catch(e){}
/* ouverture : rayons de soleil + halo qui suit la souris */
const hero=document.querySelector('.hero');
if(hero&&!reduced){const r=document.createElement('div');r.className='ol-rays';hero.append(r)}
/* séparateurs feuille d'olivier avant chaque grand titre de section */
const leaf='<svg viewBox="0 0 40 40"><path d="M6 34C14 30 20 22 22 8M22 8c8 2 12 8 10 16-8-1-12-6-10-16zM22 8c-8 2-12 8-10 16 8-1 12-6 10-16zM16 22c-5 0-8-2-9-6 5 0 8 2 9 6z"/></svg>';
$('.section.intro,.local-gallery').forEach(s=>{const e=document.createElement('div');e.className='ol-sep';e.innerHTML='<i></i>'+leaf+'<i></i>';s.prepend(e);new IntersectionObserver((es,o)=>es.forEach(x=>{if(x.isIntersecting){e.classList.add('ol-in');o.disconnect()}}),{threshold:.6}).observe(e)});
/* légendes de galerie = texte alternatif */
$('.photo img').forEach(i=>{if(i.closest('a'))return;const p=i.closest('.photo');if(p&&i.alt)p.dataset.cap=i.alt.replace(/\s*\d{3,}x\d+$/,'').replace(/^./,m=>m.toUpperCase())});
/* visionneuse plein écran : flèches collées, croix en haut au milieu, on n'en sort que par la croix ou Échap */
const imgs=$('.photo img').filter(i=>!i.closest('a')&&!i.hasAttribute('data-remote')||(!i.closest('a')));
const lb=document.createElement('div');lb.className='ol-lb';lb.hidden=true;lb.innerHTML='<button class="ol-x" aria-label="Fermer">✕</button><figure class="ol-lbw" style="margin:0"><button class="ol-p" aria-label="Précédente">‹</button><img alt=""><button class="ol-n" aria-label="Suivante">›</button></figure><figcaption></figcaption><small></small>';document.body.append(lb);
const li=lb.querySelector('img'),cap=lb.querySelector('figcaption'),cnt=lb.querySelector('small');let k=0,tx=0;
const show=n=>{k=(n+imgs.length)%imgs.length;const i=imgs[k];li.src=i.currentSrc||i.src;li.alt=i.alt;cap.textContent=i.closest('.photo')?.dataset.cap||i.alt;cnt.textContent=String(k+1).padStart(2,'0')+' / '+String(imgs.length).padStart(2,'0');lb.style.setProperty('--im','url('+(i.currentSrc||i.src)+')');lb.hidden=false;document.documentElement.style.overflow='hidden'};
const hide=()=>{lb.hidden=true;document.documentElement.style.overflow=''};
document.addEventListener('click',e=>{const i=e.target.closest&&e.target.closest('.photo img');if(!i||i.closest('a')||!imgs.includes(i))return;e.preventDefault();e.stopImmediatePropagation();show(imgs.indexOf(i))},true);
lb.querySelector('.ol-p').onclick=()=>show(k-1);lb.querySelector('.ol-n').onclick=()=>show(k+1);lb.querySelector('.ol-x').onclick=hide;
lb.addEventListener('touchstart',e=>{tx=e.touches[0].clientX},{passive:true});lb.addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>60)show(k+(d<0?1:-1))});
document.addEventListener('keydown',e=>{if(lb.hidden)return;if(e.key==='Escape')hide();if(e.key==='ArrowLeft')show(k-1);if(e.key==='ArrowRight')show(k+1)});
/* visite immersive : affiche cinématique dans la page, chargement à la demande */
$('iframe.frame').forEach(f=>{const src=f.src||TOUR;f.removeAttribute('src');f.dataset.src=src;const w=document.createElement('div');w.className='ol-tour';f.replaceWith(w);w.append(f);
 const p=document.createElement('div');p.className='ol-poster';p.tabIndex=0;p.setAttribute('role','button');p.setAttribute('aria-label','Lancer la visite immersive 360°');
 p.innerHTML='<img src="assets/camping-piscine-minervois.jpg" alt=""><div><div class="ol-play">▶</div><small>Visite immersive 360°</small><h3>Entrez dans l’Olivigne</h3><p style="margin:0 auto;max-width:46ch;color:#f3ecda">Déplacez-vous librement, de la piscine aux hébergements, comme si vous y étiez.</p><div class="ol-chips"><span>Explorer</span><span>Se déplacer</span><span>Plein écran</span></div></div>';w.append(p);
 const go=()=>{if(!f.src)f.src=f.dataset.src;p.classList.add('gone')};p.onclick=go;p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}};
 const fs=document.querySelector('#fullscreen');if(fs)fs.onclick=e=>{e.stopImmediatePropagation();go();(f.requestFullscreen?f.requestFullscreen():Promise.reject()).catch(()=>open(f.dataset.src,'_blank'))}});
/* bouton flottant : la visite en plein écran depuis n'importe quelle page */
const modal=document.createElement('div');modal.className='ol-modal';modal.hidden=true;modal.innerHTML='<button class="ol-x" aria-label="Fermer la visite">✕</button><iframe title="Visite immersive 360°" allow="fullscreen; autoplay; gyroscope; accelerometer; xr-spatial-tracking" allowfullscreen></iframe>';document.body.append(modal);
const mf=modal.querySelector('iframe');const close=()=>{modal.hidden=true;mf.removeAttribute('src');document.documentElement.style.overflow=''};
modal.querySelector('.ol-x').onclick=close;document.addEventListener('keydown',e=>{if(!modal.hidden&&e.key==='Escape')close()});
const openTour=()=>{mf.src=TOUR;modal.hidden=false;document.documentElement.style.overflow='hidden'};
const fab=document.createElement('button');fab.className='ol-fab';fab.type='button';fab.innerHTML='<i>360</i>Visite immersive';fab.onclick=openTour;document.body.append(fab);
/* bouton « Visite 360° » sur chaque photo d'un bien (hébergements, emplacements, nuits insolites) : le lieu se visite en immersion */
if(/(insolites|hebergements|emplacements)(\.html)?\/?$/.test(document.documentElement.dataset.olPage||location.pathname)){
 const scenery=/riviere-aude|minervois\.jpg|camping-olivigne-aude-1|baignade-bize|camping-riviere-amenagee|piscine/;
 $('main .photo').forEach(ph=>{const im=ph.querySelector('img');if(!im||ph.closest('.band')||ph.closest('a')||scenery.test(im.dataset.file||im.getAttribute('src')||''))return;
  const b=document.createElement('button');b.type='button';b.className='ol-v360';b.setAttribute('aria-label','Visiter ce bien en visite immersive 360°');b.innerHTML='<i>360°</i><span>Visite immersive</span>';
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();openTour()});ph.append(b)})}
/* navigation entre les pages : la maquette d'origine n'avait de lien que dans son cadre ; hors cadre, on navigue normalement (avec fondu) */
if(window.parent===window){$('a[data-page]').forEach(a=>{a.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();document.body.classList.add('page-exit');setTimeout(()=>{location.href=a.href},reduced?0:230)}});addEventListener('pageshow',()=>document.body.classList.remove('page-exit'))}
})();
