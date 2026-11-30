import { describe, expect, it } from 'vitest';
import { messages as en } from '../src/i18n/locales/en.js';
import { getLocale, LANGS } from '../src/i18n/index.js';
import { parse } from '../src/logo/index.js';

/** Messages whose English text is a whole Logo program: hints a child may copy straight into the editor. */
const e = en as Record<string, string>;
const parses = (code: string) => {
  try {
    parse(code);
    return true;
  } catch {
    return false;
  }
};
const CODE_KEYS = Object.keys(e).filter(
  (k) => /^[A-Z]/.test(e[k]!) && /\b(FD|REPEAT|SETPENCOLOR|CIRCLE|RT|LT|BK)\b/.test(e[k]!) && !/[.!?]$/.test(e[k]!.trim()) && parses(e[k]!),
);

describe('code-only hints', () => {
  it('finds the code hints', () => {
    expect(CODE_KEYS.length).toBeGreaterThan(10);
  });
  for (const { id } of LANGS) {
    it(`every code hint runs in ${id}`, () => {
      const messages = getLocale(id).messages as Record<string, string>;
      const broken = CODE_KEYS.filter((k) => !parses(messages[k] ?? e[k]!)).map((k) => `${k}: ${messages[k]}`);
      expect(broken).toEqual([]);
    });
  }
});
