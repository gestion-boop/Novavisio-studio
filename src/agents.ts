import {isUploadedAgencyLogo} from './agencyLogo';
import {supabase} from './cloud';
import {emptyClientProfile,uid,type StudioProject} from './storage';
import {barKind} from './barKind';
import {diallable,withClientAutomation} from './clientAutomation';

/** Agent immobilier (Paramètres > Agents immobiliers) : saisi une fois, proposé à la création de chaque visite. */
export type Agency={id:string;name:string;address:string;region:string;logoUrl:string};
export type Agent={id:string;firstName:string;lastName:string;phone:string;infoUrl:string;introUrl:string;agencyId?:string;email?:string;cardUrl?:string;canEdit?:boolean};
type AgencyRow={id:string;name:string;address:string;region:string;logo_url:string};
type Row={id:string;owner_id:string;first_name:string;last_name:string;phone:string;info_url:string;intro_url:string};
type DetailsRow={agent_id:string;agency_id:string|null;email:string;card_url:string};
export const emptyAgent=():Agent=>({id:'',firstName:'',lastName:'',phone:'',infoUrl:'',introUrl:''});
export const agentLabel=(a:Pick<Agent,'firstName'|'lastName'>):string=>[a.firstName,a.lastName].map(x=>x.trim()).filter(Boolean).join(' ')||'Agent sans nom';
export const isDirectoryHttps=(value?:string):boolean=>{
  const raw=value?.trim()??'';
  if(raw.length>2048||!/^https:\/\/[^\s]+$/i.test(raw))return false;
  try{const url=new URL(raw);return !!url.hostname&&!url.username&&!url.password;}catch{return false;}
};
export const isAgencyLogo=(value:string)=>isDirectoryHttps(value)||isUploadedAgencyLogo(value);
const httpsOrEmpty=(v?:string)=>!v?.trim()||isDirectoryHttps(v);

export const emptyAgency=():Agency=>({id:'',name:'',address:'',region:'',logoUrl:''});
export function agencyError(a:Agency):string|null{
  if(!a.name.trim())return 'Saisis le nom de l’agence.';
  if(a.name.length>120||a.address.length>300||a.region.length>100)return 'Le nom, l’adresse ou la région est trop long.';
  if(a.logoUrl.trim()&&!isAgencyLogo(a.logoUrl.trim()))return 'Le logo sélectionné n’est pas valide.';
  return null;
}
const normalizeSearch=(v:string)=>v.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('fr');
const findTokens=(query:string,values:(string|undefined)[])=>{
  const hay=normalizeSearch(values.filter(Boolean).join(' '));
  return normalizeSearch(query).trim().split(/\s+/).every(word=>hay.includes(word));
};
export const matchesAgency=(query:string,a:Agency):boolean=>findTokens(query,[a.name,a.address,a.region]);
export const matchesAgent=(query:string,a:Agent,agency?:Agency):boolean=>
  findTokens(query,[a.firstName,a.lastName,a.phone,a.email,agency?.name,agency?.address,agency?.region]);

/** Retourne le message d'erreur à afficher, ou null si la fiche est valide. */
export function agentError(a:Agent):string|null{
  if(!a.firstName.trim()&&!a.lastName.trim())return 'Saisis au moins un nom ou un prénom.';
  if(!httpsOrEmpty(a.infoUrl))return 'Le lien Info doit commencer par https://';
  if(!httpsOrEmpty(a.introUrl))return 'Le lien de l’intro doit commencer par https://';
  if(!httpsOrEmpty(a.cardUrl))return 'Le lien de la carte de visite doit commencer par https://.';
  if(a.email?.trim()&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email.trim())||a.email.length>254))return 'Saisis une adresse e-mail valide.';
  return null;
}
const fromRow=(r:Row,canEdit:boolean,d?:DetailsRow):Agent=>({id:r.id,firstName:r.first_name,lastName:r.last_name,phone:r.phone,infoUrl:r.info_url,introUrl:r.intro_url,canEdit,agencyId:d?.agency_id??undefined,email:d?.email??'',cardUrl:d?.card_url??''});
const COLS='id,owner_id,first_name,last_name,phone,info_url,intro_url';
const AGENCY_COLS='id,name,address,region,logo_url';
const agencyFromRow=(r:AgencyRow):Agency=>({id:r.id,name:r.name,address:r.address,region:r.region,logoUrl:r.logo_url});

export async function listAgencies():Promise<Agency[]>{
  const {data,error}=await supabase().from('nvstudio_agencies').select(AGENCY_COLS).order('name');
  if(error)throw new Error('Agences indisponibles : '+error.message);
  return ((data??[]) as AgencyRow[]).map(agencyFromRow);
}
export async function saveAgency(a:Agency):Promise<Agency>{
  const err=agencyError(a);if(err)throw new Error(err);
  const row={name:a.name.trim(),address:a.address.trim(),region:a.region.trim(),logo_url:a.logoUrl.trim(),updated_at:new Date().toISOString()};
  const q=a.id?supabase().from('nvstudio_agencies').update(row).eq('id',a.id):supabase().from('nvstudio_agencies').insert(row);
  const {data,error}=await q.select(AGENCY_COLS).single();
  if(error)throw new Error('Agence non enregistrée : '+error.message);
  return agencyFromRow(data as AgencyRow);
}
export async function deleteAgency(id:string):Promise<void>{
  const {error}=await supabase().from('nvstudio_agencies').delete().eq('id',id);
  if(error)throw new Error('Agence non supprimée : '+error.message);
}

