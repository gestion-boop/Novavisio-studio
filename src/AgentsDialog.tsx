import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {Building2,ChevronDown,Trash2,Upload} from 'lucide-react';
import {encodeAgencyLogo} from './agencyLogo';
import {XMark} from './XMark';
import type {ClientProfile} from './storage';
import {agentError,agentLabel,agencyError,deleteAgency,deleteAgent,emptyAgency,emptyAgent,isAgencyLogo,isDirectoryHttps,listAgencies,listAgents,matchesAgency,matchesAgent,saveAgency,saveAgent,type Agency,type Agent} from './agents';

const errorText=(e:unknown)=>e instanceof Error?e.message:String(e);
type Draft={kind:'agency';value:Agency}|{kind:'agent';value:Agent};
type Tab='agencies'|'agents';

function useDirectory(hold=false){
  const [agents,setAgents]=useState<Agent[]|null>(null);
  const [agencies,setAgencies]=useState<Agency[]>([]);
  const [error,setError]=useState('');
  useEffect(()=>{
    if(hold)return;
    let active=true;
    void Promise.all([listAgents(),listAgencies()]).then(([agents,agencies])=>{
      if(active){setAgents(agents);setAgencies(agencies);setError('');}
    }).catch(e=>{if(active){setAgents(a=>a??[]);setError(errorText(e));}});
    return ()=>{active=false;};
  },[hold]);
  const byAgency=useMemo(()=>new Map(agencies.map(a=>[a.id,a])),[agencies]);
  return {agents,setAgents,agencies,setAgencies,byAgency,error};
}

