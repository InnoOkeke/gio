import { beforeEach, describe, expect, it, vi } from 'vitest';
import { serverError } from '../src/i18n/index.js';

const chatMock = vi.fn();
vi.mock('../src/ai/bedrock.js', () => ({
  chat: (...args: unknown[]) => chatMock(...args),
}));

const { generateLogo, explainLogo } = await import('../src/ai/logo-assistant.js');
const { hintLogo } = await import('../src/ai/tutor.js');

describe('multilingual AI assistant and tutor (mocked Bedrock)', () => {
  beforeEach(() => {
    chatMock.mockReset();
  });

  it('localizes valid generated Logo into French, Spanish and Pidgin', async () => {
    chatMock.mockResolvedValueOnce('; Fleur\nREPEAT 4 [FD 80 RT 90]');
    const frCode = await generateLogo({ prompt: 'un carré', style: 'code', lang: 'fr' });
    expect(frCode).toContain('REPETE 4 [AV 80 TD 90]');
    expect(String((chatMock.mock.calls[0]![0] as { content: string }[])[0]!.content)).toContain('Language (French)');

    chatMock.mockResolvedValueOnce('; Cuadrado\nREPEAT 4 [FD 80 RT 90]');
    const esCode = await generateLogo({ prompt: 'un cuadrado', style: 'code', lang: 'es' });
    expect(esCode).toContain('REPITE 4 [AV 80 DE 90]');

    chatMock.mockResolvedValueOnce('; Fine box\nREPEAT 4 [FORWARD 80 RIGHT 90]');
    const pcmCode = await generateLogo({ prompt: 'draw box', style: 'code', lang: 'pcm' });
    expect(pcmCode).toContain('DOAGAIN 4 [GO 80 RIGHT 90]');
  });

  it('rejects blocked words returned by AI in another language and throws localized error', async () => {
    chatMock.mockResolvedValue('; putain\nFD 80');
    await expect(generateLogo({ prompt: 'une étoile', style: 'code', lang: 'fr' })).rejects.toThrow(
      serverError('fr', 'aiBadProgram', { problem: 'the output contains words that are not suitable for children' }),
    );
  });

  it('localizes explainLogo errors and redirects blocked explanations', async () => {
    await expect(explainLogo({ code: 'FD', style: 'code', lang: 'es' })).rejects.toThrow(/Arregla primero la línea 1/);

    chatMock.mockResolvedValueOnce('• La tortue avance tout droit.');
    const ok = await explainLogo({ code: 'AVANCE 50', style: 'code', lang: 'fr' });
    expect(ok).toContain('La tortue');
    expect(String((chatMock.mock.calls[0]![0] as { content: string }[])[0]!.content)).toContain('Language (French)');

    chatMock.mockResolvedValueOnce('Ceci contient merde.');
    await expect(explainLogo({ code: 'AVANCE 50', style: 'code', lang: 'fr' })).rejects.toThrow(serverError('fr', 'aiRedirect'));
  });

  it('rejects French number words at hint level 1 and diffs localized code at level 3', async () => {
    chatMock
      .mockResolvedValueOnce('Combien de côtés, quatre ?')
      .mockResolvedValueOnce('Que fait la tortue après chaque côté ?');
    const h1 = await hintLogo({ level: 1, code: 'REPETE 3 [AVANCE 100 DROITE 90]', style: 'code', questId: 'c-square', lang: 'fr' });
    expect(h1.text).toBe('Que fait la tortue après chaque côté ?');
    expect(chatMock).toHaveBeenCalledTimes(2);

    chatMock.mockResolvedValueOnce('Change le nombre de répétitions.\n```logo\nREPEAT 4 [FORWARD 100 RIGHT 90]\n```');
    const h3 = await hintLogo({ level: 3, code: 'REPETE 3 [AVANCE 100 DROITE 90]', style: 'code', questId: 'c-square', lang: 'fr' });
    expect(h3.changes).toEqual([
      { line: 1, was: 'REPETE 3 [AVANCE 100 DROITE 90]', now: 'REPETE 4 [AVANCE 100 DROITE 90]' },
    ]);
  });
});
