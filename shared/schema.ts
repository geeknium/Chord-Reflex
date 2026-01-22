import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  totalQuestions: integer("total_questions").notNull(),
  durationSeconds: integer("duration_seconds"), // null if manual skip
  isManualSkip: boolean("is_manual_skip").default(false),
  chordCount: integer("chord_count").default(1),
  completedAt: timestamp("completed_at").defaultNow(),
});

export const insertSessionSchema = createInsertSchema(sessions).omit({ id: true, completedAt: true });

export type Session = typeof sessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;
