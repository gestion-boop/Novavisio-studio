import type {LinkPlaybackOptions} from './linkPlayback';

export function LinkPlaybackSettings({value,onChange}:{value:LinkPlaybackOptions;onChange:(patch:LinkPlaybackOptions)=>void}){
  return <fieldset className="nv-link-playback">
    <legend>Lecture dans la visite</legend>
    <label className="toggle-row"><input type="checkbox" checked={value.linkAutoplay===true} onChange={e=>onChange({linkAutoplay:e.target.checked})}/> Lecture automatique</label>
    <label className="toggle-row"><input type="checkbox" checked={value.linkMuteMusic===true} onChange={e=>onChange({linkMuteMusic:e.target.checked})}/> Couper la musique de fond</label>
    <small className="hint-inline">La musique reprend à la fermeture si le son est activé. La lecture automatique dépend du lecteur et des autorisations du navigateur.</small>
  </fieldset>;
}