export function AgentsDialog({onClose}:{onClose:()=>void}){
  const {agents,setAgents,agencies,setAgencies,byAgency,error}=useDirectory();
  const [tab,setTab]=useState<Tab>('agents');
  const [query,setQuery]=useState('');
  const [region,setRegion]=useState('');
  const [agencyId,setAgencyId]=useState('');
  const [draft,setDraft]=useState<Draft|null>(null);
  const [busy,setBusy]=useState(false);
  const [logoBusy,setLogoBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [problem,setProblem]=useState('');
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const el=dialog.current;if(el&&!el.open)el.showModal();return ()=>{if(el?.open)el.close();};},[]);
  const toggle=(next:Tab)=>{setTab(next);setDraft(null);setProblem('');setMessage('');};
  const edit=(next:Draft)=>{setDraft(next);setMessage('');setProblem('');};
  const changeAgent=(patch:Partial<Agent>)=>setDraft(d=>d?.kind==='agent'?{kind:'agent',value:{...d.value,...patch}}:d);
  const changeAgency=(patch:Partial<Agency>)=>setDraft(d=>d?.kind==='agency'?{kind:'agency',value:{...d.value,...patch}}:d);
  const pickLogo=async(file:File)=>{
    if(!draft||draft.kind!=='agency'||busy||logoBusy)return;
    setLogoBusy(true);setProblem('');
    try{changeAgency({logoUrl:await encodeAgencyLogo(file)});}
    catch(e){setProblem(errorText(e));}
    finally{setLogoBusy(false);}
  };
  const save=async()=>{
    if(!draft||busy||logoBusy)return;
    const err=draft.kind==='agency'?agencyError(draft.value):agentError(draft.value);
    if(err){setProblem(err);return;}
    setBusy(true);setProblem('');
    try{
      if(draft.kind==='agency'){
        const saved=await saveAgency(draft.value);
        setAgencies(items=>[...items.filter(a=>a.id!==saved.id),saved].sort((a,b)=>a.name.localeCompare(b.name,'fr')));
        setMessage('Agence enregistrée.');
      }else{
        const saved=await saveAgent(draft.value);
        setAgents(items=>[...(items??[]).filter(a=>a.id!==saved.id),saved].sort((a,b)=>a.lastName.localeCompare(b.lastName,'fr')||a.firstName.localeCompare(b.firstName,'fr')));
        setMessage('Agent enregistré.');
      }
      setDraft(null);
    }catch(e){setProblem(errorText(e));}
    finally{setBusy(false);}
  };
  const removeAgent=async(a:Agent)=>{
    // Native dialog remains the top layer; use its own inline confirmation.
    edit({kind:'agent',value:a});setDeleteKind('agent');
  };
  const removeAgency=(a:Agency)=>{edit({kind:'agency',value:a});setDeleteKind('agency');};
  const [deleteKind,setDeleteKind]=useState<'agency'|'agent'|null>(null);
  const confirmRemoval=async()=>{
    if(!draft||draft.kind!==deleteKind||busy)return;
    setBusy(true);setProblem('');
    try{
      if(draft.kind==='agency'){
        await deleteAgency(draft.value.id);
        setAgencies(items=>items.filter(a=>a.id!==draft.value.id));
        setAgents(items=>items?.map(a=>a.agencyId===draft.value.id?{...a,agencyId:undefined}:a)??null);
        if(agencyId===draft.value.id)setAgencyId('');
        setMessage('Agence supprimée. Ses agents restent dans l’annuaire.');
      }else{
        await deleteAgent(draft.value.id);
        setAgents(items=>items?.filter(a=>a.id!==draft.value.id)??null);
        setMessage('Agent supprimé.');
      }
      setDraft(null);setDeleteKind(null);
    }catch(e){setProblem(errorText(e));}
    finally{setBusy(false);}
  };
  const regions=[...new Set(agencies.map(a=>a.region).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
  const visibleAgencies=agencies.filter(a=>(!region||a.region===region)&&(matchesAgency(query,a)||agents?.some(agent=>agent.agencyId===a.id&&matchesAgent(query,agent,a))));
  const visibleAgents=(agents??[]).filter(a=>{
    const agency=byAgency.get(a.agencyId??'');
    return (!region||agency?.region===region)&&(!agencyId||a.agencyId===agencyId)&&matchesAgent(query,a,agency);
  });
  const constrained=!!(query.trim()||region||(tab==='agents'&&agencyId));
  return <dialog ref={dialog} className="modal nv-agents nv-agency-directory" aria-label="Agences et agents immobiliers"
    onCancel={e=>{e.preventDefault();if(!busy&&!logoBusy)onClose();}}>
    <button type="button" className="close" onClick={onClose} disabled={busy||logoBusy} aria-label="Fermer"><XMark/></button>
    <h2><Building2 size={20}/> Agences et agents immobiliers</h2>
    <p className="nv-agents-help">Tes agences, les e-mails et les cartes restent privés. Comme avant, les comptes connectés peuvent consulter les noms, téléphones et liens Info/Intro du répertoire d’agents. Choisis un agent dans la visite pour y ajouter sa carte.</p>
    <div className="nv-agency-tabs" role="group" aria-label="Section de l’annuaire">
      <button type="button" aria-pressed={tab==='agents'} disabled={busy||logoBusy} onClick={()=>{setDeleteKind(null);toggle('agents');}}>Agents ({agents?.length??0})</button>
      <button type="button" aria-pressed={tab==='agencies'} disabled={busy||logoBusy} onClick={()=>{setDeleteKind(null);toggle('agencies');}}>Agences ({agencies.length})</button>
    </div>
    {(error||problem)&&<p className="nv-agents-msg" role="alert">{problem||error}</p>}
    {message&&<p className="nv-agents-msg" role="status">{message}</p>}
    {agents===null&&!error&&<p className="nv-agents-empty" role="status">Chargement de l’annuaire…</p>}
    {!draft&&agents!==null&&<>
      <div className="nv-agency-filters">
        <label>Rechercher dans l’annuaire<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nom, agence, adresse ou région"/></label>
        <label>Région<select value={region} onChange={e=>setRegion(e.target.value)}><option value="">Toutes les régions</option>{regions.map(r=><option key={r}>{r}</option>)}</select></label>
        {tab==='agents'&&<label>Agence<select value={agencyId} onChange={e=>setAgencyId(e.target.value)}><option value="">Toutes les agences</option>{agencies.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>}
      </div>
      {tab==='agencies'?<>
        <ul className="nv-agents-list">
          {visibleAgencies.map(a=><li key={a.id}>
            <button type="button" className="nv-agents-pick nv-agency-row" onClick={()=>edit({kind:'agency',value:a})}>
              {isAgencyLogo(a.logoUrl)?<img src={a.logoUrl} alt="" width={40} height={40} referrerPolicy="no-referrer" loading="lazy"/>:<Building2 size={24} aria-hidden="true"/>}
              <span><b>{a.name}</b><small>{[a.address,a.region].filter(Boolean).join(' · ')||'Adresse non renseignée'} · {agents.filter(agent=>agent.agencyId===a.id).length} agent(s)</small></span>
            </button>
            <button type="button" className="nv-agents-del" aria-label={'Supprimer '+a.name} disabled={busy} onClick={()=>removeAgency(a)}><Trash2 size={16}/></button>
          </li>)}
          {!visibleAgencies.length&&<li className="nv-agents-empty">{constrained?'Aucune agence ne correspond à la recherche.':'Aucune agence pour l’instant.'}</li>}
        </ul>
        <button type="button" className="primary" disabled={!!error} onClick={()=>edit({kind:'agency',value:emptyAgency()})}>＋ Créer une agence</button>
      </>:<>
        <ul className="nv-agents-list">
          {visibleAgents.map(a=><li key={a.id}>
            <button type="button" className="nv-agents-pick" disabled={!a.canEdit} onClick={()=>edit({kind:'agent',value:a})}>
              <b>{agentLabel(a)}</b><small>{[byAgency.get(a.agencyId??'')?.name,a.phone,a.email,a.cardUrl?'Carte de visite':'',!a.canEdit?'Partagé · lecture seule':''].filter(Boolean).join(' · ')||'Aucune coordonnée'}</small>
            </button>
            {a.canEdit&&<button type="button" className="nv-agents-del" aria-label={'Supprimer '+agentLabel(a)} disabled={busy} onClick={()=>void removeAgent(a)}><Trash2 size={16}/></button>}
          </li>)}
          {!visibleAgents.length&&<li className="nv-agents-empty">{constrained?'Aucun agent ne correspond à la recherche.':'Aucun agent pour l’instant.'}</li>}
        </ul>
        <div className="nv-agency-actions-start">
          <button type="button" className="primary" disabled={!!error} onClick={()=>edit({kind:'agent',value:{...emptyAgent(),agencyId:agencyId||undefined}})}>＋ Ajouter un agent</button>
          {!agencies.length&&<button type="button" disabled={!!error} onClick={()=>{toggle('agencies');edit({kind:'agency',value:emptyAgency()});}}>Créer d’abord une agence</button>}
        </div>
      </>}
    </>}
    {draft&&deleteKind===draft.kind?<div className="nv-agents-form">
      <p>Supprimer « {draft.kind==='agency'?draft.value.name:agentLabel(draft.value)} » ? {draft.kind==='agency'?'Ses agents restent dans l’annuaire, sans agence. ':''}Les visites existantes ne changent pas.</p>
      <div className="nv-agents-actions"><button type="button" disabled={busy} onClick={()=>{setDraft(null);setDeleteKind(null);setProblem('');}}>Annuler</button><button type="button" className="nv-agents-del" disabled={busy} onClick={()=>void confirmRemoval()}>Confirmer la suppression</button></div>
    </div>:draft&&<form className="nv-agents-form" onSubmit={e=>{e.preventDefault();void save();}}>
      {draft.kind==='agency'?<>
        <label>Nom de l’agence<input value={draft.value.name} required maxLength={120} onChange={e=>changeAgency({name:e.target.value})} autoFocus/></label>
        <label>Adresse<input value={draft.value.address} maxLength={300} onChange={e=>changeAgency({address:e.target.value})}/></label>
        <label>Région <small>Facultatif, pour filtrer les résultats.</small><input value={draft.value.region} maxLength={100} onChange={e=>changeAgency({region:e.target.value})}/></label>
        <fieldset className="nv-agency-logo">
          <legend>Logo de l’agence</legend>
          <div className="nv-agency-logo-controls">
            {isAgencyLogo(draft.value.logoUrl)&&<img src={draft.value.logoUrl} alt="Aperçu du logo" width={52} height={52} referrerPolicy="no-referrer"/>}
            <label className="nv-agency-logo-upload"><Upload size={15} aria-hidden="true"/>
              <span>{logoBusy?'Préparation…':draft.value.logoUrl?'Remplacer le logo':'Importer le logo'}</span>
              <input aria-label="Importer le logo depuis l’ordinateur" type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" disabled={busy||logoBusy}
                onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void pickLogo(file);}}/>
            </label>
            {!!draft.value.logoUrl&&<button type="button" disabled={busy||logoBusy} onClick={()=>changeAgency({logoUrl:''})}>Retirer le logo</button>}
          </div>
          <small>PNG, JPG ou WebP · 5 Mo max. Enregistre l’agence pour conserver le logo.</small>
        </fieldset>
      </>:<>
        <div className="nv-agency-filters nv-agency-name-fields">
          <label>Prénom<input value={draft.value.firstName} maxLength={80} onChange={e=>changeAgent({firstName:e.target.value})} autoFocus/></label>
          <label>Nom<input value={draft.value.lastName} maxLength={80} onChange={e=>changeAgent({lastName:e.target.value})}/></label>
        </div>
        <label>Agence<select value={draft.value.agencyId??''} onChange={e=>changeAgent({agencyId:e.target.value||undefined})}>
          <option value="">Sans agence</option>{agencies.map(a=><option value={a.id} key={a.id}>{a.name}{a.region?' · '+a.region:''}</option>)}
        </select></label>
        <label>Téléphone<input type="tel" value={draft.value.phone} maxLength={40} placeholder="06 12 34 56 78" onChange={e=>changeAgent({phone:e.target.value})}/><small>Proposé sur le bouton Appeler de la visite.</small></label>
        <label>E-mail (privé)<input type="email" value={draft.value.email??''} maxLength={254} onChange={e=>changeAgent({email:e.target.value})}/></label>
        <label>Carte de visite (lien HTTPS)<input type="url" value={draft.value.cardUrl??''} maxLength={2048} placeholder="https://…" onChange={e=>changeAgent({cardUrl:e.target.value})}/><small>Pour les visiteurs, utilise un lien accessible sans connexion.</small></label>
        <label>Info (lien)<input type="url" value={draft.value.infoUrl} maxLength={2048} placeholder="https://…" onChange={e=>changeAgent({infoUrl:e.target.value})}/></label>
        <label>Intro (lien)<input type="url" value={draft.value.introUrl} maxLength={2048} placeholder="https://…" onChange={e=>changeAgent({introUrl:e.target.value})}/></label>
      </>}
      <div className="nv-agents-actions">
        <button type="button" disabled={busy||logoBusy} onClick={()=>{setDraft(null);setProblem('');}}>Annuler</button>
        <button type="submit" className="primary" disabled={busy||logoBusy}>{busy?'Enregistrement…':draft.kind==='agency'?'Enregistrer l’agence':'Enregistrer l’agent'}</button>
      </div>
    </form>}
  </dialog>;
}

