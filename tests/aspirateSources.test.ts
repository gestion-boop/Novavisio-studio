import {expect,it} from 'vitest';
import {crawlSite} from '../api/_aspirate.js';

const html = `
  <meta property="og:title" content="Atelier du Canal">
  <meta property="og:image" content="https://cdn.example.com/atelier">
  <meta property="og:video" content="https://cdn.example.com/intro.mp4">
  <img class="logo" width="80" src="https://cdn.example.com/logo.png">
  <img src="/photos/equipe.jpg">
  <video><source src="/films/atelier.webm" type="video/webm"></video>
  <a href="/contact">Contact</a>
`;

it('lit les URLs absolues d’un fichier HTML fourni sans adresse de page',async()=>{
  const result=await crawlSite('',async()=>({html,finalUrl:''}),{followLinks:false});
  expect(result).toMatchObject({
    fiche:{nom:'Atelier du Canal'},
    photos:['https://cdn.example.com/atelier'],
    logos:['https://cdn.example.com/logo.png'],
    videos:['https://cdn.example.com/intro.mp4'],
  });
});

const subpageHtml = `
  <title>La Cave à Manger · Bib Gourmand Michelin · Narbonne</title>
  <meta property="og:site_name" content="Maison Saint Crescent - 2* Guide Michelin">
  <meta property="og:title" content="Maison Saint Crescent - 2* Guide Michelin">
  <script type="application/ld+json">${JSON.stringify([
    {'@type':'Organization',name:'Maison Saint Crescent',telephone:'+33 4 68 41 37 37',logo:'https://maison.example.com/logo-maison-saint-crescent.png',sameAs:['https://www.facebook.com/maison.saintcrescent']},
    {'@type':'Restaurant',name:'La Cave à Manger',url:'https://maison.example.com/la-cave-a-manger/',telephone:'+33 4 68 45 67 85',address:{streetAddress:'68 avenue du Général Leclerc',postalCode:'11100',addressLocality:'Narbonne'},sameAs:['https://www.instagram.com/cave_maison_stcrescent']},
  ])}</script>
  <header><img class="logo" alt="Maison Saint Crescent" src="https://maison.example.com/logo-maison-saint-crescent.png">
  <a href="tel:+33468413737">Maison mère</a>
  <a href="https://www.facebook.com/maison.saintcrescent">Facebook</a></header>
  <h1>La Cave à Manger</h1>
  <a href="https://www.instagram.com/cave_maison_stcrescent">Instagram</a>
  <a href="https://www.thefork.fr/restaurant/la-cave-a-manger-r123">Réserver</a>
`;

it('priorise l’identité de la sous-page d’établissement sur la maison mère',async()=>{
  const result=await crawlSite('https://maison.example.com/la-cave-a-manger/',async(target:string)=>({html:subpageHtml,finalUrl:target}),{followLinks:false});
  expect(result.fiche).toMatchObject({
    nom:'La Cave à Manger',
    tel:'+33 4 68 45 67 85',
    adresse:'68 avenue du Général Leclerc 11100',
    ville:'Narbonne',
    instagram:'https://www.instagram.com/cave_maison_stcrescent',
  });
  // Le logo détecté est celui de la maison mère : il est signalé, pas présenté comme celui du client.
  expect(result.notes[0]).toContain('Logo à vérifier');
  expect(result.notes[0]).toContain('maison mère');
  expect(result.notes.join(' ')).toContain('Réseaux à vérifier');
});

it('préfère un logo propre à l’établissement quand il est détectable',async()=>{
  const withOwnLogo=subpageHtml.replace('</h1>','</h1><img class="logo" alt="La Cave à Manger" src="https://maison.example.com/logo-la-cave-a-manger.png">');
  const result=await crawlSite('https://maison.example.com/la-cave-a-manger/',async(target:string)=>({html:withOwnLogo,finalUrl:target}),{followLinks:false});
  expect(result.logos[0]).toBe('https://maison.example.com/logo-la-cave-a-manger.png');
  expect(result.notes.join(' ')).not.toContain('Logo à vérifier');
});

