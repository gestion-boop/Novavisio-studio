import {describe,it,expect} from 'vitest';
import {resolveClosePosition,immersiveCloseX} from '../src/closePosition';
import {newProject,validateProject} from '../src/storage';
import {captureSkin,applySkin} from '../src/skins';
describe('position de fermeture par visite',()=>{
 it('centre par défaut et conserve les trois choix',()=>{
  expect(resolveClosePosition(undefined)).toBe('center');
  for(const p of ['left','center','right'] as const)expect(validateProject({...newProject(),closeButtonPosition:p}).closeButtonPosition).toBe(p);
  expect(resolveClosePosition('invalid')).toBe('center');
  expect(validateProject({...newProject(),closeButtonPosition:'invalid'}).closeButtonPosition).toBeUndefined();
 });
 it('inclut le réglage dans un skin sans modifier le projet source',()=>{
  const project={...newProject(),closeButtonPosition:'left' as const};
  const skin=captureSkin(project,'Test','close-position');
  expect(applySkin(newProject(),skin).closeButtonPosition).toBe('left');
  expect(applySkin(project,captureSkin(newProject(),'Ancien','legacy')).closeButtonPosition).toBe('left');
 });
 it('garde la croix 3D dans le viewport',()=>{
  expect(immersiveCloseX('center',100,500,600)).toBe(280);
  expect(immersiveCloseX('left',100,500,600)).toBe(108);
  expect(immersiveCloseX('right',100,500,600)).toBe(452);
  expect(immersiveCloseX('left',-100,300,600)).toBe(0);
  expect(immersiveCloseX('right',100,800,600)).toBe(560);
 });
});
