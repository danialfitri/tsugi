import { Issue, IssueStatus, RegisterEntry, WeeklyCheck } from '@tsugi/schema';
import { db } from './db.ts';
import { parseOrThrow } from './parse.ts';

export async function addRegisterEntry(input: unknown): Promise<RegisterEntry> {
  const entry = parseOrThrow(RegisterEntry, input);
  await db.registerEntries.add(entry);
  return entry;
}

export async function deleteRegisterEntry(id: string): Promise<void> {
  await db.registerEntries.delete(id);
}

/** Specs recorded before for this category, newest first. Used for mix-up warnings. */
export async function previousSpecs(vehicleId: string, category: string): Promise<string[]> {
  const entries = await db.registerEntries.where('vehicleId').equals(vehicleId).toArray();
  return entries
    .filter((e) => e.category === category)
    .sort((a, b) => b.date.localeCompare(a.date) || b.odometerKm - a.odometerKm)
    .map((e) => e.spec);
}

export async function addWeeklyCheck(input: unknown): Promise<WeeklyCheck> {
  const check = parseOrThrow(WeeklyCheck, input);
  await db.weeklyChecks.add(check);
  return check;
}

export async function linkCheckToIssue(checkId: string, issueId: string): Promise<void> {
  await db.weeklyChecks.update(checkId, { issueId });
}

export async function saveIssue(input: unknown): Promise<Issue> {
  const issue = parseOrThrow(Issue, input);
  await db.issues.put(issue);
  return issue;
}

export async function setIssueStatus(id: string, status: IssueStatus): Promise<void> {
  await db.issues.update(id, { status: IssueStatus.parse(status) });
}

/** Adds a dated note to an issue's timeline, keeping it in date order. */
export async function addIssueNote(id: string, date: string, note: string): Promise<void> {
  const issue = await db.issues.get(id);
  if (!issue) throw new Error(`Unknown issue ${id}`);
  const timeline = [...issue.timeline, { date, note }].sort((a, b) => a.date.localeCompare(b.date));
  await saveIssue({ ...issue, timeline });
}

export async function deleteIssue(id: string): Promise<void> {
  await db.issues.delete(id);
}