it('garde l’identité du site sur la page d’accueil',async()=>{
  const homeHtml=subpageHtml.replace('<title>La Cave à Manger · Bib Gourmand Michelin · Narbonne</title>','<title>Maison Saint Crescent - 2* Guide Michelin</title>');
  const result=await crawlSite('https://maison.example.com/',async(target:string)=>({html:homeHtml,finalUrl:target}),{followLinks:false});
  expect(result.fiche.nom).toBe('Maison Saint Crescent - 2* Guide Michelin');
  expect(result.notes.join(' ')).not.toContain('Logo à vérifier');
});

const aladinHtml = `
  <title>L'Aladin, restaurant marocain à Narbonne</title>
  <meta property="og:site_name" content="L'Aladin">
  <h1>L'Aladin</h1>
  <p>Depuis 1997, cuisine marocaine sur place ou à emporter. Couscous à partir de 20.50€, article du 25 novembre 2025.</p>
  <h3>L'Aladin est ouvert</h3>
  <p><strong>du mercredi au samedi</strong></p>
  <p>de 12h à 13h30 et de 19h30 à 21h30</p>
  <p><strong>et le dimanche</strong></p>
  <p>de 12h à 13h30</p>
  <p><em>Fermeture les lundi et mardi, et le dimanche soir</em></p>
  <p><strong>51, Rue de la Parerie, Narbonne - 04 68 42 17 44</strong></p>
  <a href="https://www.facebook.com/LAladinNarbonne">Facebook</a>
  <a href="https://www.instagram.com/restaurantlaladin">Instagram</a>
`;

it('aspire adresse, ville et horaires depuis le texte visible sans données structurées',async()=>{
  const result=await crawlSite('https://aladin.example.fr/',async(target:string)=>({html:aladinHtml,finalUrl:target}),{followLinks:false});
  expect(result.fiche).toMatchObject({
    adresse:'51 rue de la Parerie',
    ville:'Narbonne',
    tel:'04 68 42 17 44',
  });
  expect(result.fiche.horaires).toContain('Mercredi au samedi : 12h–13h30, 19h30–21h30');
  expect(result.fiche.horaires).toContain('Dimanche : 12h–13h30');
  expect(result.fiche.horaires.join(' ')).toContain('Fermeture les lundi et mardi, et le dimanche soir');
  expect(result.notes.join(' ')).not.toContain('Aucun horaire');
});

it('aspire aussi code postal et ville quand ils suivent la rue',async()=>{
  const html='<title>Bistrot</title><footer>12 avenue du Général Leclerc 11100 Narbonne — 04 68 00 00 00</footer>';
  const result=await crawlSite('https://bistrot.example.fr/',async(target:string)=>({html,finalUrl:target}),{followLinks:false});
  expect(result.fiche).toMatchObject({adresse:'12 avenue du Général Leclerc 11100',ville:'Narbonne'});
});

it('ne remplace pas adresse et horaires structurés par le texte visible',async()=>{
  const structured=`
    <title>L'Aladin</title>
    <script type="application/ld+json">${JSON.stringify({'@type':'Restaurant',name:"L'Aladin",telephone:'04 68 42 17 44',address:{streetAddress:'51 rue de la Parerie',postalCode:'11100',addressLocality:'Narbonne'},openingHoursSpecification:[{'@type':'OpeningHoursSpecification',dayOfWeek:['Wednesday','Thursday','Friday','Saturday'],opens:'12:00',closes:'13:30'}]})}</script>
    <p>99 boulevard Imaginaire, Béziers - 04 67 00 00 00</p>
    <p>du mercredi au samedi de 9h à 10h</p>`;
  const result=await crawlSite('https://aladin.example.fr/',async(target:string)=>({html:structured,finalUrl:target}),{followLinks:false});
  expect(result.fiche).toMatchObject({adresse:'51 rue de la Parerie 11100',ville:'Narbonne'});
  expect(result.fiche.horaires).toEqual(['Mercredi, Jeudi, Vendredi, Samedi : 12:00–13:30']);
});

it('utilise l’adresse d’origine pour résoudre les médias relatifs sans explorer le site',async()=>{
  const visited:string[]=[];
  const url='https://atelier.example.com/accueil';
  const result=await crawlSite(url,async(target:string)=>{
    visited.push(target);
    return {html,finalUrl:target};
  },{followLinks:false});
  expect(visited).toEqual([url]);
  expect(result.photos).toContain('https://atelier.example.com/photos/equipe.jpg');
  expect(result.videos).toContain('https://atelier.example.com/films/atelier.webm');
});
