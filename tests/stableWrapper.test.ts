import {describe,expect,it} from 'vitest';
import {wrapperHtml} from '../src/share';

describe('index.html stable pour NovaTour',()=>{
  const url='https://novavisio-studio.vercel.app/share.html?t=abc';
  it('sans intro intégrée : la visite seule, la visite affiche elle-même son intro',()=>{
    const html=wrapperHtml(url,'Le Gaia','',6);
    expect(html).toContain('share.html?t=abc');
    expect(html).not.toContain('external_intro');
    expect(html).not.toContain('id="nv-intro-layer"');
  });
  it('avec intro intégrée : l\'intro est préchargée et la visite ne remontre pas la sienne',()=>{
    const html=wrapperHtml(url,'Le Gaia','https://novavisio-studio.vercel.app/gaia-intro/',6);
    expect(html).toContain('external_intro=1');
    expect(html).toContain('gaia-intro');
  });
});
