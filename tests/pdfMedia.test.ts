import {describe,expect,it} from 'vitest';
import JSZip from 'jszip';
import {addPdf} from '../src/exportTour';
import {mediaSlots} from '../src/cloud';
import {resolveLink} from '../src/mediaLinks';
import {assertPdfFile,isSafePdfData,PDF_MAX_BYTES,pdfPlaceholder} from '../src/pdfMedia';
import {bottomBarWithPhotos,projectForSpaceExport} from '../src/spaces';
import {isSafeMediaLinkItem,newProject,validateProject,type MediaLinkItem} from '../src/storage';

const doc:MediaLinkItem={id:'pdf',kind:'pdf',name:'Plan du musée',url:'',provider:'local',data:pdfPlaceholder};
const direct={...doc,provider:'web' as const,data:undefined,url:'https://example.test/plan.pdf'};
const png:MediaLinkItem={id:'image',kind:'photo',name:'Façade',url:'',provider:'local',data:'data:image/png;base64,AAAA'};
const scene={id:'scene',name:'Musée',dataUrl:'data:image/jpeg;base64,AAAA',hotspots:[]};
const make=(photos:MediaLinkItem[]=[])=>{
  const p=newProject();
  p.mediaLibrary=[doc,png];
  p.scenes=[scene];
  p.bottomBar.find(b=>b.type==='photos')!.photos=photos;
  return p;
};
describe('PDF attachments',()=>{
  it('accepts a bounded typed PDF and rejects renamed or oversized files',async()=>{
    expect(isSafePdfData(pdfPlaceholder)).toBe(true);
    expect(isSafePdfData('data:text/html;base64,JVBERi0xLjcK')).toBe(false);
    expect(isSafePdfData('data:application/pdf;base64,PGgxPk5vdCBhIFBERjwvaDE+')).toBe(false);
    expect(isSafePdfData('data:application/pdf;base64,JVBERi0xLjcK'+'A'.repeat(4*Math.ceil(PDF_MAX_BYTES/3)))).toBe(false);
    await expect(assertPdfFile(new Blob(['%PDF-1.7\n...']))).resolves.toBeUndefined();
    await expect(assertPdfFile(new Blob(['<html>not a PDF</html>'],{type:'application/pdf'}))).rejects.toThrow('pas un PDF valide');
    await expect(assertPdfFile(new Blob([new Uint8Array(PDF_MAX_BYTES+1)]))).rejects.toThrow('trop lourd');
  });

  it('survives project validation, uses PDF cloud slots and keeps PDFs private until checked',()=>{
    const draft=validateProject(make());
    expect(draft.mediaLibrary?.[0]).toEqual(doc);
    expect(bottomBarWithPhotos(draft).find(b=>b.type==='photos')?.photos).toEqual([png]);
    expect(projectForSpaceExport(draft,null,true).mediaLibrary).toBeUndefined();
    const publicVisit=projectForSpaceExport(make([doc,png]),null,true);
    expect(publicVisit.bottomBar.find(b=>b.type==='photos')?.photos).toEqual([doc,png]);
    expect(mediaSlots(draft).filter(s=>s.kind==='pdf').map(s=>s.get())).toEqual([pdfPlaceholder]);
    expect(mediaSlots(publicVisit).filter(s=>s.kind==='pdf').map(s=>s.get())).toEqual([pdfPlaceholder]);
    const onlyPrivate={...draft,mediaLibrary:[doc]};
    expect(bottomBarWithPhotos(onlyPrivate).find(b=>b.type==='photos')?.photos).toEqual([]);
  });

  it('keeps PDF links out of video iframes and rejects unsafe URLs',()=>{
    expect(isSafeMediaLinkItem(doc)).toBe(true);
    expect(isSafeMediaLinkItem(direct)).toBe(true);
    expect(resolveLink(doc)).toEqual({pdf:pdfPlaceholder});
    expect(resolveLink(direct)).toEqual({pdf:direct.url});
    const unsafe={...direct,url:'javascript:alert(1)'};
    expect(isSafeMediaLinkItem(unsafe)).toBe(false);
    expect(resolveLink(unsafe).problem).toBeTruthy();
    expect(resolveLink({...direct,provider:'gdrive',url:'https://drive.google.com/file/d/ABCDEFGHIJKL/preview'}))
      .toEqual({pdf:'https://drive.google.com/file/d/ABCDEFGHIJKL/view'});
  });

  it('exports the original PDF bytes in a separate file',async()=>{
    const zip=new JSZip();
    expect(addPdf(zip,pdfPlaceholder,'media/galerie/bouton-2-001')).toBe('media/galerie/bouton-2-001.pdf');
    expect(await zip.file('media/galerie/bouton-2-001.pdf')?.async('string')).toBe('%PDF-1.7\n');
    expect(()=>addPdf(zip,'data:text/html;base64,JVBERi0xLjcK','media/galerie/bouton-2-002')).toThrow('PDF non reconnu');
  });
});
