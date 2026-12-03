import {describe,expect,it} from 'vitest';
import {friendlyNetworkMessage,isNetworkFailure} from '../src/cloud';

describe('coupure réseau pendant l’enregistrement Cloud',()=>{
  it('reconnaît les messages réseau des navigateurs',()=>{
    for(const m of ['Failed to fetch','TypeError: Failed to fetch','Load failed','NetworkError when attempting to fetch resource.','Network request failed'])
      expect(isNetworkFailure(m)).toBe(true);
  });
  it('ne confond pas avec une vraie erreur de droits ou de données',()=>{
    for(const m of ['row-level security','write_control_denied','duplicate key value','not_owner'])expect(isNetworkFailure(m)).toBe(false);
  });
  it('affiche un message clair qui rassure sur les données',()=>{
    const out=friendlyNetworkMessage('Failed to fetch');
    expect(out).toContain('Connexion interrompue');
    expect(out).toContain('Rien n’a été remplacé');
    expect(friendlyNetworkMessage('row-level security')).toBe('row-level security');
  });
});
