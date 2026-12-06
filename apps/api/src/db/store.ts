import type { Chant, SiteSettings } from "@civilion/shared";
import { and, asc, eq, ne, sql } from "drizzle-orm";
import type { Database } from "./index.js";
import { type AdminUserRow, adminUsers, type ChantRow, chants, siteSettings } from "./schema.js";

export interface CreateChantRecord {
  title: string;
  sortOrder: number;
  audioUrl: string | null;
  audioType: string;
  lyrics: string[];
  published: boolean;
}

export interface UpdateChantRecord {
  title?: string;
  sortOrder?: number;
  audioUrl?: string | null;
  audioType?: string;
  lyrics?: string[];
  published?: boolean;
}

export interface ApiStore {
  findAdminByEmail(email: string): Promise<AdminUserRow | null>;
  findAdminById(id: string): Promise<AdminUserRow | null>;
  updateAdminPassword(id: string, passwordHash: string): Promise<void>;
  listChants(includeDrafts: boolean): Promise<Chant[]>;
  createChant(data: CreateChantRecord): Promise<Chant>;
  updateChant(id: string, data: UpdateChantRecord): Promise<Chant | null>;
  deleteChant(id: string): Promise<Chant | null>;
  countOtherChantsUsingAudio(excludeId: string, audioUrl: string): Promise<number>;
  getSettings(): Promise<SiteSettings>;
  upsertSettings(updates: SiteSettings): Promise<SiteSettings>;
}

function serializeChant(row: ChantRow): Chant {
  return {
    id: row.id,
    sort_order: row.sortOrder,
    title: row.title,
    audio_url: row.audioUrl,
    audio_type: row.audioType,
    lyrics: row.lyrics,
    published: row.published,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

export function createDrizzleStore(db: Database): ApiStore {
  return {
    async findAdminByEmail(email) {
      const [row] = await db
        .select()
        .from(adminUsers)
        .where(sql`LOWER(${adminUsers.email}) = LOWER(${email})`)
        .limit(1);
      return row ?? null;
    },

    async findAdminById(id) {
      const [row] = await db.select().from(adminUsers).where(eq(adminUsers.id, id)).limit(1);
      return row ?? null;
    },

    async updateAdminPassword(id, passwordHash) {
      await db
        .update(adminUsers)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(adminUsers.id, id));
    },

    async listChants(includeDrafts) {
      const rows = includeDrafts
        ? await db.select().from(chants).orderBy(asc(chants.sortOrder), asc(chants.createdAt))
        : await db
            .select()
            .from(chants)
            .where(eq(chants.published, true))
            .orderBy(asc(chants.sortOrder), asc(chants.createdAt));
      return rows.map(serializeChant);
    },

    async createChant(data) {
      const [row] = await db
        .insert(chants)
        .values({
          title: data.title,
          sortOrder: data.sortOrder,
          audioUrl: data.audioUrl,
          audioType: data.audioType,
          lyrics: data.lyrics,
          published: data.published,
        })
        .returning();
      if (!row) throw new Error("Failed to insert chant");
      return serializeChant(row);
    },

    async updateChant(id, data) {
      const patch: Partial<typeof chants.$inferInsert> = { updatedAt: new Date() };
      if (data.title !== undefined) patch.title = data.title;
      if (data.sortOrder !== undefined) patch.sortOrder = data.sortOrder;
      if (data.audioUrl !== undefined) patch.audioUrl = data.audioUrl;
      if (data.audioType !== undefined) patch.audioType = data.audioType;
      if (data.lyrics !== undefined) patch.lyrics = data.lyrics;
      if (data.published !== undefined) patch.published = data.published;

      const [row] = await db.update(chants).set(patch).where(eq(chants.id, id)).returning();
      return row ? serializeChant(row) : null;
    },

    async deleteChant(id) {
      const [row] = await db.delete(chants).where(eq(chants.id, id)).returning();
      return row ? serializeChant(row) : null;
    },

    async countOtherChantsUsingAudio(excludeId, audioUrl) {
      const rows = await db
        .select({ id: chants.id })
        .from(chants)
        .where(and(ne(chants.id, excludeId), eq(chants.audioUrl, audioUrl)));
      return rows.length;
    },

    async getSettings() {
      const rows = await db.select().from(siteSettings);
      const map: Record<string, unknown> = {};
      for (const row of rows) {
        map[row.key] = row.value;
      }
      return map as SiteSettings;
    },

    async upsertSettings(updates) {
      const saved: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(updates)) {
        if (value === undefined) continue;
        const [row] = await db
          .insert(siteSettings)
          .values({ key, value: value as Record<string, unknown>, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: siteSettings.key,
            set: { value: value as Record<string, unknown>, updatedAt: new Date() },
          })
          .returning();
        if (row) saved[row.key] = row.value;
      }
      return saved as SiteSettings;
    },
  };
}
