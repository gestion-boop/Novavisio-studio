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
    expect(cloud).toContain('const [sharedRes,revRows]=await Promise.all([');
  });
  it('la requête des révisions est bornée aux projets affichés',()=>{
    const cloud=read('cloud.ts');
    expect(cloud).toContain(".in('project_id',knownIds)");
  });
  it('la requête des révisions ne projette plus le snapshot de chaque révision',()=>{
    // Le gros des ~12 s : les projections snapshot->clientProfile forçaient
    // Postgres à décompresser le snapshot complet de CHAQUE révision. La
    // requête de masse ne lit que des colonnes fines ; le nom/logo de repli
    // est lu sur la seule dernière révision des projets concernés.
    const cloud=read('cloud.ts');
    expect(cloud).toContain(".select('project_id,revision,created_at')");
    expect(cloud).toContain(".eq('project_id',id).order('revision',{ascending:false}).limit(1)");
  });
  it('les statistiques ne bloquent plus la liste quand onStats est fourni',()=>{
    const cloud=read('cloud.ts');
    expect(cloud).toContain('void statsPromise.then(');
    expect(cloud).toContain('if(opts?.onStats)');
    const panel=read('CloudPanel.tsx');
    expect(panel).toContain('onStats:mergeStats');
  });
  it('le panneau n’utilise pas auth.getUser() quand la session est déjà connue',()=>{
    const panel=read('CloudPanel.tsx');
    expect(panel).toContain('listCloudProjects({user:authUserRef.current??undefined');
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
    const list=panel.indexOf('const projects=await listCloudProjects({');
    expect(start).toBeGreaterThan(-1);
    expect(list).toBeGreaterThan(start);
  });
  it('le panneau ne charge pas deux fois la liste à l’ouverture',()=>{
    // getSession + onAuthStateChange (INITIAL_SESSION) déclenchaient chacun
    // un chargement complet en parallèle ; un seul bootstrap par compte.
    const panel=read('CloudPanel.tsx');
    expect(panel).toContain('if(bootstrappedFor.current===session.user.id)return;');
    expect(panel).toContain('if(refreshState.current.running){refreshState.current.queued=true;return;}');
  });
  it('le panneau réaffiche la dernière liste connue pendant le chargement',()=>{
    const panel=read('CloudPanel.tsx');
    expect(panel).toContain("const PROJECTS_CACHE_KEY='nvstudio-cloud-projects-cache-v1';");
    const cached=panel.indexOf('const cached=readProjectsCache(');
    const bootRefresh=panel.indexOf('void refresh();',cached);
    expect(cached).toBeGreaterThan(-1);
    expect(bootRefresh).toBeGreaterThan(cached);
    expect(panel).toContain('writeProjectsCache(email,projects)');
  });
  it('l’affichage progressif coupe la liste déjà triée, pas avant',()=>{
    const panel=read('CloudPanel.tsx');
    const sorted=panel.indexOf('const visible=items.filter(');
    const sliced=panel.indexOf('const renderedVisible=visible.slice(0,renderLimit)');
    expect(sorted).toBeGreaterThan(-1);
    expect(sliced).toBeGreaterThan(sorted);
  });
});
