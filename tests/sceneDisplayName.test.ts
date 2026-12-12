import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe,expect,it} from 'vitest';
import {cleanNavigationTitle,isTechnicalSceneName,navigationTitleFor,visitorSceneName} from '../src/sceneDisplayName';

const readSrc=(rel:string)=>readFileSync(resolve(process.cwd(),'src',rel),'utf8');

describe('nom de panorama affichable côté visiteur',()=>{
  it('reconnaît les noms de fichier techniques',()=>{
    expect(isTechnicalSceneName('CAM02972G0-PR0220-PAN032')).toBe(true);
    expect(isTechnicalSceneName('IMG_4021')).toBe(true);
    expect(isTechnicalSceneName('DSC_0102.jpg')).toBe(true);
    expect(isTechnicalSceneName('PR0220-PAN032')).toBe(true);
    expect(isTechnicalSceneName('')).toBe(true);
  });
  it('garde les vrais noms d’espace',()=>{
    expect(isTechnicalSceneName('Terrasse')).toBe(false);
    expect(isTechnicalSceneName('Chambre 1')).toBe(false);
    expect(isTechnicalSceneName('Salle à manger')).toBe(false);
    expect(isTechnicalSceneName('Chambre1')).toBe(false);
    expect(visitorSceneName('Terrasse')).toBe('Terrasse');
  });
  it('remplace un nom technique par un libellé propre',()=>{
    expect(visitorSceneName('CAM02972G0-PR0220-PAN032')).toBe('Panorama');
    expect(visitorSceneName('CAM02972G0-PR0220-PAN032','Retour')).toBe('Retour');
  });
});

describe('infobulle du point de liaison',()=>{
  it('ne montre jamais le nom de fichier de la destination',()=>{
    expect(cleanNavigationTitle('Retour vers CAM02972G0-PR0220-PAN032')).toBe('Retour');
    expect(cleanNavigationTitle('Aller vers CAM02972G0-PR0220-PAN032')).toBe('Panorama suivant');
    expect(cleanNavigationTitle('CAM02972G0-PR0220-PAN032')).toBe('Panorama suivant');
  });
  it('affiche le vrai nom quand la scène est renommée',()=>{
    expect(cleanNavigationTitle('Retour vers CAM02972G0-PR0220-PAN032','Terrasse')).toBe('Retour vers Terrasse');
    expect(cleanNavigationTitle('Retour vers Terrasse')).toBe('Retour vers Terrasse');
    expect(cleanNavigationTitle('Aller vers…')).toBe('Aller vers…');
  });
  it('titre créé propre dès la pose de la flèche',()=>{
    expect(navigationTitleFor('Terrasse')).toBe('Aller vers Terrasse');
    expect(navigationTitleFor('CAM02972G0-PR0220-PAN032')).toBe('Panorama suivant');
  });
  it('infobulles visiteur et éditeur nettoyées',()=>{
    expect(readSrc('tour.tsx')).toContain("cleanNavigationTitle(pick(h.title,h.titleTranslations,lang))");
    expect(readSrc('EditorPanorama.tsx')).toContain('cleanNavigationTitle(h.title)');
    expect(readSrc('sphereLabel.ts')).toContain('visitorSceneName(nameOf(scene)');
    expect(readSrc('gallery.tsx')).toContain('visitorSceneName(scene.name');
  });
});

describe('renommage évident dans l’éditeur',()=>{
  it('bouton Renommer visible sous chaque vignette panorama',()=>{
    const main=readSrc('main.tsx');
    expect(main).toContain('className="nv-scene-rename"');
    expect(main).toContain('✎ Renommer</button>');
    expect(main).toContain('className="nv-side-preview-rename"');
    expect(readSrc('style.css')).toContain('.scene-slot .nv-scene-rename');
  });
  it('libellé visible au-dessus des champs nom de l’assistant',()=>{
    const assistant=readSrc('NovaStudioAIAssistant.tsx');
    expect(assistant).toContain('<span>Nom du panorama</span>');
    expect(assistant).toContain('<span>Nom de la photo</span>');
    expect(assistant).toContain('<span>Nom du plan</span>');
  });
});
