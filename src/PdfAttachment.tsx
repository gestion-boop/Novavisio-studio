import {useEffect,useState} from 'react';
import {Download,ExternalLink,FileText} from 'lucide-react';
import {openableLocalPdf} from './pdfMedia';
import {safeFileName} from './mediaDownload';
import './pdfAttachment.css';

export function PdfAttachment({source,name,local,inline=false,loading=false}:{source?:string;name:string;local:boolean;inline?:boolean;loading?:boolean}){
  const [waitEnded,setWaitEnded]=useState(false);
  useEffect(()=>{
    if(!loading)return;
    setWaitEnded(false);
    const timer=window.setTimeout(()=>setWaitEnded(true),25000);
    return ()=>window.clearTimeout(timer);
  },[loading]);
  const [file,setFile]=useState<{source:string;url?:string;error?:boolean}|null>(null);
  useEffect(()=>{
    if(!source||!local)return;
    const controller=new AbortController();
    let url:string|undefined;
    void openableLocalPdf(source,controller.signal).then(blob=>{
      if(controller.signal.aborted)return;
      url=URL.createObjectURL(blob);
      setFile({source,url});
    }).catch(()=>{if(!controller.signal.aborted)setFile({source,error:true});});
    return ()=>{controller.abort();if(url)URL.revokeObjectURL(url);};
  },[source,local]);
  const href=local?(file?.source===source?file?.url:undefined):source;
  const showInline=inline&&local&&!!href&&navigator.pdfViewerEnabled===true&&window.matchMedia('(min-width:720px)').matches;
  return <section className={'nv-pdf-attachment'+(showInline?' is-inline':'')} aria-label="Document PDF">
    <FileText size={34} aria-hidden="true"/>
    <strong>{name||'Document PDF'}</strong>
    <small>Document PDF</small>
    {href?<div className="nv-pdf-attachment-actions">
      <a href={href} target="_blank" rel="noopener noreferrer"><ExternalLink size={16}/> Ouvrir le PDF</a>
      {local&&<a href={href} download={safeFileName(name.replace(/\.pdf$/i,''),'document')+'.pdf'}><Download size={16}/> Télécharger</a>}
    </div>:<small role="status">{(!source&&(!loading||waitEnded))||(file?.source===source&&file?.error)?'Document indisponible.':'Préparation du document…'}</small>}
    {showInline&&<iframe className="nv-pdf-attachment-frame" src={href+'#toolbar=0'} title={name||'Document PDF'} referrerPolicy="no-referrer"/>}
  </section>;
}
