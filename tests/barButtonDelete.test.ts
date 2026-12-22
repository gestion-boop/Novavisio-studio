import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Suppression des boutons de la barre de navigation (demande de Sylvain,
 * 2026-12-14, capture à l'appui) : la corbeille existait déjà dans les
 * réglages du bouton sélectionné, mais elle n'était pas visible dans la
 * liste. Chaque ligne de la liste « Boutons et actions » porte maintenant
 * sa propre corbeille, pour retirer un bouton (ex. Carte, Plan) en un clic,
 * sans avoir à ouvrir ses réglages.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('barre de navigation : supprimer un bouton depuis la liste',()=>{
  it('chaque ligne de la liste a sa corbeille avec un libellé accessible',()=>{
    const main=read('main.tsx');
    expect(main).toContain('nv-bar-row-delete');
    expect(main).toContain("aria-label={'Supprimer le bouton '+item.title}");
  });

  it('la corbeille de la liste retire le bouton de bottomBar et désélectionne si besoin',()=>{
    const main=read('main.tsx');
    expect(main).toContain('bottomBar:p.bottomBar.filter(b=>b.id!==item.id)');
    expect(main).toContain("if(selectedBarId===item.id)setSelectedBarId('')");
  });

  it('la corbeille des réglages du bouton sélectionné est toujours là',()=>{
    const main=read('main.tsx');
    expect(main).toContain('title="Supprimer ce bouton"');
    expect(main).toContain('bottomBar:p.bottomBar.filter(b=>b.id!==selectedBarId)');
  });

  it('l’aide de la section annonce la suppression',()=>{
    // Lot P1 : l'aide vit dans le panneau unique « Barre et icônes »
    // (l'ancien hub « Boutons et actions » de main.tsx a été retiré).
    const panel=read('BarIconsPanel.tsx');
    expect(panel).toContain('ajouter, modifier, ordonner, supprimer');
  });

  it('le créateur de skin sait aussi retirer un bouton',()=>{
    const creator=read('SkinCreator.tsx');
    expect(creator).toContain('Retirer ce bouton');
    expect(creator).toContain('onClick={removeSlot}');
  });
});
