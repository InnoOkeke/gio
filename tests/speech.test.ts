import { describe, expect, it } from 'vitest';
import { pickVoice, speakable } from '../src/ui/speech.js';

function fakeVoice(lang: string, name: string, localService = false): SpeechSynthesisVoice {
  return {
    lang,
    name,
    localService,
    default: false,
    voiceURI: name,
  };
}

describe('speech voice selection and speakable formatting', () => {
  const enUs = fakeVoice('en-US', 'English US');
  const enNg = fakeVoice('en-NG', 'English Nigeria', true);
  const frFr = fakeVoice('fr-FR', 'French FR', true);
  const esEs = fakeVoice('es-ES', 'Spanish ES', true);

  it('picks Nigerian English first for Pidgin and falls back to English', () => {
    expect(pickVoice([enUs, enNg], 'pcm')).toBe(enNg);
    expect(pickVoice([enUs], 'pcm')).toBe(enUs);
  });

  it('picks matching fr/es voices and refuses English fallback when missing', () => {
    expect(pickVoice([enUs, frFr], 'fr')).toBe(frFr);
    expect(pickVoice([enUs, esEs], 'es')).toBe(esEs);
    expect(pickVoice([enUs], 'fr')).toBeNull();
    expect(pickVoice([enUs], 'es')).toBeNull();
  });

  it('expands localized Logo words for read-aloud', () => {
    expect(speakable('REPETE 4 [AVANCE 50]', 'fr')).toEqual(['répète 4, avance 50.']);
    expect(speakable('PONCOLOR "red', 'es')).toEqual(['pon color red.']);
  });
});
