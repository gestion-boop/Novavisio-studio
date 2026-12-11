import {describe,expect,it} from 'vitest';
import {agentError,agencyError,applyAgent,applyAgentCard,emptyAgent,hasConflictingAgentCard,matchesAgency,matchesAgent} from '../src/agents';
import type {StudioProject} from '../src/storage';

const agency={id:'agency',name:'Agence Méditerranée',address:'12 rue des Orfèvres',region:'Occitanie',logoUrl:'https://example.test/logo.png'};
const agent={...emptyAgent(),id:'agent',firstName:'Élodie',lastName:'Jean',phone:'06 10 20 30 40',agencyId:agency.id,email:'elodie@example.test',cardUrl:'https://example.test/carte'};
const makeProject=()=>({bottomBar:[
  {id:'i',title:'Infos',type:'information',url:'',text:'Information du projet',target:''},
  {id:'p',title:'Appeler',type:'lien',url:'',text:'',target:''},
],introUrl:'',introEnabled:false}) as StudioProject;

describe('Annuaire agences et agents',()=>{
  it('retrouve nom, adresse et région sans accents et sur plusieurs mots',()=>{
    expect(matchesAgency('orfevres oce',agency)).toBe(false);
    expect(matchesAgency('orfevres mediterranee',agency)).toBe(true);
    expect(matchesAgent('elodie occitanie',agent,agency)).toBe(true);
    expect(matchesAgent('elodie occitanie',agent)).toBe(false);
  });
  it('refuse les liens invalides et adresses e-mail mal formées',()=>{
    expect(agentError({...agent,cardUrl:'https://'})).toContain('carte');
    expect(agentError({...agent,email:'pas un mail'})).toContain('e-mail');
    expect(agencyError({...agency,logoUrl:'https://pseudo:secret@example.test'})).toContain('logo');
    expect(agencyError(agency)).toBeNull();
    expect(agentError(agent)).toBeNull();
  });
  it('ne transmet ni agence, ni e-mail, ni carte à la visite en choisissant un agent',()=>{
    const project=applyAgent(makeProject(),agent);
    expect(project.bottomBar[1].url).toBe('tel:0610203040');
    expect(project.bottomBar[0].text).toBe('Information du projet');
    expect(JSON.stringify(project)).not.toContain(agent.cardUrl);
    expect(JSON.stringify(project)).not.toContain(agent.email);
    expect(JSON.stringify(project)).not.toContain('agencyId');
  });
  it('ne remplace que le bouton Info sur action explicite',()=>{
    const source=makeProject();
    expect(hasConflictingAgentCard(source,agent.cardUrl)).toBe(true);
    const applied=applyAgentCard(source,agent.cardUrl);
    expect(applied.bottomBar[0]).toMatchObject({id:'i',url:agent.cardUrl,type:'lien',text:'',linkMode:'tab'});
    expect(source.bottomBar[0].text).toBe('Information du projet');
    expect(applied.bottomBar[1]).toBe(source.bottomBar[1]);
    expect(applyAgentCard(applied,agent.cardUrl)).toBe(applied);
    expect(applyAgentCard(source,'javascript:alert(1)')).toBe(source);
  });
  it('crée un seul bouton Carte de visite si aucun Info ne figure dans la barre',()=>{
    const p={...makeProject(),bottomBar:[]};
    const q=applyAgentCard(p,agent.cardUrl);
    expect(q.bottomBar).toHaveLength(1);
    expect(q.bottomBar[0].title).toBe('Carte de visite');
    expect(applyAgentCard(q,'https://example.test/autre').bottomBar).toHaveLength(1);
  });
});
