import type { SessionData, ExportRequest, EmailSubmission } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  saveSession(session: SessionData): Promise<SessionData>;
  getSession(id: string): Promise<SessionData | undefined>;
  getAllSessions(): Promise<SessionData[]>;
  deleteSession(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private sessions: Map<string, SessionData>;

  constructor() {
    this.sessions = new Map();
  }

  async saveSession(session: SessionData): Promise<SessionData> {
    const sessionWithId = {
      ...session,
      id: session.id || randomUUID()
    };
    this.sessions.set(sessionWithId.id, sessionWithId);
    return sessionWithId;
  }

  async getSession(id: string): Promise<SessionData | undefined> {
    return this.sessions.get(id);
  }

  async getAllSessions(): Promise<SessionData[]> {
    return Array.from(this.sessions.values());
  }

  async deleteSession(id: string): Promise<boolean> {
    return this.sessions.delete(id);
  }
}

export const storage = new MemStorage();
