"use server";

import { AiError, aiEnabled, generateJson } from "@/lib/ai";
import { getClaims } from "@/lib/auth/dal";
import { DRAFT_INSTRUCTIONS, MAX_SENTENCE, MIN_SENTENCE, draftSchema, normalizeSentence, readDraft, type DraftOutcome } from "@/lib/habits/draft";

const LIMIT = 10;
const HOUR = 3_600_000;
const MANUAL = "You can fill in the form below.";

// Kept per server process to cap spending on repeated requests.
const usage = new Map<string, number[]>();
const cache = new Map<string, DraftOutcome>();

function allow(userId: string, now: number) {
  const recent = (usage.get(userId) ?? []).filter((t) => now - t < HOUR);
  if (recent.length >= LIMIT) return false;
  if (usage.size > 1000) usage.clear();
  usage.set(userId, [...recent, now]);
  return true;
}

export async function draftHabit(input: string): Promise<DraftOutcome> {
  const claims = await getClaims();
  if (!claims) return { ok: false, message: "You've been signed out. Sign in again to keep going." };
  if (!aiEnabled()) return { ok: false, message: `Drafting isn't available. ${MANUAL}` };

  const sentence = typeof input === "string" ? normalizeSentence(input) : "";
  if (sentence.length < MIN_SENTENCE || sentence.length > MAX_SENTENCE) {
    return { ok: false, message: `Describe the habit in ${MIN_SENTENCE} to ${MAX_SENTENCE} characters.` };
  }

  const key = `${claims.sub}:${sentence.toLowerCase()}`;
  const cached = cache.get(key);
  if (cached) return cached;
  if (!allow(claims.sub, Date.now())) return { ok: false, message: `That's a lot of drafts for one hour. ${MANUAL}` };

  try {
    const outcome = readDraft(await generateJson(DRAFT_INSTRUCTIONS, sentence, draftSchema));
    if (!outcome) return { ok: false, message: `Couldn't draft that one. ${MANUAL}` };
    if (cache.size > 500) cache.clear();
    cache.set(key, outcome);
    return outcome;
  } catch (error) {
    const quota = error instanceof AiError && error.reason === "quota";
    return { ok: false, message: `${quota ? "Drafting has hit its limit for now." : "Couldn't draft that right now."} ${MANUAL}` };
  }
}
