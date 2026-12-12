import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe,expect,it} from 'vitest';

const main=readFileSync(resolve(process.cwd(),'src','main.tsx'),'utf8');

describe('visite créée avec panoramas importés',()=>{
  it('ouvre le premier panorama au lieu de remettre le panorama actif à vide',()=>{
    // Bug Cadencenarbonne : 2 panoramas importés, éditeur sur l'écran
    // d'accueil « Importer les panoramas », pied « 2 panoramas ».
    expect(main).toContain('setActiveId(startSceneId(created.scenes))');
    expect(main).toContain("premier panorama ouvert");
  });
  it('garde-fou : des panoramas visibles sans panorama actif ouvrent le premier',()=>{
    expect(main).toContain('!activeSpaceId && visibleScenes.length && !visibleIds.has(activeId)');
    expect(main).toContain('setActiveId(startSceneId(visibleScenes))');
  });
});
