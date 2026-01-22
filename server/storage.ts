import { db } from "./db";
import {
  sessions,
  type InsertSession,
  type Session
} from "@shared/schema";

export interface IStorage {
  createSession(session: InsertSession): Promise<Session>;
  getSessions(): Promise<Session[]>;
}

export class DatabaseStorage implements IStorage {
  async createSession(session: InsertSession): Promise<Session> {
    const [newSession] = await db.insert(sessions).values(session).returning();
    return newSession;
  }

  async getSessions(): Promise<Session[]> {
    return await db.select().from(sessions).orderBy(sessions.completedAt);
  }
}

export const storage = new DatabaseStorage();
