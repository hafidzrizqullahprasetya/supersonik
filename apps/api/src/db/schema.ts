import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const adminUsers = pgTable("admin_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const chants = pgTable(
  "chants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sortOrder: integer("sort_order").notNull().default(0),
    title: text("title").notNull(),
    audioUrl: text("audio_url"),
    audioType: text("audio_type").notNull().default("audio/mpeg"),
    lyrics: text("lyrics").array().notNull().default(sql`'{}'::text[]`),
    published: boolean("published").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_chants_sort_order").on(table.sortOrder),
    index("idx_chants_published").on(table.published),
  ],
);

export type AdminUserRow = typeof adminUsers.$inferSelect;
export type SiteSettingRow = typeof siteSettings.$inferSelect;
export type ChantRow = typeof chants.$inferSelect;
