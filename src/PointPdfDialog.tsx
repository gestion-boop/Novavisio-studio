import {useLayoutEffect,useRef} from 'react';
import {PdfAttachment} from './PdfAttachment';
import type {PointPdf} from './pdfMedia';
import {XMark} from './XMark';
import './pointPdf.css';

export function PointPdfDialog({pdf,title,variant,closeLabel='Fermer le PDF',onClose}:{
  pdf:PointPdf;title?:string;variant:'studio'|'tour';closeLabel?:string;onClose:()=>void;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const close=useRef<HTMLButtonElement>(null);
  useLayoutEffect(()=>{
    const node=dialog.current;
    if(!node)return;
    const previous=document.activeElement;
    // The top layer keeps the sole close button above status notifications,
    // a wide inspector or other UI owned by the editor.
    node.showModal();
    close.current?.focus({preventScroll:true});
    return ()=>{if(node.open)node.close();if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true});};
  },[]);
  const name=title||pdf.name;
  return <dialog ref={dialog} className={(variant==='studio'?'embed-overlay':'tour-overlay')+' nv-point-pdf-overlay'}
    aria-label={name} onCancel={event=>{event.preventDefault();onClose();}}>
    <section className={(variant==='studio'?'embed-shell':'tour-dialog')+' nv-point-pdf-shell'}>
      {variant==='studio'?<header className="embed-header"><span className="embed-title">{name}</span><div className="embed-actions"><button ref={close} type="button" onClick={onClose} aria-label={closeLabel}><XMark/></button></div></header>:
        <header><h2>{name}</h2><button ref={close} type="button" onClick={onClose} aria-label={closeLabel}><XMark/></button></header>}
      <div className="nv-point-pdf-body"><PdfAttachment source={pdf.data} name={pdf.name} local inline loading={!pdf.data}/></div>
    </section>
  </dialog>;
}
