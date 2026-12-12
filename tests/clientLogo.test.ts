import {describe,expect,it} from 'vitest';
import {isValidClientLogoUrl,newProject,validateProject} from '../src/storage';
import {safeCloudLogoUrl} from '../src/cloud';

const bigLogo='data:image/png;base64,'+'A'.repeat(200_000);
const smallLogo='data:image/webp;base64,'+'A'.repeat(2_000);

describe('logo client',()=>{
  it('accepte une adresse https et une petite image intégrée',()=>{
    expect(isValidClientLogoUrl('https://example.com/logo.png')).toBe(true);
    expect(isValidClientLogoUrl(smallLogo)).toBe(true);
    expect(safeCloudLogoUrl(smallLogo)).toBe(smallLogo);
  });
  it('refuse un logo intégré trop lourd ou non https',()=>{
    expect(isValidClientLogoUrl(bigLogo)).toBe(false);
    expect(isValidClientLogoUrl('http://example.com/logo.png')).toBe(false);
    expect(safeCloudLogoUrl(bigLogo)).toBeUndefined();
  });
  it('un projet avec logo trop lourd s’ouvre sans erreur technique, logo retiré',()=>{
    const project={...newProject(),name:'Cadencenarbonne',clientProfile:{novagenId:'',name:'Cadencenarbonne',category:'Restaurant',address:'',city:'',phone:'',email:'',website:'',facebook:'',instagram:'',otherLinks:'',description:'',logoUrl:bigLogo}};
    const validated=validateProject(project);
    expect(validated.name).toBe('Cadencenarbonne');
    expect(validated.clientProfile?.logoUrl).toBeUndefined();
  });
});
