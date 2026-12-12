import {refusesEmbedding,type Hotspot} from './storage';
import {LinkPlaybackSettings} from './LinkPlaybackSettings';

/** Photo incrustée : lien Internet ouvert au clic (activé par défaut dès qu'un lien est saisi). */
export function ImageLinkSettings({hotspot,onChange}:{hotspot:Hotspot;onChange:(patch:Partial<Hotspot>)=>void}){
  const url=hotspot.url??'';
  const valid=!url||/^https?:\/\//i.test(url.trim());
  return <fieldset className="nv-image-link">
    <legend>Lien Internet au clic</legend>
    <label>Adresse du site
      <input type="url" inputMode="url" placeholder="https://…" value={url} onChange={e=>onChange({url:e.target.value.trim()||undefined})}/>
    </label>
    {!valid&&<small className="warning">L’adresse doit commencer par https://</small>}
    <label className="toggle-row"><input type="checkbox" disabled={!url} checked={!!url&&hotspot.imageLinkOff!==true} onChange={e=>onChange({imageLinkOff:e.target.checked?undefined:true})}/> Ouvrir ce lien quand on clique sur {hotspot.type==='video'?'la vidéo':'la photo'}</label>
    <label>Ouverture
      <select disabled={!url} value={hotspot.linkMode??'embed'} onChange={e=>onChange({linkMode:e.target.value as 'embed'|'tab'})}>
        <option value="embed">Dans la visite (fenêtre)</option>
        <option value="tab">Nouvel onglet</option>
      </select>
    </label>
    {!!url&&valid&&hotspot.linkMode!=='tab'&&hotspot.imageLinkOff!==true&&!refusesEmbedding(url)&&<LinkPlaybackSettings value={hotspot} onChange={onChange}/>}
    <small>{url?(hotspot.imageLinkOff===true?'Le lien est enregistré mais désactivé : '+(hotspot.type==='video'?'la vidéo s’agrandit':'la photo s’agrandit')+' comme avant.':'Un clic ouvre ce lien à la place de l’agrandissement.'):'Sans lien, '+(hotspot.type==='video'?'la vidéo s’agrandit':'la photo s’agrandit')+' au clic.'}</small>
  </fieldset>;
}
