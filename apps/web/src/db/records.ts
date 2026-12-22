import { Issue, IssueStatus, type RedFlagAnswer, RegisterEntry, WeeklyCheck } from '@tsugi/schema';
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
  await db.transaction('rw', db.weeklyChecks, async () => {
    const check = await db.weeklyChecks.get(checkId);
    if (!check) throw new Error(`Unknown weekly check ${checkId}`);
    await db.weeklyChecks.put(parseOrThrow(WeeklyCheck, { ...check, issueId }));
  });
}

/** Saves an issue opened from a weekly check and links the two, together or not at all. */
export async function openIssueFromCheck(checkId: string, input: unknown): Promise<Issue> {
  return db.transaction('rw', db.issues, db.weeklyChecks, async () => {
    const issue = await saveIssue(input);
    await linkCheckToIssue(checkId, issue.id);
    return issue;
  });
}

/** Sets or clears the safety-check answer on the stored issue, keeping any other recent change. */
export async function setIssueRedFlags(
  id: string,
  answer: RedFlagAnswer | undefined,
): Promise<void> {
  await db.transaction('rw', db.issues, async () => {
    const stored = await db.issues.get(id);
    if (!stored) throw new Error(`Unknown issue ${id}`);
    const { redFlags: _old, ...rest } = stored;
    await saveIssue(answer ? { ...rest, redFlags: answer } : rest);
  });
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
  await db.transaction('rw', db.issues, async () => {
    const issue = await db.issues.get(id);
    if (!issue) throw new Error(`Unknown issue ${id}`);
    const timeline = [...issue.timeline, { date, note }].sort((a, b) =>
      a.date.localeCompare(b.date),
    );
    await saveIssue({ ...issue, timeline });
  });
}

/** Deletes an issue and its photos. */
export async function deleteIssue(id: string): Promise<void> {
  await db.transaction('rw', db.issues, db.photos, async () => {
    const issue = await db.issues.get(id);
    await db.photos.bulkDelete((issue?.photos ?? []).map((p) => p.id));
    await db.issues.delete(id);
  });
}
