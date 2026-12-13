import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

/**
 * Panneau « Mes projets Cloud » : la lenteur venait des requêtes Supabase en
 * série et de la requête révisions non bornée. Ces gardes vérifient que les
 * lectures indépendantes restent parallèles, que la liste reste triée
 * « plus récentes d'abord » dès le premier affichage, et que le rendu est
 * progressif (coupe APRÈS le tri).
 */
describe('Mes projets Cloud : rapidité et tri récent d’abord',()=>{
  it('listCloudProjects lit invitations et projets personnels en parallèle',()=>{
    const cloud=read('cloud.ts');
    expect(cloud).toContain('const [membership,ownRes]=await Promise.all([');
    expect(cloud).toContain('const [sharedRes,revisionRes,stats]=await Promise.all([');
  });
  it('la requête des révisions est bornée aux projets affichés',()=>{
    const cloud=read('cloud.ts');
    expect(cloud).toContain(".in('project_id',knownIds)");
  });
  it('la liste reste triée par dernière modification décroissante',()=>{
    const cloud=read('cloud.ts');
    expect(cloud).toContain('Date.parse(b.updated_at)-Date.parse(a.updated_at)');
    const panel=read('CloudPanel.tsx');
    expect(panel).toContain("useState<'recent'|'name'|'panos'>('recent')");
    expect(panel).toContain('(Date.parse(b.updated_at)||0)-(Date.parse(a.updated_at)||0)');
  });
  it('le panneau lance espaces et publications en même temps que la liste',()=>{
    const panel=read('CloudPanel.tsx');
    const start=panel.indexOf('const spacesPromise=listCloudSpaces()');
    const list=panel.indexOf('const projects=await listCloudProjects()');
    expect(start).toBeGreaterThan(-1);
    expect(list).toBeGreaterThan(start);
  });
  it('l’affichage progressif coupe la liste déjà triée, pas avant',()=>{
    const panel=read('CloudPanel.tsx');
    const sorted=panel.indexOf('const visible=items.filter(');
    const sliced=panel.indexOf('const renderedVisible=visible.slice(0,renderLimit)');
    expect(sorted).toBeGreaterThan(-1);
    expect(sliced).toBeGreaterThan(sorted);
  });
});
