import type { NextFunction, Request, Response } from 'express';
import { guessLang, isLang, loadAllLocales, type Lang } from '../../i18n/index.js';

let ready: Promise<void> | undefined;

/** Ensures every server locale is loaded before handling API requests that return localized text. */
export function ensureLocales(_req: Request, _res: Response, next: NextFunction): void {
  ready ??= loadAllLocales();
  ready.then(() => next(), next);
}

/** Resolves the language for an API request from body.lang, X-Gio-Lang, or Accept-Language. */
export function requestLang(req: Request): Lang {
  const bodyLang = (req.body as { lang?: unknown } | undefined)?.lang;
  if (isLang(bodyLang)) return bodyLang;
  const header = req.header('x-gio-lang');
  if (isLang(header)) return header;
  const accept = req.header('accept-language');
  if (accept) {
    const tags = accept.split(',').map((part) => part.split(';')[0]!.trim());
    return guessLang(tags);
  }
  return 'en';
}
