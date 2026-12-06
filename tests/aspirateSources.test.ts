import {expect,it} from 'vitest';
import {analyzeSiteBrand} from '../shared/siteBrandCore.js';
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

it('récupère les médias Wix Harmony et déduplique les variantes du CDN',async()=>{
  const base='https://atelier.wixsite.com/accueil';
  const media='https://static.wixstatic.com/media/';
  const source=`
    <meta property="og:image" content="${media}cover.jpg/v1/fill/w_800,h_600/cover.jpg">
    <wix-image aria-label="Logo Atelier" data-image-info="{&quot;uri&quot;:&quot;${media}brand.png&quot;}"><img></wix-image>
    <div data-testid="image" data-src="${media}cover.jpg/v1/fill/w_1000,h_700/cover.jpg"><img></div>
    <wix-image data-image-info="{&quot;img&quot;:&quot;${media}terrasse.jpg&quot;}"><img></wix-image>
    <div data-thumbnail="${media}sprite.png"></div>
  `;
  const result=await crawlSite(base,async()=>({html:source, finalUrl:base}),{followLinks:false});
  expect(result.photos).toEqual([
    `${media}cover.jpg/v1/fill/w_800,h_600/cover.jpg`,
    `${media}terrasse.jpg`,
  ]);
  expect(result.logos).toEqual([`${media}brand.png`]);
});

it('reprend la charte RGB inline, sans confondre les identifiants HTML et la palette',()=>{
  const brand=analyzeSiteBrand(`
    <div id="#abc"></div>
    <style>:root{--color_18:42,102,57;--color_19:255,255,255;--color_20:rgb(200 80 121);font-family:'Inter',sans-serif}</style>
  `);
  expect(brand.colors.map(c=>c.hex)).toEqual(['#2a6639','#c85079']);
  expect(brand.fonts.map(f=>f.name)).toContain('Inter');
});
