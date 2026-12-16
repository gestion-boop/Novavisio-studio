import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {applySkin,captureSkin,validateSkin,type Skin} from '../src/skins';
import {defaultBarStyle,newProject,type StudioProject} from '../src/storage';

/**
 * Disposition de la barre portée par les skins (évolution du 2026-12-16, demandée par
 * Sylvain : « mets la pilule » dans le skin « Airbnb », boutons Photo / Panoramas /
 * Réservation / Infos et Plan en haut à droite).
 * Les deux réglages vivent là où vivent déjà boutons et couleurs du skin :
 * appearance.barStyle.barrePilule et appearance.barStyle.planHautDroite (les mêmes
 * flags que les options par projet). Le formulaire de création de skin les expose en
 * cases à cocher ; à l'application, ils sont recopiés dans le barStyle du projet.
 * Rétrocompatibilité stricte : un skin qui ne définit pas ces champs (tous les skins
 * existants) ne change pas la disposition du projet auquel on l'applique.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

function skinAvecDisposition(barrePilule?:boolean,planHautDroite?:boolean):Skin{
  const source=newProject();
  source.barStyle={...defaultBarStyle(),
    ...(barrePilule!==undefined?{barrePilule}:{}),
    ...(planHautDroite!==undefined?{planHautDroite}:{})};
  return validateSkin(captureSkin(source,'Skin disposition test'));
}
function projetAvecDisposition(barrePilule?:boolean,planHautDroite?:boolean):StudioProject{
  const project=newProject();
  project.barStyle={...defaultBarStyle(),
    ...(barrePilule!==undefined?{barrePilule}:{}),
    ...(planHautDroite!==undefined?{planHautDroite}:{})};
  return project;
}

describe('skin : la disposition vit dans appearance.barStyle et survit à la sérialisation',()=>{
  it('captureSkin transmet les deux réglages du projet source au skin',()=>{
    const skin=skinAvecDisposition(true,true);
    expect(skin.appearance.barStyle.barrePilule).toBe(true);
    expect(skin.appearance.barStyle.planHautDroite).toBe(true);
  });

  it('validateSkin et l’aller-retour JSON conservent les deux réglages',()=>{
    const skin=skinAvecDisposition(true,false);
    const relu=validateSkin(JSON.parse(JSON.stringify(skin)));
    expect(relu.appearance.barStyle.barrePilule).toBe(true);
    expect(relu.appearance.barStyle.planHautDroite).toBe(false);
  });

  it('un skin sans les champs reste sans les champs après validation et JSON',()=>{
    const skin=skinAvecDisposition();
    expect(skin.appearance.barStyle.barrePilule).toBeUndefined();
    expect(skin.appearance.barStyle.planHautDroite).toBeUndefined();
    const relu=validateSkin(JSON.parse(JSON.stringify(skin)));
    expect(relu.appearance.barStyle.barrePilule).toBeUndefined();
    expect(relu.appearance.barStyle.planHautDroite).toBeUndefined();
  });
});

describe('applySkin : recopie de la disposition du skin dans le barStyle du projet',()=>{
  it('un skin avec les deux options cochées les pose sur un projet qui ne les avait pas',()=>{
    const next=applySkin(projetAvecDisposition(),skinAvecDisposition(true,true));
    expect(next.barStyle.barrePilule).toBe(true);
    expect(next.barStyle.planHautDroite).toBe(true);
  });

  it('un skin avec les options explicitement décochées les retire du projet',()=>{
    const next=applySkin(projetAvecDisposition(true,true),skinAvecDisposition(false,false));
    expect(next.barStyle.barrePilule).toBe(false);
    expect(next.barStyle.planHautDroite).toBe(false);
  });

  it('chaque réglage est recopié indépendamment de l’autre',()=>{
    const next=applySkin(projetAvecDisposition(false,true),skinAvecDisposition(true));
    expect(next.barStyle.barrePilule).toBe(true);
    // planHautDroite absent du skin : celui du projet (true) est conservé.
    expect(next.barStyle.planHautDroite).toBe(true);
  });

  it('rétrocompatibilité : un skin sans les champs conserve la disposition du projet',()=>{
    const next=applySkin(projetAvecDisposition(true,true),skinAvecDisposition());
    expect(next.barStyle.barrePilule).toBe(true);
    expect(next.barStyle.planHautDroite).toBe(true);
  });

  it('rétrocompatibilité : un skin sans les champs sur un projet sans disposition ne crée rien',()=>{
    const next=applySkin(projetAvecDisposition(),skinAvecDisposition());
    expect(next.barStyle.barrePilule).toBeUndefined();
    expect(next.barStyle.planHautDroite).toBeUndefined();
  });

  it('le reste du barStyle continue de venir du skin, comme avant',()=>{
    const skin=skinAvecDisposition(true,true);
    skin.appearance.barStyle.button='#305090';
    skin.appearance.barStyle.background='#ffffff';
    const next=applySkin(projetAvecDisposition(),skin);
    expect(next.barStyle.button).toBe('#305090');
    expect(next.barStyle.background).toBe('#ffffff');
  });
});

describe('formulaire de création de skin : les deux cases de disposition',()=>{
  it('SkinCreator expose les cases barrePilule et planHautDroite, décochées sauf si le style les porte',()=>{
    const creator=read('SkinCreator.tsx');
    expect(creator).toContain('checked={style.barrePilule===true}');
    expect(creator).toContain('checked={style.planHautDroite===true}');
    expect(creator).toContain('Barre pilule : barre du bas blanche en pilule');
    expect(creator).toContain('Bouton Plan en haut à droite');
  });

  it('les cases écrivent dans le barStyle sauvegardé dans l’apparence du skin',()=>{
    const creator=read('SkinCreator.tsx');
    expect(creator).toContain('barStyle:{...style}');
    expect(creator).toContain('barrePilule:e.target.checked');
    expect(creator).toContain('planHautDroite:e.target.checked');
  });
});
