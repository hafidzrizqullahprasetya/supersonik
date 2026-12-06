import type { Context, MiddlewareHandler } from "hono";
import { sign, verify } from "hono/jwt";

export interface AdminJwtPayload {
  userId: string;
  email: string;
  role: "admin";
  exp: number;
  [key: string]: unknown;
}

export interface AuthVariables {
  user: AdminJwtPayload;
}

export const TOKEN_TTL_SECONDS = 7 * 24 * 3600;

export async function signAdminToken(
  user: { id: string; email: string },
  secret: string,
): Promise<string> {
  const payload: AdminJwtPayload = {
    userId: user.id,
    email: user.email,
    role: "admin",
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  };
  return sign(payload, secret, "HS256");
}

export async function verifyAdminToken(
  token: string,
  secret: string,
): Promise<AdminJwtPayload | null> {
  try {
    const decoded = await verify(token, secret, "HS256");
    if (
      typeof decoded.userId === "string" &&
      typeof decoded.email === "string" &&
      decoded.role === "admin"
    ) {
      return decoded as AdminJwtPayload;
    }
    return null;
  } catch {
    return null;
  }
}

export function extractBearerToken(c: Context): string | null {
  const header = c.req.header("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  return token.length > 0 ? token : null;
}

export function createRequireAuth(jwtSecret: string): MiddlewareHandler<{
  Variables: AuthVariables;
}> {
  return async (c, next) => {
    const token = extractBearerToken(c);
    if (!token) {
      return c.json({ error: "Unauthorized: missing Bearer token" }, 401);
    }

    const payload = await verifyAdminToken(token, jwtSecret);
    if (!payload) {
      return c.json({ error: "Unauthorized: invalid or expired token" }, 401);
    }

    c.set("user", payload);
    await next();
  };
}

export async function isOptionalAdmin(c: Context, jwtSecret: string): Promise<boolean> {
  const token = extractBearerToken(c);
  if (!token) return false;
  const payload = await verifyAdminToken(token, jwtSecret);
  return payload !== null;
}
