import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('barre en vague du Studio',()=>{
  const css=read('novastudioWhiteBlue.css');
  const preview=read('devicePreview.css');

  it('réserve une ligne sous le panorama dans l’éditeur',()=>{
    const dock=css.match(/\.nv-studio-pro \.toolbar\.nv-dock\.nv-dock-creation-only\{([^}]*)\}/)?.[1];
    expect(dock).toContain('position:relative');
    expect(dock).toContain('flex:0 0 64px');
    expect(dock).not.toContain('position:absolute');
    expect(dock).toContain('background:none');
    expect(css).toContain('margin-block-end:-64px');
  });
  it('utilise la même vague décorative, sans bloquer les clics',()=>{
    expect(read('CreationToolbar.tsx')).toContain('<StudioDockWave/>');
    expect(read('PreviewQuickSettings.tsx')).toContain('<StudioDockWave/>');
    expect(preview).toMatch(/\.nv-studio-dock-wave\{[^}]*pointer-events:none/);
    expect(read('StudioDockWave.tsx')).toContain('aria-hidden="true"');
    expect(read('StudioDockWave.tsx')).toContain('fill="none" stroke="var(--nv-novatour-wave-blue,#278299)"');
    expect(read('StudioDockWave.tsx')).toMatch(/data-wave-fill=""[^>]*fill="#fff"/);
    expect(read('StudioDockWave.tsx')).not.toContain('<rect');
  });
  it('ne remet pas le liseré rectangulaire ni un fond de pilule flottante',()=>{
    expect(css).toMatch(/\.nv-studio-pro \.toolbar\.nv-dock\.nv-dock-creation-only::after\{display:none\}/);
    expect(css).toMatch(/\.nv-dock-creation-only \.nv-dock-row\{[^}]*background:none[^}]*box-shadow:none/);
  });
  it('conserve la barre visiteur au bas de la vraie vue',()=>{
    expect(css).toMatch(/\.view-area:not\(:fullscreen\):not\(\.nv-creation-fullscreen-fallback\) \.visitor-bottom-bar\{bottom:calc\(64px \+ max\(14px/);
    expect(css).toMatch(/\.view-area:has\(\.mode-active-pill\)[^{]*\.visitor-bottom-bar\{visibility:hidden\}/);
  });
  it('maintient les commandes hors du lecteur de la visite',()=>{
    expect(read('DevicePreviewFrame.tsx')).toContain('<footer className="nv-preview-dock" ref={dock}>');
    expect(read('visitor.tsx')).not.toContain('StudioDockWave');
  });
});
