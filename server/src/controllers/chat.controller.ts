import { asyncHandler } from '../utils/asyncHandler.js';
import { handleChatStream } from '../services/chat.service.js';

export const postChat = asyncHandler(async (req, res) => {
  const controller = new AbortController();
  req.on('close', () => controller.abort());

  const { sessionId, message, history } = req.validated.body;
  await handleChatStream({
    sessionId,
    message,
    history,
    res,
    signal: controller.signal,
  });
});
