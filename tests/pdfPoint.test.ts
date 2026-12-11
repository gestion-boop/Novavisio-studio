import {describe,expect,it} from 'vitest';
import {mediaSlots} from '../src/cloud';
import {newProject,validateProject,type Hotspot} from '../src/storage';
import {pdfPlaceholder} from '../src/pdfMedia';
import {isPopupMedia,popupMediaMarkerHtml} from '../src/mediaDisplay';
import {checkProject} from '../src/projectCheck';
import {projectForSpaceExport} from '../src/spaces';

const pdf={name:'Plan du musée',data:pdfPlaceholder};
const point:Hotspot={type:'image',id:'point',title:'Plan',text:'',target:'',yaw:0,pitch:0};
const fixture=(h:Hotspot)=>{
  const p=newProject();
  p.scenes=[{id:'scene',name:'Entrée',dataUrl:'data:image/png;base64,AAAA',hotspots:[h]}];
  return p;
};
describe('Document PDF directement sur un point Photo',()=>{
  it('conserve image et lien, et réserve un slot PDF dans le Cloud',()=>{
    const h={...point,imageDataUrl:'data:image/png;base64,AAAA',url:'https://example.test/visite',pdf};
    const p=validateProject(fixture(h));
    expect(p.scenes[0].hotspots[0]).toEqual(h);
    expect(isPopupMedia(h)).toBe(false); // keep a framed photo if that is how it was configured
    const slot=mediaSlots(p).find(slot=>slot.kind==='pdf')!;
    expect(slot.get()).toEqual(pdf.data);
    slot.set('nvmedia:path');
    expect(p.scenes[0].hotspots[0].pdf?.data).toEqual('nvmedia:path');
    slot.set(pdfPlaceholder);
  });
  it('publie un point sans photo comme repère PDF, sans erreur de vérification',()=>{
    const h={...point,pdf};
    const p=validateProject(fixture(h));
    expect(isPopupMedia(h)).toBe(true);
    expect(popupMediaMarkerHtml(h)).toContain('PDF');
    expect(checkProject(p).filter(issue=>issue.kind==='photo')).toEqual([]);
    expect(projectForSpaceExport(p,null,true).scenes[0].hotspots[0].pdf).toEqual(pdf);
    expect(checkProject(fixture(point)).filter(issue=>issue.kind==='photo')).toHaveLength(1);
  });
  it('refuse l’attachement mal formé ou ajouté à un autre type de point',()=>{
    expect(()=>validateProject(fixture({...point,type:'lien',pdf}))).toThrow();
    expect(()=>validateProject(fixture({...point,pdf:{name:'',data:pdfPlaceholder}}))).toThrow();
    expect(()=>validateProject(fixture({...point,pdf:{name:'Erreur',data:'data:text/html;base64,PGgxPk5vPC9oMT4='}}))).toThrow();
  });
});
