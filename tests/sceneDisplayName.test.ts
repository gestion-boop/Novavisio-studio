import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe,expect,it} from 'vitest';
import {cleanNavigationTitle,displaySceneName,isTechnicalSceneName,navigationTitleFor,stripTechnicalNameSuffix,visitorSceneName} from '../src/sceneDisplayName';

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

describe('suffixe technique « (PAN…) » dans le nom stocké (Sylvain, 2026-12-13)',()=>{
  it('retire la référence du fichier source à l’affichage, sans toucher aux données',()=>{
    expect(stripTechnicalNameSuffix('Chambre 19,9 m² (PAN024)')).toBe('Chambre 19,9 m²');
    expect(stripTechnicalNameSuffix('Séjour – entrée 58,3 m² (PAN 006)')).toBe('Séjour – entrée 58,3 m²');
    expect(stripTechnicalNameSuffix('Garage 16,2 m² (PR0220-PAN013)')).toBe('Garage 16,2 m²');
    expect(stripTechnicalNameSuffix('Terrasse (IMG_4021)')).toBe('Terrasse');
    expect(displaySceneName('Chambre 19,9 m² (PAN024)')).toBe('Chambre 19,9 m²');
    expect(visitorSceneName('Chambre 19,9 m² (PAN024)')).toBe('Chambre 19,9 m²');
  });
  it('garde les vrais compléments entre parenthèses et les noms normaux',()=>{
    expect(stripTechnicalNameSuffix('Chambre (rez-de-chaussée)')).toBe('Chambre (rez-de-chaussée)');
    expect(stripTechnicalNameSuffix('Salon (360)')).toBe('Salon (360)');
    expect(stripTechnicalNameSuffix('Pièce (19,9 m²)')).toBe('Pièce (19,9 m²)');
    expect(stripTechnicalNameSuffix('Chambre 19,9 m²')).toBe('Chambre 19,9 m²');
    expect(stripTechnicalNameSuffix('Entrée')).toBe('Entrée');
    // Nom réduit au seul suffixe : conservé tel quel, le repli visiteur prend le relais.
    expect(stripTechnicalNameSuffix('(PAN024)')).toBe('(PAN024)');
    expect(visitorSceneName('(PAN024)')).toBe('Panorama');
  });
  it('les doublons restent distinguables en interne mais s’affichent sans suffixe',()=>{
    const a=displaySceneName('Chambre 19,9 m² (PAN024)');
    const b=displaySceneName('Chambre 19,9 m² (PAN021)');
    expect(a).toBe('Chambre 19,9 m²');
    expect(b).toBe('Chambre 19,9 m²');
  });
  it('infobulle de liaison : jamais de « (PAN…) »',()=>{
    expect(cleanNavigationTitle('Aller vers Chambre 19,9 m² (PAN024)')).toBe('Aller vers Chambre 19,9 m²');
    expect(cleanNavigationTitle('Retour vers Chambre (PAN024)','Chambre (PAN024)')).toBe('Retour vers Chambre');
  });
  it('titre visiteur et galerie du casque passent par le nom nettoyé',()=>{
    expect(readSrc('tour.tsx')).toContain('displaySceneName(visitLabel(current.name');
    expect(readSrc('vr.ts')).toContain('displaySceneName(label)');
    expect(readSrc('main.tsx')).toContain('displaySceneName(s.name)');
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
