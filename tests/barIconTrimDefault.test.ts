import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {newProject,validateProject} from '../src/storage';

/**
 * Case « Remplir les boutons : rogner les marges transparentes des icônes »
 * (réglages de la barre, « Dimensions de la barre ») : DÉCOCHÉE par défaut,
 * tout le temps (décision de Sylvain, 2026-12-13 21:22, capture à l'appui).
 * Cela remplace le défaut précédent (cochée, barIconTrim: true posé par
 * l'assistant et repli « !==false » qui traitait l'absence de valeur comme
 * cochée). Les valeurs déjà enregistrées dans les projets existants ne
 * changent pas : seul le défaut des nouveaux cas et le repli passent à false.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('barIconTrim : décoché par défaut',()=>{
  it('un nouveau projet porte barIconTrim: false',()=>{
    expect(newProject().barIconTrim).toBe(false);
  });

  it('les valeurs enregistrées sont conservées telles quelles',()=>{
    expect(validateProject({...newProject(),barIconTrim:true}).barIconTrim).toBe(true);
    expect(validateProject({...newProject(),barIconTrim:false}).barIconTrim).toBe(false);
    const sansValeur={...newProject()} as Record<string,unknown>;
    delete sansValeur.barIconTrim;
    expect(validateProject(sansValeur).barIconTrim).toBeUndefined();
  });

  it('l’assistant de création pose false, plus jamais true',()=>{
    const assistant=read('NovaStudioAIAssistant.tsx');
    expect(assistant).toContain('barIconTrim: false');
    expect(assistant).not.toContain('barIconTrim: true');
  });

  it('aucun repli « !==false » ne subsiste : sans valeur enregistrée, la case est décochée et rien n’est rogné',()=>{
    for(const name of ['main.tsx','SetupBarPreview.tsx','tour.tsx','vr.ts']){
      const source=read(name);
      expect(source,name).not.toContain('barIconTrim!==false');
      expect(source,name).toContain('barIconTrim===true');
    }
  });

  it('la case des réglages de la barre suit le même repli décoché (panneau unique « Barre et icônes »)',()=>{
    // Lot P1 : la barre ne s'édite plus qu'à un seul endroit. La case a quitté
    // les deux anciens écrans de main.tsx pour le panneau canonique, avec le
    // même repli « ===true » (décochée sans valeur enregistrée).
    const panel=read('BarIconsPanel.tsx');
    const cases=panel.match(/checked=\{project\.barIconTrim===true\}/g)??[];
    expect(cases.length).toBe(1);
    const main=read('main.tsx');
    expect(main.match(/checked=\{project\.barIconTrim===true\}/g)??[]).toEqual([]);
  });
});
