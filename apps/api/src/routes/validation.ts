import type { Context } from "hono";

export function formatZodValidationError(
  result: { success: boolean; error?: { issues: ReadonlyArray<{ message: string }> } },
  c: Context,
) {
  if (!result.success && result.error) {
    const first = result.error.issues[0];
    const message = first ? first.message : "Data tidak valid";
    return c.json({ error: message }, 400);
  }
  return undefined;
}
