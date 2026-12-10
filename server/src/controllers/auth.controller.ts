import { asyncHandler } from '../utils/asyncHandler.js';
import { SESSION_COOKIE_NAME } from '../middleware/auth.js';
import {
  loginUser,
  getUserById,
  getSessionCookieOptions,
} from '../services/auth.service.js';

export const login = asyncHandler(async (req, res) => {
  const { token, user } = await loginUser(req.validated.body);
  res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
  res.status(200).json({ data: { user }, error: null });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(SESSION_COOKIE_NAME, { ...getSessionCookieOptions(), maxAge: undefined });
  res.status(200).json({ data: { loggedOut: true }, error: null });
});

export const me = asyncHandler(async (req, res) => {
  const user = await getUserById(req.user!.id);
  res.status(200).json({ data: { user }, error: null });
});
