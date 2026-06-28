import type { NextFunction, Request, Response } from "express";
import { verifyToken, type TokenPayload } from "./auth";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

/** Express-middleware som kräver en giltig JWT i Authorization-headern. */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  if (!token) {
    res.status(401).json({ error: "Ingen autentiseringstoken angavs." });
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: "Ogiltig eller utgången token." });
    return;
  }
  req.user = payload;
  next();
}
