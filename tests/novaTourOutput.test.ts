import {describe,it,expect} from 'vitest';
import JSZip from 'jszip';
import {createNovaTourOutputZip} from '../src/novaTourOutput';
describe('NovaTour dossier output',()=>{
 const url='https://novavisio-studio.vercel.app/share.html?t='+'a'.repeat(64);
 it('contient uniquement le wrapper stable dans output/index.html',async()=>{
    const blob=await createNovaTourOutputZip(url,'Prestige & Spa');
    const zip=await JSZip.loadAsync(await blob.arrayBuffer());
    expect(Object.keys(zip.files).filter(k=>!zip.files[k].dir)).toEqual(['output/index.html']);
    const html=await zip.file('output/index.html')!.async('string');
    expect(html).toContain(url);expect(html).toContain('Prestige &amp; Spa');
    expect(html).not.toContain('external_intro=1');
 });
 it('refuse une URL arbitraire ou un token incorrect',async()=>{
    await expect(createNovaTourOutputZip('https://example.com/share.html?t='+'a'.repeat(64),'x')).rejects.toThrow();
    await expect(createNovaTourOutputZip('https://novavisio-studio.vercel.app/share.html?t=abc','x')).rejects.toThrow();
 });
});