export function AgentPicker({value,profile,onPick,onManage,onUseCard,managementOpen=false}:{value?:string;profile?:ClientProfile;onPick:(agent:Agent|null)=>void;onManage?:()=>void;onUseCard?:(url:string)=>void;managementOpen?:boolean}){
  const {agents,byAgency,error}=useDirectory(managementOpen);
  const [query,setQuery]=useState('');
  const selected=value??profile?.agentId??agents?.find(a=>a.firstName===profile?.agentFirstName&&a.lastName===profile?.agentLastName)?.id??'';
  const chosen=agents?.find(a=>a.id===selected);
  const entries=(agents??[]).filter(a=>a.id===selected||matchesAgent(query,a,byAgency.get(a.agencyId??'')));
  return <div className="nv-agent-picker">
    {!!agents?.length&&<label>Rechercher un agent<input type="search" placeholder="Nom, agence, adresse ou région" value={query} onChange={e=>setQuery(e.target.value)}/></label>}
    <label>Agent immobilier
      <select disabled={!!error||agents===null} value={selected} onChange={e=>onPick(agents?.find(a=>a.id===e.target.value)??null)}>
        <option value="">{agents===null?'Chargement…':agents.length?'— Aucun agent —':'Aucun agent enregistré'}</option>
        {selected&&!chosen&&<option value={selected}>{[profile?.agentFirstName,profile?.agentLastName].filter(Boolean).join(' ')||'Agent indisponible'}</option>}
        {entries.map(a=><option key={a.id} value={a.id}>{[agentLabel(a),byAgency.get(a.agencyId??'')?.name,a.phone].filter(Boolean).join(' · ')}</option>)}
      </select>
    </label>
    {error&&<small role="alert">{error}</small>}
    {query.trim()&&agents?.length&&!entries.some(a=>matchesAgent(query,a,byAgency.get(a.agencyId??'')))?<small>Aucun résultat pour cette recherche.</small>:null}
    <small>Le choix pré-remplit le téléphone, le lien Info et l’intro. La carte et l’e-mail ne sont pas ajoutés automatiquement.</small>
    <div className="nv-agency-actions-start">
      {onManage&&<button type="button" className="tool" onClick={onManage}>Gérer les agences et agents</button>}
      {chosen?.cardUrl&&isDirectoryHttps(chosen.cardUrl)&&onUseCard&&<button type="button" className="tool" onClick={()=>onUseCard(chosen.cardUrl!)}>Utiliser la carte comme lien Info</button>}
    </div>
  </div>;
}

