import { Router } from 'express';
import { isVisionConfigured } from '../../ai/photo-challenge.js';

const router = Router();

router.get('/', (_req, res) => {
  const ai = Boolean(process.env['AWS_BEARER_TOKEN_BEDROCK']?.trim() && process.env['BEDROCK_MODEL_ID']?.trim());
  const vision = ai && isVisionConfigured();
  res.json({
    success: true,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      capabilities: { ai, vision },
    },
  });
});

export default router;
