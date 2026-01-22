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
    const { db } = await import("./db");
    const [newSession] = await db.insert(sessions).values(session).returning();
    return newSession;
  }

  async getSessions(): Promise<Session[]> {
    const { db } = await import("./db");
    return await db.select().from(sessions).orderBy(sessions.completedAt);
  }
}

export class MemStorage implements IStorage {
  private sessions: Map<number, Session>;
  private currentId: number;

  constructor() {
    this.sessions = new Map();
    this.currentId = 1;
  }

  async createSession(session: InsertSession): Promise<Session> {
    const id = this.currentId++;
    const newSession: Session = { ...session, id, completedAt: session.completedAt || new Date() };
    this.sessions.set(id, newSession);
    return newSession;
  }

  async getSessions(): Promise<Session[]> {
    return Array.from(this.sessions.values()).sort((a, b) => 
      (a.completedAt?.getTime() || 0) - (b.completedAt?.getTime() || 0)
    );
  }
}

export const storage = process.env.DATABASE_URL 
  ? new DatabaseStorage() 
  : new MemStorage();
