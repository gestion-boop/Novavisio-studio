import {describe,expect,it} from 'vitest';
import {newProject} from './storage';
import {emptyAgent} from './agents';
import {applyAgentBarContact} from './agentBarContact';

const agent={...emptyAgent(),infoUrl:'https://contact.example.com/',phone:'+33 (0)4 55 01 02 03'};
describe('raccorder un conseiller aux actions de la barre',()=>{
  it('ne crée pas Appeler quand le bouton est absent',()=>{
    const project=newProject();
    project.bottomBar=project.bottomBar.filter(b=>b.title!=='Appeler');
    const info=project.bottomBar.find(b=>b.title==='Informations')!;
    const changed=applyAgentBarContact(project,info.id,undefined,agent);
    expect(changed.bottomBar).toHaveLength(project.bottomBar.length);
    expect(changed.bottomBar.find(b=>b.id===info.id)?.url).toBe(agent.infoUrl);
  });
  it('conserve le numéro déjà en place quand le conseiller n’en a pas',()=>{
    const project=newProject();
    const info=project.bottomBar.find(b=>b.title==='Informations')!;
    const call=project.bottomBar.find(b=>b.title==='Appeler')!;
    call.url='tel:0123456789';
    const changed=applyAgentBarContact(project,info.id,undefined,{...agent,phone:''});
    expect(changed.bottomBar.find(b=>b.id===call.id)?.url).toBe(call.url);
    expect(changed.bottomBar.find(b=>b.id===info.id)?.url).toBe(agent.infoUrl);
  });
  it('limite les deux liens à l’espace en cours',()=>{
    const project=newProject();
    const info=project.bottomBar.find(b=>b.title==='Informations')!;
    const call=project.bottomBar.find(b=>b.title==='Appeler')!;
    project.spaces=[{id:'a',name:'A',sceneIds:[]},{id:'b',name:'B',sceneIds:[],barUrls:{[call.id]:'tel:0123456789'}}];
    const changed=applyAgentBarContact(project,info.id,'a',{...agent,phone:'04 55 01 02 03'});
    expect(changed.spaces?.[0]?.barUrls).toEqual({[info.id]:agent.infoUrl,[call.id]:'tel:0455010203'});
    expect(changed.spaces?.[1]).toBe(project.spaces[1]);
    expect(changed.bottomBar).toBe(project.bottomBar);
  });
});
