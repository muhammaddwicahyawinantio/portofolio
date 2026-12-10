import type { Request } from 'express';

declare global {
  namespace Express {
    interface UserPayload {
      id: string;
      email: string;
      name?: string;
      role: string;
    }

    interface Request {
      user?: UserPayload;
      validated: {
        body?: any;
        query?: any;
        params?: any;
      };
    }
  }
}

export type AuthenticatedRequest = Request & {
  user: Express.UserPayload;
};
