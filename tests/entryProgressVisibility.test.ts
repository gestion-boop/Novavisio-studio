import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Entrée des visites publiques — deux sujets distincts :
 *
 * 1. AFFICHAGE (décision de Sylvain du 2026-12-17, qui remplace le correctif
 *    lenteur n°2 du 2026-12-16) : le visiteur ne doit voir AUCUNE barre de
 *    progression à l'ouverture d'une visite — ni sur le premier écran du
 *    lien public, ni dans les masques de démarrage / de chargement de
 *    l'intro, ni en cartouche par-dessus l'introduction. Seuls le rond
 *    tournant et le libellé de préparation restent visibles pendant
 *    l'attente. Le chargement lui-même ne change pas : le préchargement des
 *    médias d'entrée continue exactement comme avant, seul l'affichage de
 *    sa progression disparaît. Les barres comptées de l'éditeur (envois,
 *    imports, publication) ne sont pas concernées.
 *
 * 2. VARIANTES SERVEUR (correctif lenteur n°2, 2026-12-16, inchangé) : les
 *    variantes stockées des panoramas (thumb 640, preview 2048, web 4096)
 *    étaient injoignables sur les liens publics : la validation de chemin de
 *    la fonction Edge « nvstudio-share-media » et le RPC
 *    « nvstudio_share_media_allowed » exigeaient exactement
 *    « <hash64>.<ext> », alors qu'une variante s'écrit
 *    « <hash64>.thumb640.jpg ». Toutes les variantes recevaient un refus et
 *    le lecteur retombait sur le panorama maître entier. Correctif côté
 *    serveur (fonction Edge + SQL) : le suffixe de variante est accepté, et
 *    l'autorisation est vérifiée sur le maître déduit du chemin.
 */
const readSrc=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
const readRepo=(path:string)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

describe('progression d’entrée : aucun affichage côté visiteur (décision du 2026-12-17)',()=>{
  it('premier écran du lien public : rond tournant et libellé, aucune barre',()=>{
    const tsx=readSrc('share.tsx');
    expect(tsx).not.toContain('ProgressBar');
    expect(tsx).not.toContain('startupProgress');
    const firstpaint=tsx.slice(tsx.indexOf("phase.kind==='loading'"),tsx.indexOf("phase.kind==='expired'"));
    expect(firstpaint).toContain('nv-share-firstpaint');
    expect(firstpaint).toContain('nv-tour-startup-spinner');
    expect(firstpaint).toContain('Votre expérience immersive se prépare…');
    expect(firstpaint).not.toContain('nv-tour-startup-progress');
  });
  it('le préchargement des médias d’entrée continue, sans comptage affiché',()=>{
    const tsx=readSrc('share.tsx');
    // Le premier panorama et les médias visibles de la première pièce sont
    // toujours préchargés dès l'arrivée du snapshot…
    expect(tsx).toContain('visibleMediaOrder(snap,first)');
    expect(tsx).toContain('void fetchRef(ref)');
    // …mais plus aucun état de progression n'est tenu pour l'affichage.
    expect(tsx).not.toContain('entryProgress');
    expect(tsx).not.toContain('noteEntryProgress');
  });
  it('masques de démarrage et d’intro : rond + libellé seuls, aucun cartouche',()=>{
    const tsx=readSrc('tour.tsx');
    expect(tsx).not.toContain('ProgressBar');
    expect(tsx).not.toContain('startupProgress');
    expect(tsx).not.toContain('maskProgress');
    expect(tsx).not.toContain('nv-intro-progress');
    expect(tsx).not.toContain('nv-tour-startup-progress');
    // Le masque historique reste en place pour les visites sans introduction.
    expect(tsx).toContain('{!showIntro&&!firstPanoramaReady&&<div className="nv-tour-startup-mask"');
    const startupMask=tsx.slice(tsx.indexOf('nv-tour-startup-mask'),tsx.indexOf('</div>}',tsx.indexOf('nv-tour-startup-mask')));
    expect(startupMask).toContain('nv-tour-startup-spinner');
    expect(startupMask).toContain("ui('preparingVisit',lang)");
    const introMask=tsx.slice(tsx.indexOf('nv-intro-loading-mask'),tsx.indexOf('</div>}',tsx.indexOf('nv-intro-loading-mask')));
    expect(introMask).toContain('nv-tour-startup-spinner');
    expect(introMask).toContain('Votre expérience immersive se prépare…');
  });
  it('le CSS visiteur ne porte plus ni barre de démarrage ni cartouche d’intro',()=>{
    const css=readSrc('visitor.css');
    expect(css).toMatch(/\.tour-intro\{[^}]*z-index:200/);
    expect(css).not.toContain('.nv-intro-progress');
    expect(css).not.toContain('.nv-tour-startup-progress');
    // Le rond tournant et les masques, eux, restent.
    expect(css).toContain('.nv-tour-startup-spinner');
    expect(css).toContain('.nv-tour-startup-mask');
    expect(css).toContain('.nv-intro-loading-mask');
  });
});

describe('variantes stockées : chemins autorisés côté serveur',()=>{
  // Même motif que la fonction Edge (index.ts) : maître ou variante connue.
  const pathRe=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{64}(\.(?:thumb640|preview2048|web4096))?\.[a-z0-9]{1,8}$/;
  const base='2aca9ac2-a4ee-4a70-a7b5-68e9668fbf30/d0897801-021b-4f87-a9d6-f00150256f94/';
  const hash='87aca164fa03f2e975167a44744b0b31c0b5f0f0ba4f8ba3d2c7a5b053167600';
  it('accepte le maître et ses trois variantes stockées',()=>{
    expect(pathRe.test(base+hash+'.jpg')).toBe(true);
    expect(pathRe.test(base+hash+'.thumb640.jpg')).toBe(true);
    expect(pathRe.test(base+hash+'.preview2048.jpg')).toBe(true);
    expect(pathRe.test(base+hash+'.web4096.jpg')).toBe(true);
  });
  it('refuse les suffixes inconnus, les doubles variantes et les échappées',()=>{
    expect(pathRe.test(base+hash+'.thumb641.jpg')).toBe(false);
    expect(pathRe.test(base+hash+'.thumb640.preview2048.jpg')).toBe(false);
    expect(pathRe.test(base+'../'+hash+'.jpg')).toBe(false);
    expect(pathRe.test(base+hash.slice(1)+'.jpg')).toBe(false);
    expect(pathRe.test(base+'x/'+hash+'.jpg')).toBe(false);
  });
  it('la fonction Edge déployée porte le même motif à suffixe optionnel',()=>{
    const fn=readRepo('supabase/functions/nvstudio-share-media/index.ts');
    expect(fn).toContain('(\\.(?:thumb640|preview2048|web4096))?\\.[a-z0-9]{1,8}$');
  });
  it('le SQL d’autorisation accepte le suffixe et vérifie le maître déduit',()=>{
    const sql=readRepo('supabase/audit/share-media-variants.sql');
    expect(sql).toContain('(\\\\.(thumb640|preview2048|web4096))?\\\\.[a-z0-9]{1,8}$');
    expect(sql).toContain("replace(p_path,'.thumb640.','.')");
    expect(sql).toContain("replace(p_path,'.preview2048.','.')");
    expect(sql).toContain("replace(p_path,'.web4096.','.')");
    // Le jeton et le périmètre projet du lien restent vérifiés comme avant.
    expect(sql).toContain('nvstudio_shares');
    expect(sql).toContain('nvstudio_publications');
    expect(sql).toContain("s->>'status'='ok'");
  });
});
