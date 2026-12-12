import {isDirectoryHttps,type Agent} from './agents';
import {barKind} from './barKind';
import {diallable} from './clientAutomation';
import type {StudioProject} from './storage';

export const agentInfoLink=(agent:Pick<Agent,'infoUrl'|'cardUrl'>)=>
  [agent.infoUrl,agent.cardUrl].find(isDirectoryHttps)?.trim();

export const agentCallLink=(phone:string)=>{
  const number=diallable(phone.replace(/^(\+33|0033)\s*\(0\)/,'$1'));
  return /^\+?\d{6,15}$/.test(number)?'tel:'+number:'';
};

/** Change only the selected Info action and the existing, callable bar action in this scope. */
export function applyAgentBarContact(project:StudioProject,infoId:string,spaceId:string|undefined,agent:Agent):StudioProject{
  const url=agentInfoLink(agent);
  const info=project.bottomBar.find(item=>item.id===infoId);
  if(!url||!info||!(info.type==='information'||(info.type==='lien'&&barKind(info)==='info')))return project;
  const space=(project.spaces?.length??0)>1?project.spaces?.find(item=>item.id===spaceId):undefined;
  const call=project.bottomBar.find(item=>item.id!==infoId&&item.type==='lien'&&
    barKind({...item,url:space?.barUrls?.[item.id]??item.url})==='phone');
  const tel=agentCallLink(agent.phone);
  const urls:Record<string,string>={[info.id]:url};
  if(call&&tel)urls[call.id]=tel;
  if(space){
    return {...project,spaces:project.spaces?.map(item=>item.id===space.id?{...item,barUrls:{...item.barUrls,...urls}}:item)};
  }
  return {...project,bottomBar:project.bottomBar.map(item=>Object.prototype.hasOwnProperty.call(urls,item.id)?{...item,url:urls[item.id]!}:item)};
}
