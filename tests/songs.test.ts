import { describe, expect, it } from 'vitest';
import { check, execute, localizeSource, toBlocks } from '../src/logo/index.js';
import { CODING_SONGS, composeSong, songsFor } from '../src/logo/songs.js';

describe('coding songs', () => {
  it('all curated songs parse, execute cleanly, and play notes', () => {
    for (const song of CODING_SONGS) {
      const parsed = check(song.code);
      expect(parsed.ok, `${song.id} parses`).toBe(true);
      const ran = execute(song.code);
      expect(ran.ok, `${song.id} runs`).toBe(true);
      if (ran.ok) {
        expect(ran.result.events.some((e) => e.type === 'play'), `${song.id} plays`).toBe(true);
      }
      if (song.audience === 'both' && parsed.ok) {
        expect(toBlocks(parsed.program).ok, `${song.id} converts to blocks`).toBe(true);
      }
    }
  });

  it('filters songs by age mode and translates into French, Spanish and Pidgin', () => {
    expect(songsFor('little').length).toBe(3);
    expect(songsFor('coder').length).toBe(CODING_SONGS.length);
    for (const lang of ['pcm', 'fr', 'es'] as const) {
      for (const song of CODING_SONGS) {
        const localized = localizeSource(song.code, lang);
        expect(execute(localized).ok, `${song.id} runs in ${lang}`).toBe(true);
      }
    }
  });

  it('composeSong builds block-compatible and coder programs safely', () => {
    const simple = composeSong(['C', 'INVALID', 'E', 'R', 'G'], 4, 'square', true);
    const parsed = check(simple);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(toBlocks(parsed.program).ok).toBe(true);
    const ran = execute(simple);
    expect(ran.ok).toBe(true);

    const spin = composeSong([], 99, 'spin', false);
    expect(spin).toContain('REPEAT 12');
    expect(spin).toContain('PLAY [C E G]');
    expect(execute(spin).ok).toBe(true);
  });
});
