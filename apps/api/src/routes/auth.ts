import { changePasswordSchema, loginSchema } from "@civilion/shared";
import { zValidator } from "@hono/zod-validator";
import bcrypt from "bcryptjs";
import { Hono } from "hono";
import type { AppConfig } from "../config.js";
import type { ApiStore } from "../db/store.js";
import {
  type AuthVariables,
  createRequireAuth,
  signAdminToken,
  TOKEN_TTL_SECONDS,
} from "../middleware/auth.js";
import { createRateLimiter } from "../middleware/rate-limit.js";
import { formatZodValidationError } from "./validation.js";

export function createAuthRoutes(store: ApiStore, config: AppConfig) {
  const requireAuth = createRequireAuth(config.jwtSecret);
  const loginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: config.env === "test" ? 5 : 15,
  });

  return new Hono<{ Variables: AuthVariables }>()
    .post(
      "/login",
      loginLimiter,
      zValidator("json", loginSchema, formatZodValidationError),
      async (c) => {
        const { email, password } = c.req.valid("json");
        const user = await store.findAdminByEmail(email);

        if (!user) {
          return c.json({ error: "Email atau password salah" }, 401);
        }

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) {
          return c.json({ error: "Email atau password salah" }, 401);
        }

        const token = await signAdminToken({ id: user.id, email: user.email }, config.jwtSecret);
        return c.json({
          access_token: token,
          token_type: "Bearer" as const,
          expires_in: TOKEN_TTL_SECONDS,
          user: {
            id: user.id,
            email: user.email,
          },
        });
      },
    )
    .get("/me", requireAuth, (c) => {
      const user = c.get("user");
      return c.json({
        user: {
          id: user.userId,
          email: user.email,
          role: user.role,
        },
      });
    })
    .post(
      "/change-password",
      requireAuth,
      zValidator("json", changePasswordSchema, formatZodValidationError),
      async (c) => {
        const { oldPassword, newPassword } = c.req.valid("json");
        const authUser = c.get("user");
        const user = await store.findAdminById(authUser.userId);
        if (!user) {
          return c.json({ error: "User tidak ditemukan" }, 404);
        }

        const isValid = await bcrypt.compare(oldPassword, user.passwordHash);
        if (!isValid) {
          return c.json({ error: "Password lama salah" }, 401);
        }

        const newHash = await bcrypt.hash(newPassword, 12);
        await store.updateAdminPassword(user.id, newHash);
        return c.json({ message: "Password berhasil diperbarui" });
      },
    );
}