export async function listAgents():Promise<Agent[]>{
  const client=supabase();
  const [{data,error},details,session]=await Promise.all([
    client.from('nvstudio_agents').select(COLS).order('last_name').order('first_name'),
    client.from('nvstudio_agent_details').select('agent_id,agency_id,email,card_url'),
    client.auth.getSession(),
  ]);
  if(error||details.error||session.error)throw new Error('Agents indisponibles : '+(error??details.error??session.error)?.message);
  const own=session.data.session?.user.id;
  const byId=new Map(((details.data??[]) as DetailsRow[]).map(d=>[d.agent_id,d]));
  return ((data??[]) as Row[]).map(r=>fromRow(r,!!own&&r.owner_id===own,r.owner_id===own?byId.get(r.id):undefined));
}
export async function saveAgent(a:Agent):Promise<Agent>{
  const err=agentError(a);if(err)throw new Error(err);
  const trimmed:Agent={id:a.id,firstName:a.firstName.trim().slice(0,80),lastName:a.lastName.trim().slice(0,80),phone:a.phone.trim().slice(0,40),infoUrl:a.infoUrl.trim(),introUrl:a.introUrl.trim(),agencyId:a.agencyId||undefined,email:a.email?.trim()??'',cardUrl:a.cardUrl?.trim()??'',canEdit:true};
  const {data,error}=await supabase().rpc('nvstudio_save_agent_directory',{
    p_agent_id:a.id||null,p_first_name:trimmed.firstName,p_last_name:trimmed.lastName,p_phone:trimmed.phone,
    p_info_url:trimmed.infoUrl,p_intro_url:trimmed.introUrl,p_agency_id:trimmed.agencyId??null,p_email:trimmed.email,p_card_url:trimmed.cardUrl
  });
  if(error||typeof data!=='string')throw new Error('Enregistrement impossible : '+(error?.message??'identifiant manquant.'));
  return {...trimmed,id:data};
}
export async function deleteAgent(id:string):Promise<void>{
  const {data,error}=await supabase().from('nvstudio_agents').delete().eq('id',id).select('id');
  if(error||!data?.length)throw new Error('Suppression impossible : '+(error?.message??'cet agent ne t’appartient pas.'));
}

/** Pré-saisit la visite avec l'agent : fiche (nom, téléphone, liens) puis report sur le bouton Appeler, le bouton « i » et l'intro. */
export function applyAgent(project:StudioProject,agent:Agent):StudioProject{
  const base=project.clientProfile??emptyClientProfile();
  const clientProfile={...base,agentId:agent.id||undefined,agentFirstName:agent.firstName,agentLastName:agent.lastName,agentPhone:agent.phone,agentInfoUrl:agent.infoUrl,introUrl:agent.introUrl};
  // Le choix de l'agent remplace l'intro de l'agent précédent, mais jamais une intro choisie à la main ou venant d'un skin.
  const previousIntro=(project.clientProfile?.introUrl??'').trim();
  const resetIntro=!!previousIntro&&project.introUrl===previousIntro?{introUrl:'',introEnabled:false}:{};
  const previousInfo=base.agentInfoUrl?.trim();
  const previousPhone=diallable(base.agentPhone);
  const bottomBar=project.bottomBar.map(item=>{
    const kind=barKind(item);
    if(kind==='info'&&previousInfo&&item.url===previousInfo&&!item.text?.trim()){
      return {...item,type:'information' as const,url:''};
    }
    if(kind==='phone'&&previousPhone&&item.url==='tel:'+previousPhone){
      return {...item,url:''};
    }
    return item;
  });
  return withClientAutomation({...project,...resetIntro,bottomBar,clientProfile});
}

/** Changes the draft's Info button only. Never stores email, agency data or cards implicitly. */
export function applyAgentCard(project:StudioProject,cardUrl:string):StudioProject{
  if(!isDirectoryHttps(cardUrl))return project;
  const url=cardUrl.trim();
  const index=agentCardIndex(project);
  const current=index<0?undefined:project.bottomBar[index];
  if(!current&&project.bottomBar.length>=30)return project;
  if(current?.type==='lien'&&current.url===url&&current.linkMode==='tab'&&!current.text?.trim())return project;
  if(current){
    const bottomBar=project.bottomBar.map((item,i)=>i===index?{...item,type:'lien' as const,url,text:'',linkMode:'tab' as const}:item);
    return {...project,bottomBar};
  }
  return {...project,bottomBar:[...project.bottomBar,{id:uid(),title:'Carte de visite',type:'lien',url,text:'',target:'',builtinIcon:'info',linkMode:'tab'}]};
}

const agentCardIndex=(project:StudioProject):number=>{
  const info=project.bottomBar.findIndex(item=>barKind(item)==='info');
  return info>=0?info:project.bottomBar.findIndex(item=>item.title.trim()==='Carte de visite'&&item.type==='lien');
};
export const hasConflictingAgentCard=(project:StudioProject,url:string):boolean=>{
  const info=project.bottomBar[agentCardIndex(project)];
  return !!info&&(!!info.text?.trim()||!!info.url?.trim()&&info.url.trim()!==url.trim());
};
