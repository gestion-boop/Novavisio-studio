import {isSafeAudioData,type StudioProject,type MusicTrack,type Scene} from './storage';
export type MusicReuseTarget={scope:'projet'|'espace'|'panorama';spaceId?:string|null;scene?:Scene};
const norm=(s:string)=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim().replace(/\.[a-z0-9]{2,5}$/,'').replace(/\s+/g,' ');
const GENERIC=new Set(['projet','la visite','visite','camping','le camping','du camping','même musique','meme musique','musique existante','musique du projet','musique de la visite','piste existante','celle du projet','celle de la visite','celle du camping']);
/** Reuses an existing *imported* project track by ID only. No media retrieval, new URL,
 * upload, duplication, decoding, playback or external request. */
export function prepareExistingMusic(project:StudioProject,source:string,target:MusicReuseTarget){
  const space=target.scope==='espace'?project.spaces?.find(x=>x.id===target.spaceId):undefined;
  if(target.scope==='espace'&&!space)throw Error('Sélectionne un espace précis avant de reprendre sa musique.');
  const scenes=project.scenes.filter(s=>!s.excluded&&(target.scope==='projet'||(space?space.sceneIds.includes(s.id):s.id===target.scene?.id)));
  if(!scenes.length)throw Error('Aucun panorama actif dans la cible.');
  if(space&&scenes.some(s=>project.spaces?.some(other=>other.id!==space.id&&other.sceneIds.includes(s.id))))throw Error('Un panorama appartient à plusieurs espaces : aucune musique modifiée. Ouvre Projet complet pour modifier un panorama commun.');
  const tracks=project.audioTracks??[],usable=tracks.filter(t=>isSafeAudioData(t.dataUrl));
  const q=norm(source);if(!q)throw Error('Indique une piste existante ou un espace source.');
  const names=(label:string)=>norm(label)===q;
  let candidates:MusicTrack[];
  // A named local track or space takes precedence over a generic reference.
  const exact=usable.filter(t=>names(t.name));
  const sourceSpaces=(project.spaces??[]).filter(s=>names(s.name));
  const sourceScenes=project.scenes.filter(s=>names(s.name)||sourceSpaces.some(sp=>sp.sceneIds.includes(s.id)));
  const ids=new Set(sourceScenes.map(s=>s.musicTrackId).filter(Boolean));
  if(exact.length||sourceSpaces.length||sourceScenes.length)candidates=usable.filter(t=>exact.some(x=>x.id===t.id)||ids.has(t.id));
  else if(GENERIC.has(q)){
    const used=new Set(project.scenes.map(s=>s.musicTrackId).filter(Boolean));
    candidates=usable.filter(t=>used.has(t.id)||project.defaultMusicTrackId===t.id);
  }else{
    // Match partial *names* locally; no guessing a generic track for arbitrary names.
    const matchingSpaces=(project.spaces??[]).filter(s=>q.length>=3&&norm(s.name).includes(q));
    const matchingScenes=project.scenes.filter(s=>q.length>=3&&(norm(s.name).includes(q)||matchingSpaces.some(sp=>sp.sceneIds.includes(s.id))));
    const matches=new Set(matchingScenes.map(s=>s.musicTrackId).filter(Boolean));
    candidates=usable.filter(t=>q.length>=3&&(norm(t.name).includes(q)||matches.has(t.id)));
  }
  if(candidates.length!==1)throw Error(candidates.length?'Plusieurs musiques correspondent. Précise la piste : '+candidates.slice(0,3).map(t=>t.name).join(' / ')+'.':'Je ne trouve pas de piste importée correspondante dans cette visite. Choisis une musique existante dans la bibliothèque du projet.');
  const track=candidates[0],change=scenes.filter(s=>s.musicTrackId!==track.id||s.audioEnabled!==false);
  const targetName=space?.name??(target.scope==='panorama'?target.scene?.name:'Projet complet')??'Panorama sélectionné';
  const lines=[{label:'Musique de fond · '+targetName,before:scenes.length+' panorama(s) · '+scenes.filter(s=>s.musicTrackId===track.id).length+' avec cette piste',after:track.name+' · '+scenes.length+' panorama(s) · volume '+track.volume+' %'+(track.loop?' · boucle':''),warning:'Même fichier déjà importé, aucune duplication. Les autres espaces, pistes, réglages et liens publiés sont conservés.'+(change.some(s=>s.musicTrackId&&s.musicTrackId!==track.id||s.audioEnabled!==false&&(s.audioDataUrl||s.audioUrl))?' Le son précédent de la cible sera remplacé ; Ctrl+Z permet de l’annuler.':'')}];
  if(!change.length)return {next:project,lines};
  const changed=new Set(change.map(s=>s.id));
  return {next:{...project,scenes:project.scenes.map(s=>changed.has(s.id)?{...s,musicTrackId:track.id,audioEnabled:false}:s)},lines};
}