/** Select only the saved public web link; leave all other Info settings intact. */
export function AgentInfoLinkPicker({currentUrl,onApply}:{currentUrl?:string;onApply:(url:string)=>void}){
  const [open,setOpen]=useState(false);
  return <div className="nv-agent-info-picker">
    <button type="button" className="tool" aria-expanded={open} onClick={()=>setOpen(!open)}>Choisir un conseiller de l’annuaire</button>
    {open&&<AgentInfoLinkOptions currentUrl={currentUrl} onApply={url=>{onApply(url);setOpen(false);}}/>}
  </div>;
}

function AgentInfoLinkOptions({currentUrl,onApply}:{currentUrl?:string;onApply:(url:string)=>void}){
  const {agents,agencies,error}=useDirectory();
  const [agencyId,setAgencyId]=useState('');
  const [agentId,setAgentId]=useState('');
  const infoLink=(a:Agent)=>[a.infoUrl,a.cardUrl].find(isDirectoryHttps)?.trim();
  const eligible=(agents??[]).filter(agent=>infoLink(agent));
  const options=agencies.filter(agency=>eligible.some(agent=>agent.agencyId===agency.id));
  const members=eligible.filter(agent=>agent.agencyId===agencyId);
  const chosen=members.find(agent=>agent.id===agentId);
  const url=chosen?infoLink(chosen):undefined;
  if(error)return <p role="alert">{error}</p>;
  if(agents===null)return <p role="status">Chargement de l’annuaire…</p>;
  if(!options.length)return <p className="hint-inline">Aucun conseiller rattaché à une agence n’a de lien web enregistré.</p>;
  return <fieldset>
    <legend>Lien enregistré du conseiller</legend>
    <label>Agence<select value={agencyId} onChange={e=>{setAgencyId(e.target.value);setAgentId('');}}>
      <option value="">Choisir une agence…</option>
      {options.map(agency=><option key={agency.id} value={agency.id}>{agency.name}</option>)}
    </select></label>
    <label>Conseiller<select disabled={!agencyId} value={agentId} onChange={e=>setAgentId(e.target.value)}>
      <option value="">Choisir un conseiller…</option>
      {members.map(agent=><option key={agent.id} value={agent.id}>{agentLabel(agent)}</option>)}
    </select></label>
    {url&&<small className="hint-inline">{new URL(url).hostname} · {chosen?.infoUrl?.trim()===url?'Page Info':'Carte de visite'}</small>}
    <button type="button" className="tool" disabled={!url||url===currentUrl?.trim()} onClick={()=>{if(url)onApply(url);}}>
      {url&&url===currentUrl?.trim()?'Lien déjà utilisé':currentUrl?.trim()?'Remplacer le lien par celui du conseiller':'Utiliser le lien du conseiller'}
    </button>
  </fieldset>;
}

