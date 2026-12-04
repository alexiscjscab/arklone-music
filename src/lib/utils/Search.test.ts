import { describe, expect, it } from 'vitest';
import { matchesSearch } from './Search';

describe('matchesSearch', () => {
  it('matches values case-insensitively and ignores surrounding query whitespace', () => {
    expect(matchesSearch(['Título', null, 'Artista'], '  ARTISTA  ')).toBe(true);
    expect(matchesSearch(['Título', undefined, 'Artista'], 'no existe')).toBe(false);
  });

  it('treats an empty query as a match', () => {
    expect(matchesSearch(['Título'], '   ')).toBe(true);
  });
});
