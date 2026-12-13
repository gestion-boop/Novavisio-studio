import {describe,expect,it} from 'vitest';
import {createSphereNamesMemo,setSphereNames,sphereLabelHtml,sphereLabelText,sphereNamesFor} from '../src/sphereLabel';
import {visitorSceneName} from '../src/sceneDisplayName';

describe('libellé sous les sphères',()=>{
  const scenes=[{id:'a',name:'Entrée'},{id:'b',name:'  Salle <1> & "terrasse"  '},{id:'c',name:'   '}];
  it('reste désactivé par défaut',()=>{
    expect(sphereNamesFor(undefined,scenes)).toBeUndefined();
    expect(sphereNamesFor(false,scenes)).toBeUndefined();
    setSphereNames(undefined);
    expect(sphereLabelHtml('a')).toBe('');
  });
  it('associe chaque panorama à son nom et ignore les noms vides',()=>{
    expect(sphereNamesFor(true,scenes)).toEqual({a:'Entrée',b:'Salle <1> & "terrasse"'});
  });
  it('affiche le nom de la destination, protégé contre le HTML',()=>{
    setSphereNames(sphereNamesFor(true,scenes));
    expect(sphereLabelHtml('a')).toBe('<span class="nv-sphere-label">Entrée</span>');
    expect(sphereLabelHtml('b')).toContain('Salle &lt;1&gt; &amp; &quot;terrasse&quot;');
    expect(sphereLabelHtml('inconnu')).toBe('');
    expect(sphereLabelHtml(undefined)).toBe('');
    setSphereNames(undefined);
  });
  it('renvoie la même table tant que les noms ne changent pas',()=>{
    const memo=createSphereNamesMemo();
    const first=memo({a:'Entrée'});
    expect(memo({a:'Entrée'})).toBe(first);
    expect(memo({a:'Hall'})).not.toBe(first);
    expect(memo(undefined)).toBeUndefined();
  });
});

describe('libellé de sphère sans la superficie (Sylvain, 2026-12-13)',()=>{
  it('retire la mention « N m² » en fin de nom',()=>{
    expect(sphereLabelText('Séjour – entrée 58,3 m²')).toBe('Séjour – entrée');
    expect(sphereLabelText('Chambre 19,9 m²')).toBe('Chambre');
    expect(sphereLabelText('Terrasse 32,4 m²')).toBe('Terrasse');
    expect(sphereLabelText('WC 1,7 m²')).toBe('WC');
    expect(sphereLabelText('Cuisine 58.3 m2')).toBe('Cuisine');
    expect(sphereLabelText('Bureau – buanderie 6,3 m²')).toBe('Bureau – buanderie');
  });
  it('retire la mention au milieu quand un suffixe suit',()=>{
    expect(sphereLabelText('Chambre 19,5 m² – mezzanine')).toBe('Chambre – mezzanine');
  });
  it('retire le nombre décimal final isolé, reste de superficie sans « m² »',()=>{
    expect(sphereLabelText('Salle de bains – chambre 19,9')).toBe('Salle de bains – chambre');
  });
  it('laisse inchangés les noms sans superficie',()=>{
    expect(sphereLabelText('Entrée')).toBe('Entrée');
    expect(sphereLabelText('Salle de jeux')).toBe('Salle de jeux');
    expect(sphereLabelText('Extérieur – allée et portail')).toBe('Extérieur – allée et portail');
    // Un nombre entier final est un nom (Chambre 1, Salon 360), pas une superficie.
    expect(sphereLabelText('Chambre 1')).toBe('Chambre 1');
    expect(sphereLabelText('Salon 360')).toBe('Salon 360');
  });
  it('ne produit jamais un libellé vide',()=>{
    expect(sphereLabelText('58,3 m²')).toBe('58,3 m²');
    expect(sphereLabelText('')).toBe('');
    expect(sphereLabelText(undefined)).toBe('');
  });
  it('retire le suffixe technique « (PAN…) » du nom stocké avant l’allègement',()=>{
    expect(sphereLabelText('Chambre 19,9 m² (PAN024)')).toBe('Chambre');
    expect(sphereLabelText('Chambre 19,5 m² – mezzanine (PAN019)')).toBe('Chambre – mezzanine');
    expect(sphereLabelText('Terrasse 32,4 m² (PAN005)')).toBe('Terrasse');
  });
  it('doublons : même libellé affiché, distinction par les identifiants',()=>{
    const dup=[{id:'pan024',name:'Chambre 19,9 m² (PAN024)'},{id:'pan021',name:'Chambre 19,9 m² (PAN021)'}];
    expect(sphereNamesFor(true,dup)).toEqual({pan024:'Chambre',pan021:'Chambre'});
    // Les noms stockés ne sont pas modifiés.
    expect(dup[0].name).toBe('Chambre 19,9 m² (PAN024)');
    expect(dup[1].name).toBe('Chambre 19,9 m² (PAN021)');
  });
  it('la table des sphères est allégée, le nom complet reste pour l’en-tête et les listes',()=>{
    const named=[{id:'a',name:'Chambre 19,9 m²'},{id:'b',name:'Séjour – entrée 58,3 m²'},{id:'c',name:'Entrée'}];
    expect(sphereNamesFor(true,named)).toEqual({a:'Chambre',b:'Séjour – entrée',c:'Entrée'});
    // Le nom source (en-tête en haut, listes d’espaces, plans, infobulle) garde la superficie.
    expect(visitorSceneName('Chambre 19,9 m²')).toBe('Chambre 19,9 m²');
    expect(named[0].name).toBe('Chambre 19,9 m²');
    setSphereNames(sphereNamesFor(true,named));
    expect(sphereLabelHtml('a')).toBe('<span class="nv-sphere-label">Chambre</span>');
    setSphereNames(undefined);
  });
});
