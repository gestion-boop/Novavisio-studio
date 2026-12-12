import {effectVars} from '../src/interactiveEffects';
import {describe,expect,it} from 'vitest';
import {DEFAULT_DIRECTION_ARROW,directionArrowFor,directionArrowHtml,isDirectionArrow} from '../src/directionArrow';
import {newProject,validateProject} from '../src/storage';
import {checkProject} from '../src/projectCheck';
const image='data:image/png;base64,iVBORw0KGgo=';
describe('directional arrows',()=>{
 it('serializes and restores the arrow in an existing Info point without changing the saved content',()=>{
  const base=newProject();
  const point={id:'arrow',type:'information' as const,yaw:0,pitch:0,target:'',title:'Direction',text:'',directionArrow:{...DEFAULT_DIRECTION_ARROW,angle:225,motion:'bounce' as const}};
  const p=validateProject(JSON.parse(JSON.stringify({...base,scenes:[{id:'one',name:'Hall',dataUrl:image,hotspots:[point]}]})));
  expect(p.scenes[0].hotspots[0]).toMatchObject(point);
  expect(checkProject(p).some(x=>x.kind==='info')).toBe(false);
  expect(directionArrowFor({...point,type:'navigation',sphere:true})).toBeUndefined();
 });
 it('only emits validated style parameters and adds motion on request',()=>{
  expect(isDirectionArrow({...DEFAULT_DIRECTION_ARROW,color:'";onmouseover='})).toBe(false);
  expect(directionArrowHtml({...DEFAULT_DIRECTION_ARROW,angle:Infinity})).toBe('');
  expect(directionArrowHtml(DEFAULT_DIRECTION_ARROW)).not.toContain('has-bounce');
  expect(directionArrowHtml(DEFAULT_DIRECTION_ARROW)).toContain('M10 8l22 22-22 22M31 8l22 22-22 22');
  expect(DEFAULT_DIRECTION_ARROW).toMatchObject({angle:90,color:'#228de0'});
  expect(directionArrowHtml({...DEFAULT_DIRECTION_ARROW,angle:180,motion:'bounce'})).toContain('--nv-arrow-angle:180deg');
  expect(directionArrowHtml({...DEFAULT_DIRECTION_ARROW,motion:'bounce'})).toContain('has-bounce');
 });
});

it('makes breathing and bounce noticeable without changing a saved duration',()=>{
 expect(effectVars({kind:'pulse',duration:4.5,intensity:20,color:'#ffd166'})).toMatchObject({'--nv-fx-scale':'1.12','--nv-fx-duration':'4.5s'});
 expect(Number.parseFloat(effectVars({kind:'bounce',duration:3,intensity:50,color:'#ffd166'})['--nv-fx-rise'])).toBe(12);
});
