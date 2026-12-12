import {describe,expect,it} from 'vitest';
import {GLOSSY_THEMES,RESTAURANT_BAR,restaurantBottomBar} from '../src/glossyThemes';
import {defaultBar,newProject,validateProject,type BottomBarItem} from '../src/storage';
import {DEFAULT_INTRO_DESIGN} from '../src/introDesign';

describe('skin Restaurant',()=>{
  it('est sélectionnable parmi les thèmes glossy, avec des couleurs modifiables via la charte',()=>{
    const theme=GLOSSY_THEMES.find(t=>t.id==='restaurant');
    expect(theme?.name).toBe('Restaurant');
    expect(theme?.bottomBar).toEqual(RESTAURANT_BAR);
    for(const color of Object.values(theme!.bar))expect(color).toMatch(/^#[0-9a-f]{6}$/i);
  });
  it('donne exactement Carte, Photos, Espaces, Appeler, Informations sans lien de réservation',()=>{
    const bar=restaurantBottomBar(defaultBar());
    expect(bar.map(b=>b.title)).toEqual(['Carte','Photos','Espaces','Appeler','Informations']);
    expect(bar[2].title).toBe('Espaces');
    expect(bar.map(b=>b.builtinIcon)).toEqual(['utensils','images','grid','phone','info']);
    expect(bar.map(b=>b.type)).toEqual(['information','photos','navigation','lien','information']);
  });
  it('met Réserver à la place d’Appeler quand un lien de réservation existe',()=>{
    const booking='https://www.thefork.fr/restaurant/la-cave-a-vin-et-a-manger-r849897';
    const bar=restaurantBottomBar(defaultBar(),booking);
    expect(bar.map(b=>b.title)).toEqual(['Carte','Photos','Espaces','Réserver','Informations']);
    expect(bar[3]).toMatchObject({type:'lien',builtinIcon:'calendar',url:booking});
    // Bouton Réserver déjà présent, sans lien dans la fiche : conservé tel quel.
    const existing:BottomBarItem[]=[{id:'r',title:'Réservation',type:'lien',target:'',text:'',url:booking,builtinIcon:'calendar'}];
    expect(restaurantBottomBar(existing)[3]).toMatchObject({title:'Réserver',url:booking});
    // Lien non https : jamais inventé ni repris, repli Appeler.
    expect(restaurantBottomBar(defaultBar(),'http://exemple.fr/resa')[3].title).toBe('Appeler');
  });
  it('conserve les contenus déjà saisis, Espaces au centre, retire Panoramas',()=>{
    const existing:BottomBarItem[]=[
      {id:'a',title:'Appel',type:'lien',target:'',text:'',url:'tel:+33468456785',builtinIcon:'phone'},
      {id:'b',title:'Panoramas',type:'gallery',gallery:[],target:'',text:'',url:'',builtinIcon:'grid'},
      {id:'c',title:'Carte',type:'lien',target:'',text:'',url:'https://exemple.fr/carte',builtinIcon:'utensils'},
      {id:'d',title:'Info',type:'information',target:'',text:'Ouvert tous les jours',url:'',builtinIcon:'info'},
      {id:'e',title:'Photos',type:'photos',photos:[{id:'p1',kind:'photo',name:'Salle',url:'https://exemple.fr/salle.jpg',provider:'web'}],target:'',text:'',url:'',builtinIcon:'images'},
    ];
    const bar=restaurantBottomBar(existing);
    expect(bar).toHaveLength(5);
    expect(bar[0].url).toBe('https://exemple.fr/carte');
    expect(bar[1].photos).toHaveLength(1);
    expect(bar[2].title).toBe('Espaces');
    expect(bar[3].url).toBe('tel:+33468456785');
    expect(bar[4].text).toBe('Ouvert tous les jours');
    expect(validateProject({...newProject(),bottomBar:bar}).bottomBar.map(b=>b.title))
      .toEqual(['Carte','Photos','Espaces','Appeler','Informations']);
  });
  it('s’applique à un projet dont le logo d’intro est l’URL distante détectée par l’analyse',()=>{
    // Cas La Cave à Manger : l’analyse pose l’URL https du logo du site client
    // dans introDesign.logoDataUrl ; l’application du skin (validateProject)
    // et la reprise de brouillon ne doivent plus rejeter le projet.
    const logo='https://maison.saintcrescent.com/wp-content/uploads/logo.png?v=2';
    const project={...newProject(),bottomBar:defaultBar(),
      introDesign:{...DEFAULT_INTRO_DESIGN,enabled:true,title:'La Cave à Manger',logoDataUrl:logo}};
    const applied=validateProject({...project,bottomBar:restaurantBottomBar(project.bottomBar)});
    expect(applied.bottomBar.map(b=>b.title)).toEqual(['Carte','Photos','Espaces','Appeler','Informations']);
    expect(applied.introDesign?.logoDataUrl).toBe(logo);
  });
  it('part d’une barre vide sans inventer de contenu',()=>{
    const bar=restaurantBottomBar([]);
    expect(bar.map(b=>b.title)).toEqual(['Carte','Photos','Espaces','Appeler','Informations']);
    expect(bar.every(b=>!b.text&&!b.url)).toBe(true);
  });
});
