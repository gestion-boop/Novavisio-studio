import {BlobSource,BufferTarget,Conversion,Input,MP4,Mp4OutputFormat,Output,QTFF,WebMOutputFormat} from 'mediabunny';

const tooLarge='La vidéo convertie dépasse 250 Mo. Essaie une vidéo plus courte.';
const worker=self as unknown as {
  onmessage:((event:MessageEvent<{file:File;limit:number}>)=>void)|null;
  postMessage:(result:unknown,transfer?:Transferable[])=>void;
};
worker.onmessage=async({data:{file,limit}})=>{
  const input=new Input({source:new BlobSource(file),formats:[QTFF,MP4]});
  try{
    const video=await input.getPrimaryVideoTrack();
    if(!video)throw Error('Aucune piste vidéo trouvée dans ce fichier MOV.');
    const audio=await input.getPrimaryAudioTrack();
    // Fast path: copy compatible H.264/AAC without decoding/re-encoding.
    // Fallback when this browser can encode WebM but not H.264 or AAC.
    for(const mime of ['video/mp4','video/webm'] as const){
      const target=new BufferTarget();
      const output=new Output({format:mime==='video/mp4'?new Mp4OutputFormat():new WebMOutputFormat(),target});
      const conversion=await Conversion.init({input,output,tracks:'primary',tags:{},
        video:{codec:mime==='video/mp4'?'avc':'vp9'},audio:{codec:mime==='video/mp4'?'aac':'opus'}}).catch(()=>null);
      // Do not silently drop sound (or accept an audio-only output).
      if(!conversion?.isValid||conversion.discardedTracks.some(({track})=>track===video||track===audio))continue;
      let last=0,overLimit=false;
      conversion.onProgress=p=>{const progress=Math.min(99,Math.floor(p*100));if(progress>last){last=progress;worker.postMessage({progress});}};
      const stop=target.on('write',({end})=>{if(end>limit&&!overLimit){overLimit=true;void conversion.cancel().catch(()=>{});}});
      try{await conversion.execute();}catch{if(overLimit)throw Error(tooLarge);continue;}finally{stop();}
      const buffer=target.buffer;
      if(overLimit||buffer&&buffer.byteLength>limit)throw Error(tooLarge);
      if(buffer?.byteLength){worker.postMessage({buffer,mime},[buffer]);return;}
    }
    throw Error('Ce MOV utilise un encodage que ce navigateur ne peut pas convertir. Essaie Safari ou Chrome à jour, ou un MP4 H.264.');
  }catch(error){
    const message=error instanceof Error?error.message:'';
    worker.postMessage({error:message===tooLarge||message.startsWith('Aucune piste')||message.startsWith('Ce MOV')?message:'Ce fichier MOV est illisible ou incomplet.'});
  }finally{input.dispose();}
};
