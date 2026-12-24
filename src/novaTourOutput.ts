import JSZip from 'jszip';
import {wrapperHtml} from './share';
/** A single stable wrapper packaged in the exact directory the NovaTour importer expects. */
export async function createNovaTourOutputZip(url:string,title:string):Promise<Blob>{
  const parsed=new URL(url);
  if(parsed.origin!=='https://novavisio-studio.vercel.app'||parsed.pathname!=='/share.html'||!/^[a-f0-9]{64}$/i.test(parsed.searchParams.get('t')??'')||Array.from(parsed.searchParams.keys()).length!==1||parsed.hash)throw Error('Lien permanent NovaStudio invalide.');
  const zip=new JSZip();
  zip.file('output/index.html',wrapperHtml(parsed.href,title,'',6));
  return zip.generateAsync({type:'blob'});
}