/** Browse account-private agencies without editing the current visit. */
export function AgencyDirectoryPanel({onManage,managementOpen=false}:{onManage:()=>void;managementOpen?:boolean}){
  const {agents,agencies,error}=useDirectory(managementOpen);
  const [query,setQuery]=useState('');
  const [expanded,setExpanded]=useState<string|null>(null);
  const pickerId=useId();
  const search=query.trim();
  const shown=agencies.filter(a=>!search||matchesAgency(query,a)||agents?.some(agent=>agent.agencyId===a.id&&matchesAgent(query,agent,a)));
  return <section className="nv-agency-inspector" aria-label="Annuaire des agences immobilières">
    <div className="nv-module-heading"><span className="nv-module-heading-icon"><Building2 size={25}/></span><div><strong>Agence immobilière</strong><small>Ouvre une agence pour voir ses agents et leurs coordonnées.</small></div></div>
    {error?<p role="alert">{error}</p>:agents===null?<p role="status">Chargement des agences…</p>:<>
      {!!agencies.length&&<label>Rechercher une agence ou un agent<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nom, agence, adresse ou région"/></label>}
      <div className="nv-visit-agencies">
        {shown.map(agency=>{
          const members=(agents??[]).filter(agent=>agent.agencyId===agency.id);
          const isOpen=expanded===agency.id;
          const panelId=pickerId+'-'+agency.id;
          return <section className="nv-visit-agency" key={agency.id}>
            <button type="button" className="nv-visit-agency-toggle" aria-expanded={isOpen} aria-controls={panelId}
              onClick={()=>setExpanded(old=>old===agency.id?null:agency.id)}>
              <span className="nv-visit-agency-logo">
                {isAgencyLogo(agency.logoUrl)?<img src={agency.logoUrl} alt="" width={36} height={36} loading="lazy" referrerPolicy="no-referrer"/>:<Building2 size={20} aria-hidden="true"/>}
              </span>
              <span className="nv-visit-agency-label"><b>{agency.name}</b><small>{members.length} agent{members.length===1?'':'s'}</small></span>
              <ChevronDown size={18} aria-hidden="true"/>
            </button>
            <div id={panelId} hidden={!isOpen} className="nv-visit-agency-agents">
              {members.length?<ul>{members.map(agent=><li key={agent.id}>
                <b>{agentLabel(agent)}</b>
                {agent.phone&&<span>{agent.phone}</span>}{agent.email&&<span>{agent.email}</span>}
                {isDirectoryHttps(agent.cardUrl)&&<a href={agent.cardUrl} target="_blank" rel="noopener noreferrer">Carte de visite</a>}
                {!agent.phone&&!agent.email&&<small>Coordonnées non renseignées.</small>}
              </li>)}</ul>:<small>Aucun agent rattaché à cette agence.</small>}
            </div>
          </section>;
        })}
        {!shown.length&&<p>{search?'Aucune agence ne correspond à la recherche.':'Aucune agence enregistrée pour ce compte.'}</p>}
      </div>
    </>}
    <div className="nv-agency-actions-start"><button type="button" className="tool" onClick={onManage}>Gérer les agences et agents</button></div>
  </section>;
}
