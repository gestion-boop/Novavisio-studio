import {useState} from 'react';
import {FileText} from 'lucide-react';
import type {PointPdf} from './pdfMedia';

export function PointPdfInput({label,onImport}:{label:string;onImport:(file:File)=>Promise<void>}){
  const [feedback,setFeedback]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  return <div className="nv-point-pdf-input">
    <label className="nv-quick-upload"><FileText size={17} aria-hidden="true"/> {busy?'Lecture du PDF…':label}
      <input type="file" accept="application/pdf,.pdf" aria-label={label} disabled={busy} onChange={async e=>{
        const file=e.currentTarget.files?.[0];e.currentTarget.value='';
        if(!file)return;
        setFeedback(null);setBusy(true);
        try{await onImport(file);}catch(error){setFeedback(error instanceof Error?error.message:'Impossible de lire ce PDF.');}
        finally{setBusy(false);}
      }}/>
    </label>
    {feedback&&<small className="warning-inline" role="alert">{feedback}</small>}
  </div>;
}

export function PointPdfSettings({pdf,onImport,onPreview,onRemove}:{
  pdf?:PointPdf;onImport:(file:File)=>Promise<void>;onPreview:()=>void;onRemove:()=>void;
}){
  return <div className="nv-point-pdf-settings">
    <PointPdfInput label={pdf?'Remplacer le PDF':'Ajouter un PDF'} onImport={onImport}/>
    {pdf?<><strong className="nv-point-pdf-name">{pdf.name}.pdf</strong>
      <small>Au clic, ce point ouvre le PDF. Ta photo et son lien sont conservés et retrouvent leur comportement normal si tu retires le PDF.</small>
      <div className="nv-qe-row"><button type="button" className="tool" onClick={onPreview}>Tester le PDF</button><button type="button" className="tool" onClick={onRemove}>Retirer le PDF</button></div></>:
      <small>5 Mo maximum. Le PDF s’ouvre au clic sur ce repère, avec ou sans photo.</small>}
  </div>;
}
