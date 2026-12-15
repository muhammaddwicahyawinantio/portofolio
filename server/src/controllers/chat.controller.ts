import { asyncHandler } from '../utils/asyncHandler.js';
import { handleChatStream } from '../services/chat.service.js';
import { extractClientIp } from '../utils/ipLocation.js';

export const postChat = asyncHandler(async (req, res) => {
  const controller = new AbortController();
  req.on('close', () => controller.abort());

  const { sessionId, message, history, lang } = req.validated.body;
  const ip = extractClientIp(req);
  const userAgent = String(req.get('user-agent') || '');

  await handleChatStream({
    sessionId,
    message,
    history,
    lang,
    ip,
    userAgent,
    res,
    signal: controller.signal,
  });
});
