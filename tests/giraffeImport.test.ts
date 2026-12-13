import {describe, expect, it} from 'vitest';
import {parseGiraffeLink, giraffeTourMeta, giraffeSphereHotspots, GIRAFFE_SPHERE_STYLE} from '../shared/giraffeCore.js';

describe('import Giraffe360', () => {
  it('reconnaît le lien public et le tableau de bord', () => {
    expect(parseGiraffeLink('https://tour.giraffe360.com/1e9dcd05646741eeb930dfe6eea7e1a3'))
      .toEqual({kind: 'tour', tourId: '1e9dcd05646741eeb930dfe6eea7e1a3', url: 'https://tour.giraffe360.com/1e9dcd05646741eeb930dfe6eea7e1a3'});
    expect(parseGiraffeLink('https://dashboard.giraffe360.com/fr/conseils-finances/projects/b3215aa3a87a4a018b4e60ef74f192ea/'))
      .toMatchObject({kind: 'dashboard', workspace: 'conseils-finances', projectId: 'b3215aa3a87a4a018b4e60ef74f192ea'});
    expect(parseGiraffeLink('https://example.com/visite')).toBeNull();
  });

  it('lit titre, vignette et dossier du projet dans la page publique', () => {
    const meta = giraffeTourMeta(`<html><head><title>251 quarante</title>
      <meta property="og:title" content="251 quarante">
      <meta property="og:image" content="https://premium.giraffe360.com/conseils-finances/b3215aa3a87a4a018b4e60ef74f192ea/thumb.jpg">
      <base href="https://storage.giraffe360.com/conseils-finances/b3215aa3a87a4a018b4e60ef74f192ea/">
      </head><body><div data-protected="false"></div></body></html>`);
    expect(meta.title).toBe('251 quarante');
    expect(meta.workspace).toBe('conseils-finances');
    expect(meta.projectId).toBe('b3215aa3a87a4a018b4e60ef74f192ea');
    expect(meta.thumbnailUrl).toContain('thumb.jpg');
    expect(meta.protectedTour).toBe(false);
  });

  it('pose des sphères jaunes respirantes avec la destination en titre', () => {
    const links = giraffeSphereHotspots([
      {id: 'a', name: 'Entrée'}, {id: 'b', name: 'Salon'}, {id: 'c', name: 'Cuisine'},
    ]);
    expect(links[0]).toHaveLength(1);
    expect(links[0][0]).toMatchObject({target: 'b', title: 'Salon', sphere: true, sphereRimColor: '#ffd23f'});
    expect(links[1].map(h => h.title)).toEqual(['Cuisine', 'Entrée']);
    expect(GIRAFFE_SPHERE_STYLE.sphereBounce).toBeGreaterThan(0);
    expect(GIRAFFE_SPHERE_STYLE.sphereRipple).toBeGreaterThan(0);
  });
});
