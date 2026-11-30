/* Olivigne · dynamisme : défilement, chiffres, inclinaison, lucioles. Sans dépendance. */
(()=>{
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=(s,r=document)=>[...r.querySelectorAll(s)];
/* progression de lecture */
const bar=document.createElement('div');bar.className='ol-progress';document.body.append(bar);
/* titre : mots qui montent */
const h1=document.querySelector('.hero-content h1');
if(h1&&!reduced){const words=h1.textContent.trim().split(/\s+/);h1.innerHTML=words.map((w,i)=>'<span class="ol-word"><span style="animation-delay:'+(.35+i*.14)+'s">'+w+'</span></span>').join(' ')}
/* indicateur défiler */
const hero=document.querySelector('.hero');if(hero){const c=document.createElement('div');c.className='ol-scrollcue';c.setAttribute('aria-hidden','true');hero.append(c)}
/* grilles et galeries : apparition échelonnée */
$('.grid,.gallery,.facts').forEach(g=>{g.classList.add('ol-stagger');[...g.children].forEach((c,i)=>c.style.setProperty('--i',i));});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('ol-in');if(e.target.classList.contains('facts'))count(e.target);io.unobserve(e.target)}}),{threshold:.18});
$('.ol-stagger').forEach(g=>io.observe(g));
/* chiffres qui comptent (4★, 41, 50 m…) */
function count(box){if(reduced)return;$('strong',box).forEach(s=>{const m=s.textContent.match(/\d+/);if(!m)return;const to=+m[0],pre=s.textContent.slice(0,m.index),post=s.textContent.slice(m.index+m[0].length);const t0=performance.now(),D=1400;(function tick(t){const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);s.textContent=pre+Math.round(to*e)+post;if(k<1)requestAnimationFrame(tick)})(t0)})}
/* bandeau de mots (une fois par page, après le premier bloc) */
const first=document.querySelector('main .section');
if(first){const m=document.createElement('div');m.className='ol-marquee';m.setAttribute('aria-hidden','true');const words=['Camping 4 étoiles','Piscine bio-minérale','À 50 m de la Cesse','Pays Cathare','Bize-Minervois','Nuits insolites','Mobil-homes','Emplacements nature','Flower Camping'];const row=words.map(w=>w+'<b>✦</b>').join('');m.innerHTML='<div>'+row+row+'</div>';first.parentNode.insertBefore(m,first)}
/* en-tête + progression + parallaxe du bandeau d'ouverture */
let last=0,ticking=false;const header=document.querySelector('.header'),content=document.querySelector('.hero-content');
function onScroll(){const y=scrollY,h=document.documentElement.scrollHeight-innerHeight;bar.style.width=(h>0?y/h*100:0)+'%';
 if(header){header.classList.toggle('ol-solid',y>60);header.classList.toggle('ol-hide',y>last+4&&y>320&&!(document.querySelector('nav.open')));if(y<last-4)header.classList.remove('ol-hide')}
 last=y;
 if(!reduced&&content&&y<innerHeight){content.style.transform='translateY('+y*.28+'px)';content.style.opacity=String(Math.max(0,1-y/(innerHeight*.7)))}
 if(!reduced)$('.hero .slide.active img').forEach(i=>{i.style.translate='0 '+Math.min(60,y*.12)+'px'});
 ticking=false}
addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(onScroll)}},{passive:true});onScroll();
if(!reduced){
 /* inclinaison 3D des cartes + reflet qui suit la souris */
 $('.tile').forEach(t=>{t.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const r=t.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;t.style.transform='perspective(900px) rotateY('+((x-.5)*9)+'deg) rotateX('+((.5-y)*9)+'deg) translateZ(0)';t.style.setProperty('--gx',x*100+'%');t.style.setProperty('--gy',y*100+'%')});t.addEventListener('pointerleave',()=>{t.style.transform=''})});
 /* boutons magnétiques */
 $('.btn:not(.mobilebook)').forEach(b=>{b.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const r=b.getBoundingClientRect();b.style.transform='translate('+((e.clientX-r.left-r.width/2)*.18)+'px,'+((e.clientY-r.top-r.height/2)*.28)+'px)'});b.addEventListener('pointerleave',()=>{b.style.transform=''})});
 /* lucioles dans les sections sombres */
 $('.dark').forEach(sec=>{const c=document.createElement('canvas');c.className='ol-fireflies';sec.prepend(c);const g=c.getContext('2d');let W,H,run=false;const N=26,P=[];
  const size=()=>{W=c.width=sec.clientWidth;H=c.height=sec.clientHeight};size();addEventListener('resize',size);
  for(let i=0;i<N;i++)P.push({x:Math.random(),y:Math.random(),r:1+Math.random()*2.2,s:.00012+Math.random()*.0003,a:Math.random()*6.28,p:Math.random()*6.28});
  function draw(t){if(!run)return;g.clearRect(0,0,W,H);P.forEach(p=>{p.a+=.004;p.x+=Math.cos(p.a)*p.s*16;p.y+=Math.sin(p.a*1.3)*p.s*16;if(p.x<0)p.x=1;if(p.x>1)p.x=0;if(p.y<0)p.y=1;if(p.y>1)p.y=0;const o=.25+.6*Math.abs(Math.sin(t*.0012+p.p));const x=p.x*W,y=p.y*H;const gr=g.createRadialGradient(x,y,0,x,y,p.r*7);gr.addColorStop(0,'rgba(240,200,110,'+o+')');gr.addColorStop(1,'rgba(240,200,110,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,p.r*7,0,6.28);g.fill()});requestAnimationFrame(draw)}
  new IntersectionObserver(es=>es.forEach(e=>{const on=e.isIntersecting;if(on&&!run){run=true;requestAnimationFrame(draw)}else if(!on)run=false})).observe(sec)});
}
/* ancres : défilement doux, en tenant compte de l'en-tête */
$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const t=document.querySelector(a.getAttribute('href'));if(!t)return;e.preventDefault();scrollTo({top:t.getBoundingClientRect().top+scrollY-70,behavior:reduced?'auto':'smooth'})}));
/* images distantes indisponibles : on les atténue au lieu d'afficher une icône cassée */
$('img[data-remote]').forEach(i=>i.addEventListener('error',()=>i.classList.add('unavailable')));
})();
