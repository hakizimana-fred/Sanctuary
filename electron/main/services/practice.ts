import { openDatabase } from "../database";

export type PracticeKind = "scripture" | "prayer" | "contemplation" | "learning" | "journaling" | "recovery" | "charity" | "accountability";

/** Records an optional practice entry from real activity. Never computes a score. */
export function logPractice(kind: PracticeKind, minutes = 0, ref?: string): void {
  openDatabase().prepare("INSERT INTO practice_log (kind, minutes, ref) VALUES (?, ?, ?)").run(kind, minutes, ref ?? null);
}
