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
