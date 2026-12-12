import {describe,expect,it} from 'vitest';
import {embeddedPlaybackUrl,isDirectVideoLink,validLinkPlayback} from '../src/linkPlayback';

describe('lecture des liens intégrés',()=>{
  it('ne réécrit pas les liens inconnus ni les liens signés',()=>{
    const page='https://exemple.fr/page?sig=a%2Bb';
    const video='https://exemple.fr/presentation.MP4?sig=a%2Bb';
    expect(embeddedPlaybackUrl(page,true)).toBe(page);
    expect(embeddedPlaybackUrl(video,true)).toBe(video);
    expect(isDirectVideoLink(video)).toBe(true);
    expect(isDirectVideoLink('javascript:exemple.mp4')).toBe(false);
  });
  it('ne modifie les paramètres que pour les lecteurs compatibles et un choix explicite',()=>{
    const montage='https://novavisio-studio.vercel.app/au-bureau-montage/?lang=fr';
    expect(embeddedPlaybackUrl(montage)).toBe(montage);
    expect(embeddedPlaybackUrl(montage,false)).toBe(montage+'&nvAutoplay=0');
    const inaya='https://novavisio-studio.vercel.app/inaya-b-video/';
    expect(embeddedPlaybackUrl(inaya,true)).toBe(inaya+'?nvAutoplay=1');
    expect(embeddedPlaybackUrl(inaya,false)).toBe(inaya+'?nvAutoplay=0');
    expect(embeddedPlaybackUrl('https://www.youtube.com/embed/demo',true)).toBe('https://www.youtube.com/embed/demo?autoplay=1');
    expect(embeddedPlaybackUrl('https://www.youtube.com/watch?v=demo',true)).toBe('https://www.youtube.com/watch?v=demo');
  });
  it('valide les nouvelles options tout en acceptant les projets anciens',()=>{
    expect(validLinkPlayback({})).toBe(true);
    expect(validLinkPlayback({linkAutoplay:true,linkMuteMusic:false})).toBe(true);
    expect(validLinkPlayback({linkAutoplay:'true'} as never)).toBe(false);
  });
});
