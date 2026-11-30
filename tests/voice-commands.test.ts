import { describe, it, expect } from 'vitest';
import { parseVoiceCommand } from '../src/ui/voice-commands.js';

describe('voice commands', () => {
  it.each([
    ['run it', 'run'],
    ['Run it!', 'run'],
    ['play again', 'run'],
    ['Stop.', 'pause'],
    ['please go slower', 'slower'],
    ['hey Gio, faster', 'faster'],
    ['super fast', 'zoom'],
    ['What did I make?', 'explain'],
    ['save it please', 'save'],
    ['start over', 'new'],
    ['oops', 'undo'],
    ['give me a hint', 'hint'],
    ["I'm stuck", 'hint'],
    ['im stuck', 'hint'],
    ['I am stuck!', 'hint'],
    ['stuck', 'hint'],
    ['I need help', 'hint'],
    ['help me', 'hint'],
    ['be quiet', 'quiet'],
    ['talk to me', 'talk'],
  ])('"%s" is the %s command', (text, command) => {
    expect(parseVoiceCommand(text)).toBe(command);
  });

  it.each(['draw a fast car', 'make it run around in circles', 'a stop sign', 'draw a slow snail', 'a big star', 'make a game where I save the princess'])(
    '"%s" is a drawing request, not a command',
    (text) => {
      expect(parseVoiceCommand(text)).toBeNull();
    },
  );

  it.each([
    ['fr', "s'il te plaît dessine", 'run'],
    ['fr', 'Gio, arrête !', 'pause'],
    ['fr', 'plus lent', 'slower'],
    ['fr', 'plus vite', 'faster'],
    ['fr', 'explique mon code', 'explain'],
    ['fr', 'je suis bloqué', 'hint'],
    ['fr', 'lis moi', 'talk'],
    ['fr', 'run it', 'run'],
    ['es', 'por favor ejecuta', 'run'],
    ['es', 'oye tortuga más lento', 'slower'],
    ['es', 'más rápido', 'faster'],
    ['es', 'estoy atascada', 'hint'],
    ['es', 'léeme', 'talk'],
    ['pcm', 'abeg run am', 'run'],
    ['pcm', 'slow down', 'slower'],
    ['pcm', 'fast fast', 'faster'],
    ['pcm', 'wetin i draw', 'explain'],
    ['pcm', 'i don stuck', 'hint'],
    ['pcm', 'keep quiet', 'quiet'],
  ] as const)('in %s, "%s" is %s', (lang, text, command) => {
    expect(parseVoiceCommand(text, lang)).toBe(command);
  });

  it.each([
    ['fr', 'dessine une voiture rapide'],
    ['es', 'dibuja un coche rápido'],
    ['pcm', 'draw one fine big house'],
  ] as const)('in %s, "%s" stays a drawing prompt', (lang, text) => {
    expect(parseVoiceCommand(text, lang)).toBeNull();
  });
});
