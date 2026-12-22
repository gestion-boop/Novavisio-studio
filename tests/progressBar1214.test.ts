import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {progressPercent,progressText} from '../src/progress';

/**
 * Barre de progression des chargements (demandée par Sylvain le 2026-12-14,
 * capture à l'appui : « Chargement des médias 46/70... » en micro-texte en bas
 * du panneau Cloud, erreur en texte brut) :
 * - un composant réutilisable affiche la part chargée (X/Y · %) dans le
 *   design blanc/bleu (dégradé pétrole → turquoise), jour et nuit ;
 * - les opérations Cloud comptées (médias chargés à l'ouverture, fichiers
 *   envoyés à l'enregistrement, panoramas remplacés) émettent leur X/Y avec
 *   le message texte historique, sans casser les anciens consommateurs ;
 * - en cas d'échec en route, la barre reste figée en ambre à côté de
 *   l'erreur : jamais un faux 100 % ;
 * - sans total connu, pas de pourcentage inventé : mode indéterminé.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('barre de progression : calculs',()=>{
  it('calcule le pourcentage arrondi et le libellé X/Y',()=>{
    expect(progressPercent(46,70)).toBe(66);
    expect(progressText(46,70)).toBe('46/70 · 66 %');
    expect(progressPercent(0,70)).toBe(0);
    expect(progressPercent(70,70)).toBe(100);
    expect(progressText(1,3)).toBe('1/3 · 33 %');
  });
  it('borne le pourcentage entre 0 et 100',()=>{
    expect(progressPercent(80,70)).toBe(100);
    expect(progressPercent(-4,70)).toBe(0);
  });
  it('total inconnu ou invalide : aucun pourcentage inventé',()=>{
    expect(progressPercent(3,0)).toBeNull();
    expect(progressPercent(3,-2)).toBeNull();
    expect(progressPercent(Number.NaN,70)).toBeNull();
    expect(progressPercent(3,Number.POSITIVE_INFINITY)).toBeNull();
    expect(progressText(3,0)).toBeNull();
  });
});

describe('barre de progression : composant et design',()=>{
  it('le composant expose un progressbar accessible, déterminé ou indéterminé',()=>{
    const tsx=read('ProgressBar.tsx');
    expect(tsx).toContain('role="progressbar"');
    expect(tsx).toContain("'aria-valuenow':pct");
    expect(tsx).toContain('is-indeterminate');
    expect(tsx).toContain('is-frozen');
    expect(tsx).toContain("tone==='warning'?' is-warning':''");
  });
  it('le remplissage suit le dégradé pétrole → turquoise de la charte, jour et nuit',()=>{
    const css=read('progressBar.css');
    expect(css).toMatch(/\.nv-progress-fill\{[^}]*background:linear-gradient\(90deg,#0a2e37,#0d4a57,#0e7d8c\)/);
    expect(css).toMatch(/:root\[data-nv-editor-theme="night"\] \.nv-progress-fill\{background:linear-gradient\(90deg,#0d4a57,#0e7d8c,#35b6c9\)\}/);
    expect(css).toMatch(/\.nv-progress-track\{[^}]*background:var\(--nv-editor-card/);
  });
  it('le ton warning est ambre, et le mouvement réduit coupe l’animation',()=>{
    const css=read('progressBar.css');
    expect(css).toMatch(/\.nv-progress\.is-warning \.nv-progress-fill\{background:linear-gradient\(90deg,#b45309,#f59e0b\)\}/);
    expect(css).toMatch(/@media \(prefers-reduced-motion:reduce\)\{\s*\.nv-progress-fill\{transition:none\}/);
    expect(css).toContain('.nv-progress-fill.is-indeterminate{animation:none');
  });
  it('la zone de pied de panneau est un cartouche visible, pas un micro-texte',()=>{
    const css=read('progressBar.css');
    expect(css).toMatch(/\.nv-progress-zone\{[^}]*border:1px solid var\(--nv-editor-line/);
    expect(css).toMatch(/\.nv-progress-zone \.nv-progress-label\{font-size:13\.5px/);
  });
});

describe('barre de progression : émissions comptées du Cloud',()=>{
  it('le chargement des médias émet son X/Y (ouverture de visite)',()=>{
    const ts=read('cloud.ts');
    expect(ts).toContain("onProgress('Chargement des médias '+completed+'/'+refs.length+'…',{done:completed,total:refs.length})");
    expect(ts).toContain("{done:0,total:refs.length}");
    expect(ts).toContain("… (nouvel essai)',{done:completed,total:refs.length})");
  });
  it('l’envoi des fichiers et des panoramas émet aussi son X/Y',()=>{
    const ts=read('cloud.ts');
    expect(ts).toContain("onProgress('Envoi des fichiers utiles '+n+'/'+todo+'…',{done:n,total:todo})");
    expect(ts).toContain("onProgress('Envoi des panoramas '+(i+1)+'/'+files.length+'…',{done:i+1,total:files.length})");
  });
  it('les signatures Cloud et Partager transportent le compteur sans casser le texte',()=>{
    const ts=read('cloud.ts');
    expect(ts).toContain('onProgress:ProgressHandler');
    expect(ts).not.toMatch(/hydrateSnapshot\(snapshot:StudioProject,onProgress:\(msg:string\)=>void\)/);
    const share=read('share.ts');
    expect(share).toContain('onProgress:ProgressHandler');
  });
});

describe('barre de progression : branchements dans les panneaux',()=>{
  it('panneau Cloud : la barre suit le compteur, et l’échec la fige en ambre à côté de l’erreur',()=>{
    const tsx=read('CloudPanel.tsx');
    expect(tsx).toContain("import {ProgressBar} from './ProgressBar';");
    expect(tsx).toContain('const reportProgress=(msg:string,c?:ProgressCounts)=>{setBusy(msg);if(c)setLoadCounts(c);};');
    expect(tsx).toContain('openCloudProject(item.id,(msg,counts)=>{if(!cancelled())reportProgress(msg,counts);},');
    expect(tsx).toContain('progress={loadCounts}');
    expect(tsx).toContain('if(cancelled())return;');
    expect(tsx).toContain('<ProgressBar done={loadCounts?.done} total={loadCounts?.total} label={busy}/>');
    // Succès : le compteur est effacé. Échec : le catch ne l'efface PAS,
    // la barre reste figée en warning avec le message d'erreur.
    expect(tsx).toContain('try{await task();setLoadCounts(null);}catch(e){setError(e instanceof Error?e.message:String(e));}');
    expect(tsx).toContain('Opération interrompue à {loadCounts.done}/{loadCounts.total}');
    expect(tsx).toContain('tone="warning"');
    // L'ancien micro-texte seul a disparu du pied du panneau.
    expect(tsx).not.toContain('{busy&&<p className="status-adding">{busy}</p>}');
  });
  it('panneau Partager : publication et lien public pilotent la barre',()=>{
    const tsx=read('SharePanel.tsx');
    expect(tsx).toContain('createShareLink(project,link,days,reportProgress,!space)');
    expect(tsx).toContain('publishPermanent(project,link,reportProgress,!space)');
    expect(tsx).toContain('<ProgressBar done={counts?.done} total={counts?.total} label={busy}/>');
  });
  it('espaces : ouverture et envoi Cloud pilotent la barre, figée en cas d’erreur',()=>{
    const tsx=read('SpacesActions.tsx');
    expect(tsx).toContain('openCloudProject(target.id,reportProgress)');
    expect(tsx).toContain('saveWorking(merged.project,opened.link,reportProgress)');
    expect(tsx).toContain('tone="warning"');
  });
  it('téléchargement ZIP des médias et import de photos : compteurs déjà numériques branchés',()=>{
    const dl=read('MediaDownloadSettings.tsx');
    expect(dl).toContain('setCounts({done:d,total:t})');
    expect(dl).toContain('<ProgressBar done={counts?.done} total={counts?.total} label={busy}/>');
    const client=read('ClientPanel.tsx');
    expect(client).toContain('setImportCounts({done,total})');
    expect(client).toContain('<ProgressBar done={importCounts?.done} total={importCounts?.total} label={importing}/>');
  });
});
