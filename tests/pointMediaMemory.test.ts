import {describe,expect,it} from 'vitest';
import {newProject,type Scene} from '../src/storage';
import {pdfPlaceholder} from '../src/pdfMedia';
import {indexLegacyPointPdfs,rememberPointMedia,canRememberPointMedia} from '../src/pointMediaMemory';
import {resolveVrPhotosItem} from '../src/vrMenu';

describe('bibliothèque des imports sur les points',()=>{
  it('indexe un ancien PDF une seule fois, même présent sur plusieurs points',()=>{
    const h={id:'a',type:'image',title:'Vitrine',text:'',target:'',yaw:0,pitch:0,pdf:{name:'Façade',data:pdfPlaceholder}} as const;
    const project={...newProject(),scenes:[{id:'p',name:'Rue',hotspots:[h,{...h,id:'b'}]} as Scene]};
    const indexed=indexLegacyPointPdfs(project);
    expect(indexed.mediaLibrary).toMatchObject([{kind:'pdf',name:'Façade'}]);
    expect(indexed.scenes).toBe(project.scenes);
    const removed={...indexed,mediaLibrary:[]};
    expect(indexLegacyPointPdfs(removed)).toBe(removed);
  });
  it('ne modifie pas une galerie en mémorisant les fichiers du point',()=>{
    const p=newProject();
    const archived=rememberPointMedia(p,'photo','Photo de point','data:image/png;base64,eA==');
    expect(archived.mediaLibrary?.[0].pointArchive).toBe(true);
    expect(resolveVrPhotosItem(archived)).toEqual(resolveVrPhotosItem(p));
    const withPdf=rememberPointMedia(archived,'pdf','PDF',pdfPlaceholder);
    expect(resolveVrPhotosItem(withPdf)).toEqual(resolveVrPhotosItem(p));
    expect(rememberPointMedia(withPdf,'pdf','Même PDF',pdfPlaceholder)).toBe(withPdf);
  });
  it('ne supprime pas d’ancien fichier lorsque la bibliothèque est pleine',()=>{
    const p=newProject();
    const first=rememberPointMedia(p,'pdf','Document',pdfPlaceholder);
    const full={...p,mediaLibrary:Array.from({length:300},(_,i)=>({...first.mediaLibrary![0],id:String(i)}))};
    expect(canRememberPointMedia(full,'pdf',pdfPlaceholder)).toBe(true);
    expect(canRememberPointMedia(full,'photo','another')).toBe(false);
    expect(rememberPointMedia(full,'photo','another','another')).toBe(full);
  });
});
