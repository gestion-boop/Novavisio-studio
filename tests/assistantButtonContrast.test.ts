import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe,expect,it} from 'vitest';

const css=readFileSync(resolve(process.cwd(),'src/novaStudioAI.css'),'utf8');
const tsx=readFileSync(resolve(process.cwd(),'src/NovaStudioAIAssistant.tsx'),'utf8');

function luminance(hex:string){
  const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
    .map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
  return 0.2126*channels[0]+0.7152*channels[1]+0.0722*channels[2];
}
function contrast(a:string,b:string){
  const [hi,lo]=[luminance(a),luminance(b)].sort((x,y)=>y-x);
  return (hi+0.05)/(lo+0.05);
}

describe('assistant de création : contraste des boutons d’ajout',()=>{
  it('les labels-boutons primaires (panorama/photo/plan/musique) restent en texte blanc',()=>{
    // Cause du bug : `.nv-ai-modal label{color:#14272c}` (spécificité 0,1,1)
    // écrasait `.nv-ai-btn-primary{color:#fff}` (0,1,0) sur les <label> d'import.
    expect(css).toContain('.nv-ai-modal label:not(.nv-ai-file-label),.nv-ai-modal summary{color:#14272c}');
    expect(css).toContain('.nv-ai-modal label.nv-ai-btn-primary{color:#fff}');
    expect(css).toMatch(/label\.nv-ai-btn-primary:hover,[^{]*label\.nv-ai-btn-primary:focus-within\{background:#0e4a57;[^}]*color:#fff\}/);
    expect(css).toContain('.nv-ai-modal label.nv-ai-file-label>span,.nv-ai-modal label.nv-ai-file-label>svg{color:inherit}');
    for(const label of ['Ajouter un panorama','Ajouter des photos','Ajouter un plan','Ajouter une musique']){
      expect(tsx).toContain(`<label className="nv-ai-btn-primary nv-ai-file-label">`);
      expect(tsx).toContain(label);
    }
  });
  it('tous les fonds de boutons primaires/turquoise/création contrastent avec le blanc (≥ 4,5)',()=>{
    for(const bg of ['#0a2e37','#0e4a57','#0b7f8a','#096874','#b4552d','#6e2434']){
      expect(contrast(bg,'#ffffff'),bg).toBeGreaterThanOrEqual(4.5);
    }
    expect(css).toContain('.nv-ai-express-cta{background:#0b7f8a;border-color:#0b7f8a;color:#fff}');
    expect(css).toContain('.nv-ai-modal .nv-ai-bg-card label.nv-ai-file-label{background:#0b7f8a;border-color:#0b7f8a;color:#fff;');
  });
  it('les labels-boutons fantômes (logo, HTML, photo de fond) restent lisibles',()=>{
    expect(css).toContain('.nv-ai-modal label.nv-ai-btn-ghost{color:#14272c}');
    expect(contrast('#14272c','#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#0a2e37','#ffffff')).toBeGreaterThanOrEqual(4.5);
  });
});
