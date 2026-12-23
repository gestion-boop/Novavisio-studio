import {describe,it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {PixabayMusicSource} from '../src/PixabayMusicSource';

describe('Pixabay music source',()=>{
  const markup=renderToStaticMarkup(createElement(PixabayMusicSource));
  it('links to official catalogue in a separate tab with no referrer or opener',()=>{
    expect(markup).toContain('href="https://pixabay.com/fr/music/" target="_blank" rel="noopener noreferrer"');
    expect(markup).toContain('Rechercher une musique sur Pixabay');
    expect(markup).not.toMatch(/<(iframe|script|audio|img)\b/i);
  });
  it('explains local download/import and official license',()=>{
    expect(markup).toContain('piste MP3');
    expect(markup).toContain('importe le fichier ici');
    expect(markup).toContain('Ne redistribue pas le MP3 seul');
    expect(markup).toContain('href="https://pixabay.com/service/license-summary/" target="_blank" rel="noopener noreferrer"');
  });
});
