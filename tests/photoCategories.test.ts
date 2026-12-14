import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {newProject,validateProject,type MediaLinkItem,type PhotoCategory,type StudioProject} from '../src/storage';
import {
  addPhotoCategory,assignPhotoCategory,detachPhotoCategory,filterPhotoGalleryItems,
  photoGalleryTabs,removePhotoCategory,renamePhotoCategory,syncBarPhotoCategories,usedPhotoCategories,
} from '../src/photoCategories';

/**
 * Catégories de la galerie photos (validées par Sylvain le 2026-12-14) :
 * - côté éditeur : créer / renommer / supprimer des catégories propres à la visite,
 *   affecter chaque média (un par un ou par lot), la suppression détache les médias ;
 * - côté visiteur : onglets « Toutes » + une entrée par catégorie utilisée, filtrage ;
 * - rétrocompatibilité : sans catégorie, aucun onglet et validation des anciens projets inchangée.
 */
const media=(id:string,categoryId?:string):MediaLinkItem=>({id,kind:'photo',name:'Photo '+id,url:'https://exemple.fr/'+id+'.jpg',provider:'web',...(categoryId?{categoryId}:{})});
const cats:PhotoCategory[]=[{id:'c-sacs',name:'Sacs'},{id:'c-bijoux',name:'Bijoux'},{id:'c-vetements',name:'Vêtements'}];

describe('catégories de la galerie : gestion côté éditeur',()=>{
  it('crée une catégorie nettoyée, refuse les doublons et les noms vides',()=>{
    const made=addPhotoCategory([],'  Sacs   bandoulière ');
    expect(made?.category.name).toBe('Sacs bandoulière');
    expect(made?.categories).toHaveLength(1);
    expect(addPhotoCategory(cats,'sacs')).toBeNull();
    expect(addPhotoCategory(cats,'   ')).toBeNull();
    expect(addPhotoCategory(cats,'Nouvelle')).not.toBeNull();
  });
  it('renomme une catégorie, sans doublon ni nom vide',()=>{
    expect(renamePhotoCategory(cats,'c-sacs','Sacs à main').find(c=>c.id==='c-sacs')?.name).toBe('Sacs à main');
    expect(renamePhotoCategory(cats,'c-sacs','bijoux')).toBe(cats);
    expect(renamePhotoCategory(cats,'c-sacs','  ')).toBe(cats);
  });
  it('supprimer une catégorie détache ses médias, qui restent dans la bibliothèque',()=>{
    const items=[media('a','c-sacs'),media('b','c-bijoux'),media('c','c-sacs')];
    const after=detachPhotoCategory(items,'c-sacs');
    expect(removePhotoCategory(cats,'c-sacs').map(c=>c.id)).toEqual(['c-bijoux','c-vetements']);
    expect(after).toHaveLength(3);
    expect(after.map(i=>i.categoryId)).toEqual([undefined,'c-bijoux',undefined]);
  });
  it('affecte une catégorie à un média, puis à un lot, et peut la retirer',()=>{
    const items=[media('a'),media('b'),media('c')];
    const one=assignPhotoCategory(items,['a'],'c-sacs');
    expect(one.map(i=>i.categoryId)).toEqual(['c-sacs',undefined,undefined]);
    const bulk=assignPhotoCategory(one,new Set(['b','c']),'c-bijoux');
    expect(bulk.map(i=>i.categoryId)).toEqual(['c-sacs','c-bijoux','c-bijoux']);
    const cleared=assignPhotoCategory(bulk,['a','b'],undefined);
    expect(cleared.map(i=>i.categoryId)).toEqual([undefined,undefined,'c-bijoux']);
    expect(items.every(i=>i.categoryId===undefined)).toBe(true); // originaux intacts
  });
});

