import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe,expect,it} from 'vitest';
import {reconcileCategory} from '../src/novaStudioAI';

const readSrc=(rel:string)=>readFileSync(resolve(process.cwd(),'src',rel),'utf8');

describe('catégorie réconciliée avec le site analysé',()=>{
  it('corrige un brouillon repris en Immobilier pour Grill Lounge',()=>{
    expect(reconcileCategory('immobilier',false,'Grill Lounge','Steakhouse & Grillades à Narbonne',[],'https://grilllounge.fr/fr/')).toBe('restaurant');
    expect(reconcileCategory('immobilier',false,'Grill Lounge',undefined,undefined,'https://grilllounge.fr/fr/')).toBe('restaurant');
  });
  it('n’écrase jamais un choix manuel explicite',()=>{
    expect(reconcileCategory('immobilier',true,'Grill Lounge','Steakhouse & Grillades',[])).toBe('immobilier');
  });
  it('sans signal clair, ne touche pas à la catégorie actuelle',()=>{
    expect(reconcileCategory('immobilier',false,'Atelier Lumière','Bienvenue',[])).toBe('immobilier');
    expect(reconcileCategory('autre',false,'Atelier Lumière','Bienvenue',[])).toBe('autre');
  });
});

describe('panneau Outils en plein écran',()=>{
  it('le rideau Outils du plein écran de création descend jusqu’en bas avec défilement interne',()=>{
    const css=readSrc('style.css');
    expect(css).toContain('.nv-fs-topbar .nv-tools-curtain.is-open{height:calc(100vh - 84px);height:calc(100dvh - 84px');
    expect(css).toMatch(/\.nv-fs-topbar \.nv-tools-curtain\{[^}]*overflow-y:auto;overscroll-behavior:contain/);
  });
  it('la hauteur du rideau plein écran ne dépend plus du mode fenêtré',()=>{
    const main=readSrc('main.tsx');
    expect(main).toContain('window.innerHeight-84');
    expect(main).toContain("document.addEventListener('fullscreenchange',fit)");
  });
  it('le dialogue Outils du plein écran du logiciel prend toute la hauteur dynamique',()=>{
    expect(readSrc('webDesktopTools.css')).toContain('height:100dvh');
  });
});

describe('assistant de création : croix fixe et réinitialisation',()=>{
  it('la croix est statique dans la colonne centrale du bandeau, sans déplacement au clic',()=>{
    const css=readSrc('novaStudioAI.css');
    expect(css).toMatch(/\.nv-ai-close-btn\{position:static;grid-column:2;justify-self:center/);
    expect(css).toContain('.nv-ai-close-btn:active{transform:none!important}');
    expect(css).not.toContain('.nv-ai-close-btn{position:absolute;top:50%');
  });
  it('Échap ferme l’assistant et le bouton Réinitialiser la fiche existe à l’étape Analyse',()=>{
    const tsx=readSrc('NovaStudioAIAssistant.tsx');
    expect(tsx).toContain("event.key === 'Escape'");
    expect(tsx).toContain('Réinitialiser la fiche');
    expect(tsx).toContain('const resetFiche = () => {');
    expect(tsx).toContain('categoryManual');
  });
});

describe('assistant de création : pied toujours visible',()=>{
  it('en-tête, étapes et pied sont non compressibles, seul le corps défile',()=>{
    const css=readSrc('novaStudioAI.css');
    // Sans flex:none, le pied (base de contenu) absorbait tout le
    // rétrécissement face au corps en flex:1 (base 0) : boutons coupés.
    expect(css).toMatch(/\.nv-ai-header,\s*\.nv-ai-progress,\s*\.nv-ai-footer\s*\{\s*flex:\s*none;/);
    expect(css).toMatch(/\.nv-ai-body\s*\{[^}]*flex:\s*1 1 auto;[^}]*min-height:\s*0;/);
    expect(css).toMatch(/\.nv-ai-footer\{[^}]*flex:none;/);
  });
  it('la fenêtre tient dans la hauteur visible, fond non défilant',()=>{
    const css=readSrc('novaStudioAI.css');
    expect(css).toContain('max-height:calc(100dvh - 28px)');
    expect(css).toMatch(/\.nv-ai-overlay\{[^}]*overflow:hidden\}/);
  });
});
