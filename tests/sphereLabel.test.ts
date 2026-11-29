import {describe,expect,it} from 'vitest';
import {createSphereNamesMemo,setSphereNames,sphereLabelHtml,sphereNamesFor} from '../src/sphereLabel';

describe('libellé sous les sphères',()=>{
  const scenes=[{id:'a',name:'Entrée'},{id:'b',name:'  Salle <1> & "terrasse"  '},{id:'c',name:'   '}];
  it('reste désactivé par défaut',()=>{
    expect(sphereNamesFor(undefined,scenes)).toBeUndefined();
    expect(sphereNamesFor(false,scenes)).toBeUndefined();
    setSphereNames(undefined);
    expect(sphereLabelHtml('a')).toBe('');
  });
  it('associe chaque panorama à son nom et ignore les noms vides',()=>{
    expect(sphereNamesFor(true,scenes)).toEqual({a:'Entrée',b:'Salle <1> & "terrasse"'});
  });
  it('affiche le nom de la destination, protégé contre le HTML',()=>{
    setSphereNames(sphereNamesFor(true,scenes));
    expect(sphereLabelHtml('a')).toBe('<span class="nv-sphere-label">Entrée</span>');
    expect(sphereLabelHtml('b')).toContain('Salle &lt;1&gt; &amp; &quot;terrasse&quot;');
    expect(sphereLabelHtml('inconnu')).toBe('');
    expect(sphereLabelHtml(undefined)).toBe('');
    setSphereNames(undefined);
  });
  it('renvoie la même table tant que les noms ne changent pas',()=>{
    const memo=createSphereNamesMemo();
    const first=memo({a:'Entrée'});
    expect(memo({a:'Entrée'})).toBe(first);
    expect(memo({a:'Hall'})).not.toBe(first);
    expect(memo(undefined)).toBeUndefined();
  });
});
