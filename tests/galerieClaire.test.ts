import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {galleryInitials} from '../src/PhotoGallery';

describe('galerie photo claire',()=>{
  it('monogramme de secours : sigle gardé, sinon deux initiales',()=>{
    expect(galleryInitials('BP Entreprises et Services')).toBe('BP');
    expect(galleryInitials('Camping Figurotta')).toBe('CF');
    expect(galleryInitials('Au Bureau')).toBe('AB');
    expect(galleryInitials('')).toBe('•');
  });
  it('option de projet, validée et branchée dans la visite et l’éditeur',()=>{
    expect(readFileSync('src/storage.ts','utf8')).toContain("typeof p.galerieClaire!=='boolean'");
    for(const f of ['src/tour.tsx','src/main.tsx'])expect(readFileSync(f,'utf8')).toContain('light={project.galerieClaire===true}');
    expect(readFileSync('src/main.tsx','utf8')).toContain('Galerie photo claire');
    expect(readFileSync('src/windowAnim.css','utf8')).toContain('.nv-pg-light.nv-pg-lux');
  });
});