describe('catégories de la galerie : onglets et filtrage visiteur',()=>{
  it('aucun onglet tant qu’aucun média n’a de catégorie (galerie historique inchangée)',()=>{
    expect(photoGalleryTabs(cats,[media('a'),media('b')])).toEqual([]);
    expect(photoGalleryTabs(undefined,[media('a','c-sacs')])).toEqual([]);
    expect(photoGalleryTabs([],[])).toEqual([]);
  });
  it('onglets : « Toutes » puis les catégories utilisées, dans l’ordre déclaré, inconnues ignorées',()=>{
    const items=[media('a','c-vetements'),media('b','c-sacs'),media('c','c-vetements'),media('d','c-inconnue'),media('e')];
    expect(photoGalleryTabs(cats,items)).toEqual([
      {id:null,name:'Toutes'},
      {id:'c-sacs',name:'Sacs'},
      {id:'c-vetements',name:'Vêtements'},
    ]);
    expect(usedPhotoCategories(cats,items).map(c=>c.id)).toEqual(['c-sacs','c-vetements']);
  });
  it('le filtre ne garde que les médias de la catégorie ; « Toutes » garde tout, dans l’ordre',()=>{
    const items=[media('a','c-sacs'),media('b'),media('c','c-bijoux'),media('d','c-sacs')];
    expect(filterPhotoGalleryItems(items,null).map(i=>i.id)).toEqual(['a','b','c','d']);
    expect(filterPhotoGalleryItems(items,'c-sacs').map(i=>i.id)).toEqual(['a','d']);
    expect(filterPhotoGalleryItems(items,'c-vetements')).toEqual([]);
  });
  it('le composant visiteur n’affiche les onglets que si la liste d’onglets est non vide',()=>{
    const tsx=readFileSync(new URL('../src/PhotoGallery.tsx',import.meta.url),'utf8');
    expect(tsx).toContain('photoGalleryTabs(categories,items)');
    expect(tsx).toMatch(/tabs\.length>0&&<nav className="nv-pg-tabs"/);
    expect(tsx).toContain('filterPhotoGalleryItems(items,activeTab)');
  });
});

describe('catégories de la galerie : persistance et rétrocompatibilité',()=>{
  it('les copies du bouton Photos suivent la catégorie de la bibliothèque (même identifiant)',()=>{
    const project={
      mediaLibrary:[media('a','c-sacs'),media('b')],
      bottomBar:[{id:'bar-photos',title:'Photos',type:'photos',target:'',text:'',url:'',photos:[media('a'),media('b','c-bijoux'),media('hors-biblio','c-vetements')]}],
    } as unknown as Pick<StudioProject,'bottomBar'|'mediaLibrary'>;
    const synced=syncBarPhotoCategories(project);
    const photos=synced.bottomBar[0].photos!;
    expect(photos.map(p=>p.categoryId)).toEqual(['c-sacs',undefined,'c-vetements']);
  });
  it('un projet avec catégories et médias catégorisés passe la validation',()=>{
    const p={...newProject(),photoCategories:cats,mediaLibrary:[media('a','c-sacs'),media('b')],
      bottomBar:[{id:'bp',title:'Photos',type:'photos' as const,target:'',text:'',url:'',photos:[media('a','c-sacs')]}]};
    const valid=validateProject(JSON.parse(JSON.stringify(p)));
    expect(valid.photoCategories).toEqual(cats);
    expect(valid.mediaLibrary?.[0].categoryId).toBe('c-sacs');
    expect(valid.bottomBar[0].photos?.[0].categoryId).toBe('c-sacs');
  });
  it('un ancien projet sans aucune catégorie reste valide, tel quel',()=>{
    const valid=validateProject(JSON.parse(JSON.stringify(newProject())));
    expect(valid.photoCategories).toBeUndefined();
    expect(valid.mediaLibrary).toBeUndefined();
  });
  it('une liste de catégories invalide est rejetée',()=>{
    expect(()=>validateProject({...newProject(),photoCategories:[{id:'x',name:''}]})).toThrow(/Catégories de la galerie photos/);
    expect(()=>validateProject({...newProject(),photoCategories:[{id:'x',name:'A'},{id:'x',name:'B'}]})).toThrow(/Catégories de la galerie photos/);
    expect(()=>validateProject({...newProject(),photoCategories:[{id:'x',name:'N'.repeat(61)}]})).toThrow(/Catégories de la galerie photos/);
  });
  it('un média avec un identifiant de catégorie invalide est rejeté',()=>{
    const bad={...media('a'),categoryId:42} as unknown as MediaLinkItem;
    expect(()=>validateProject({...newProject(),mediaLibrary:[bad]})).toThrow(/Bibliothèque Photos et Vidéos invalide/);
  });
  it('les titres existants avec préfixe « Catégorie — » ne sont ni migrés ni touchés',()=>{
    const legacy=media('a');legacy.name='Sacs — sac-fourrure';
    const valid=validateProject({...newProject(),mediaLibrary:[legacy]});
    expect(valid.mediaLibrary?.[0].name).toBe('Sacs — sac-fourrure');
    expect(valid.mediaLibrary?.[0].categoryId).toBeUndefined();
  });
});
