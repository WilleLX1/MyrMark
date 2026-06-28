import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../env";

export interface TokenPayload {
  userId: string;
  username: string;
}

const SALT_ROUNDS = 10;
const TOKEN_TTL = "7d";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: TOKEN_TTL });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (typeof decoded === "object" && decoded && "userId" in decoded) {
      return decoded as TokenPayload;
    }
    return null;
  } catch {
    return null;
  }
}
