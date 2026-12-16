import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Correctif lenteur n°2 (2026-12-16) — deux trous prouvés par la mesure sur le
 * lien public réel (Figurotta), après le correctif n°1 :
 *
 * 1. La barre de progression comptée du correctif n°1 n'était branchée que
 *    dans le masque de démarrage de tour.tsx, rendu seulement si
 *    « !showIntro && !firstPanoramaReady ». Pour une visite avec introduction
 *    (externe ou native), showIntro reste vrai pendant tout le chargement
 *    d'entrée : le masque ne s'affiche pratiquement jamais, et les écrans
 *    réellement vus pendant l'attente (premier écran du lien public, masque
 *    de chargement de l'intro) n'avaient qu'un rond tournant. Correctif : une
 *    barre sur chaque écran d'attente — indéterminée tant qu'aucun total
 *    honnête n'existe (jamais de faux pourcentage), comptée dès que la
 *    progression d'entrée est connue, y compris en cartouche par-dessus
 *    l'introduction jusqu'à l'arrivée du premier panorama.
 *
 * 2. Les variantes stockées des panoramas (thumb 640, preview 2048, web 4096)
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

describe('progression d’entrée : visible sur les écrans réellement affichés',()=>{
  it('premier écran du lien public : barre indéterminée (aucun total inventé)',()=>{
    const tsx=readSrc('share.tsx');
    expect(tsx).toContain("import {ProgressBar} from './ProgressBar';");
    const firstpaint=tsx.slice(tsx.indexOf("phase.kind==='loading'"),tsx.indexOf("phase.kind==='expired'"));
    expect(firstpaint).toContain('nv-share-firstpaint');
    expect(firstpaint).toContain('<ProgressBar label="Votre expérience immersive se prépare…"/>');
    // Pas de compteur sur cet écran : le snapshot n'est pas encore arrivé.
    expect(firstpaint).not.toContain('done={');
  });
  it('masque de chargement de l’intro : barre comptée si connue, indéterminée sinon',()=>{
    const tsx=readSrc('tour.tsx');
    const mask=tsx.slice(tsx.indexOf('nv-intro-loading-mask'),tsx.indexOf('</div>}',tsx.indexOf('nv-intro-loading-mask')));
    expect(mask).toContain('ProgressBar');
    expect(mask).toContain('done={maskProgress.done}');
    expect(mask).toContain('total={maskProgress.total}');
    expect(mask).toContain('<ProgressBar label="Votre expérience immersive se prépare…"/>');
  });
  it('pendant l’intro : cartouche de progression comptée jusqu’au premier panorama',()=>{
    const tsx=readSrc('tour.tsx');
    expect(tsx).toContain('showIntro&&!firstPanoramaReady&&maskProgress&&(!project.introUrl||introFrameReady)');
    expect(tsx).toContain('className="nv-intro-progress"');
    // Le masque historique reste en place pour les visites sans introduction.
    expect(tsx).toContain('{!showIntro&&!firstPanoramaReady&&<div className="nv-tour-startup-mask"');
  });
  it('le cartouche passe au-dessus de l’intro et reste lisible sur fond clair',()=>{
    const css=readSrc('visitor.css');
    expect(css).toMatch(/\.tour-intro\{[^}]*z-index:200/);
    expect(css).toMatch(/\.nv-intro-progress\{[^}]*z-index:220/);
    expect(css).toMatch(/\.nv-intro-progress\{[^}]*background:rgba\(8,23,34,\.85\)/);
    expect(css).toMatch(/\.nv-intro-progress\{[^}]*pointer-events:none/);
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
