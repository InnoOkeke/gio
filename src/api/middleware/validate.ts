import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema } from 'zod';
import type { Lang } from '../../i18n/index.js';
import { requestLang } from './lang.js';

export function validate(schemaOrFactory: ZodSchema | ((lang: Lang) => ZodSchema)) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const schema = typeof schemaOrFactory === 'function' ? schemaOrFactory(requestLang(req)) : schemaOrFactory;
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ success: false, error: result.error.issues });
      return;
    }
    req.body = result.data;
    next();
  };
}
