import {describe,expect,it} from 'vitest';
import {arrowImposesArrival} from '../src/panoramaLens';

describe('vue d’arrivée d’une flèche',()=>{
  it('réglée à la main : toujours appliquée',()=>{
    expect(arrowImposesArrival({arrivalYaw:1,arrivalCustom:true},{arrivalYaw:2})).toBe(true);
  });
  it('explicitement « vue du panorama » : jamais appliquée',()=>{
    expect(arrowImposesArrival({arrivalYaw:1,arrivalCustom:false},{})).toBe(false);
  });
  it('choisie dans la galerie (sans indicateur) : appliquée si la destination n’a pas sa propre vue',()=>{
    expect(arrowImposesArrival({arrivalYaw:3.1},{})).toBe(true);
    expect(arrowImposesArrival({arrivalYaw:3.1},undefined)).toBe(true);
  });
  it('sans indicateur : la vue enregistrée du panorama garde la priorité',()=>{
    expect(arrowImposesArrival({arrivalYaw:3.1},{arrivalYaw:0.5})).toBe(false);
  });
  it('aucune vue enregistrée : rien à appliquer',()=>{
    expect(arrowImposesArrival({},{})).toBe(false);
    expect(arrowImposesArrival(null,{})).toBe(false);
  });
});
