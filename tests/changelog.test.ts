import {describe,expect,it} from 'vitest';
import {CHANGELOG,formatChangelogDate} from '../src/changelog';

describe('changelog',()=>{
  it('est trié du plus récent au plus ancien, sans doublon de date',()=>{
    const dates=CHANGELOG.map(e=>e.date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(new Set(dates).size).toBe(dates.length);
  });
  it('chaque entrée a une date valide et des lignes non vides',()=>{
    for(const e of CHANGELOG){
      expect(e.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(e.date))).toBe(false);
      expect(e.items.length).toBeGreaterThan(0);
      for(const item of e.items)expect(item.trim().length).toBeGreaterThan(5);
    }
  });
  it('formate la date en français',()=>{expect(formatChangelogDate('2026-12-03')).toMatch(/3 décembre 2026/);});
});
