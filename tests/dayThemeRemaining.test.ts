import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('mode jour : les surfaces encore sombres suivent le thème',()=>{
  const css=read('editorTheme.css');

  it('les notifications et les cartes de réglages ont un fond clair',()=>{
    for(const selector of ['.nv-bell-menu.nv-pilot-bell','.nv-pilot-update','.nv-bar-uniform','.nv-novagen-videos','.scene-audio-settings','.photo-upload-dropzone','.nv-inspector-section','.nv-more','.nv-navigation-edit-card']){
      expect(css).toContain(selector);
    }
    expect(css).toContain('background:var(--nv-editor-card,#f4f7f7)!important');
    expect(css).toContain('color:var(--nv-editor-ink,#14272c)!important');
  });

  it('la barre latérale et les cartes de panoramas sont lisibles',()=>{
    for(const selector of ['.nv-studio-pro .left>.import','.nv-scene-search','.nv-scene-filter','.nv-studio-pro .scene-slot .scene.active','.nv-studio-pro .nv-scene-description strong']){
      expect(css).toContain(selector);
    }
    expect(css).toContain('background:var(--nv-editor-surface,#fff)!important');
    expect(css).toContain('color:var(--nv-editor-secondary,#5d7076)!important');
  });

  it('les correctifs ne s’appliquent pas au mode nuit',()=>{
    const dayBlock=css.slice(css.indexOf(':root:not([data-nv-editor-theme="night"]) :is(.nv-bell-menu'));
    const rules=[...dayBlock.matchAll(/([^{}]+)\{[^{}]*\}/g)];
    expect(rules.length).toBeGreaterThan(0);
    for(const rule of rules)expect(rule[1]).toContain(':root:not([data-nv-editor-theme="night"])');
  });
});
