import {describe,expect,it} from 'vitest';
import {GLOSSY_THEMES,RESTAURANT_BAR,restaurantBottomBar} from '../src/glossyThemes';
import {defaultBar,newProject,validateProject,type BottomBarItem} from '../src/storage';

describe('skin Restaurant',()=>{
  it('est sélectionnable parmi les thèmes glossy, avec des couleurs modifiables via la charte',()=>{
    const theme=GLOSSY_THEMES.find(t=>t.id==='restaurant');
    expect(theme?.name).toBe('Restaurant');
    expect(theme?.bottomBar).toEqual(RESTAURANT_BAR);
    for(const color of Object.values(theme!.bar))expect(color).toMatch(/^#[0-9a-f]{6}$/i);
  });
  it('donne exactement Carte, Photos, Appeler, Informations',()=>{
    const bar=restaurantBottomBar(defaultBar());
    expect(bar.map(b=>b.title)).toEqual(['Carte','Photos','Appeler','Informations']);
    expect(bar.map(b=>b.builtinIcon)).toEqual(['utensils','images','phone','info']);
    expect(bar.map(b=>b.type)).toEqual(['information','photos','lien','information']);
  });
  it('conserve les contenus déjà saisis et retire Espaces/Panoramas',()=>{
    const existing:BottomBarItem[]=[
      {id:'a',title:'Appel',type:'lien',target:'',text:'',url:'tel:+33468456785',builtinIcon:'phone'},
      {id:'b',title:'Panoramas',type:'gallery',gallery:[],target:'',text:'',url:'',builtinIcon:'grid'},
      {id:'c',title:'Carte',type:'lien',target:'',text:'',url:'https://exemple.fr/carte',builtinIcon:'utensils'},
      {id:'d',title:'Info',type:'information',target:'',text:'Ouvert tous les jours',url:'',builtinIcon:'info'},
      {id:'e',title:'Photos',type:'photos',photos:[{id:'p1',kind:'photo',name:'Salle',url:'https://exemple.fr/salle.jpg',provider:'web'}],target:'',text:'',url:'',builtinIcon:'images'},
    ];
    const bar=restaurantBottomBar(existing);
    expect(bar).toHaveLength(4);
    expect(bar[0].url).toBe('https://exemple.fr/carte');
    expect(bar[1].photos).toHaveLength(1);
    expect(bar[2].url).toBe('tel:+33468456785');
    expect(bar[3].text).toBe('Ouvert tous les jours');
    expect(validateProject({...newProject(),bottomBar:bar}).bottomBar.map(b=>b.title))
      .toEqual(['Carte','Photos','Appeler','Informations']);
  });
  it('part d’une barre vide sans inventer de contenu',()=>{
    const bar=restaurantBottomBar([]);
    expect(bar.map(b=>b.title)).toEqual(['Carte','Photos','Appeler','Informations']);
    expect(bar.every(b=>!b.text&&!b.url)).toBe(true);
  });
});
