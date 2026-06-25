import "server-only";
import type { CheckIn, Goal as GoalRow, HabitPeriod, Habit as HabitRow, Prisma } from "@/generated/prisma/client";
import {
  EMPTY_CHECK_IN,
  MAX_ACTIVE_HABITS,
  dateLabelFor,
  deriveCheckIn,
  fromDbDate,
  greetingFor,
  isDueOn,
  isEmptyCheckIn,
  isValidTimezone,
  localDateIn,
  localHourIn,
  toDbDate,
  toHabitIcon,
  toTone,
  weekStartOf,
  type CheckInInput,
  type CheckInState,
  type Habit,
  type HabitSummary,
  type HeatmapDay,
  type TodayData,
  type TodayHabit,
} from "@/lib/habits/model";
import { progressBase, progressWithToday, xpFor, type XpHistory } from "@/lib/habits/progression";
import {
  HEATMAP_DAYS,
  addDays,
  dayHistory,
  dayStreakBase,
  tallyDays,
  habitStats,
  overallHistory,
  streakBase,
  weekCountStart,
  withToday,
  type Period,
} from "@/lib/habits/streaks";
import { prisma } from "@/lib/prisma";
import type { NewHabit } from "@/lib/validations/habit";
import type { NewGoal } from "@/lib/validations/world";
import {
  MAX_GOALS,
  MAX_GOAL_DAYS,
  daysBetween,
  defaultGoalTitle,
  goalEffort,
  measureGoal,
  minGoalTarget,
  toPrefs,
  type Goal,
  type WorldPrefs,
} from "@/lib/habits/world";

type Profile = { id: string; email: string | null; name: string | null };

const withHistory = {
  periods: { orderBy: { startDate: "asc" } },
  checkIns: { orderBy: { localDate: "asc" } },
} satisfies Prisma.HabitInclude;

type HabitWithHistory = HabitRow & { periods: HabitPeriod[]; checkIns: CheckIn[] };

function toHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    target: row.target,
    unit: row.unit,
    schedule: row.schedule,
    weeklyTarget: row.weeklyTarget,
    cue: row.cue,
    tinyVersion: row.tinyVersion,
    tone: toTone(row.color),
    icon: toHabitIcon(row.icon),
  };
}

function toCheckIn(row: CheckIn | undefined): CheckInState {
  return row ? { value: row.value, tiny: row.usedTinyVersion, completed: row.completed } : EMPTY_CHECK_IN;
}

function toPeriods(row: HabitRow & { periods: HabitPeriod[] }, timezone: string, firstDone?: string): Period[] {
  if (row.periods.length > 0) {
    return row.periods.map((p) => ({ start: fromDbDate(p.startDate), schedule: p.schedule, weeklyTarget: p.weeklyTarget }));
  }
  // Habits created before schedule history existed.
  const created = localDateIn(timezone, row.createdAt);
  const start = firstDone && firstDone < created ? firstDone : created;
  return [{ start, schedule: row.schedule, weeklyTarget: row.weeklyTarget }];
}

function history(row: HabitWithHistory, timezone: string) {
  const done = new Set(row.checkIns.filter((c) => c.completed).map((c) => fromDbDate(c.localDate)));
  const first = row.checkIns[0] ? fromDbDate(row.checkIns[0].localDate) : undefined;
  return { periods: toPeriods(row, timezone, first), done };
}

function xpHistory(row: HabitWithHistory, timezone: string): XpHistory {
  return {
    ...history(row, timezone),
    id: row.id,
    name: row.name,
    tone: toTone(row.color),
    icon: toHabitIcon(row.icon),
    archived: row.archivedAt !== null,
    entries: row.checkIns.map((c) => {
      const state = toCheckIn(c);
      return { ...state, date: fromDbDate(c.localDate), xp: c.xp ?? xpFor(row, state) };
    }),
  };
}

function toGoal(row: GoalRow): Goal {
  return {
    id: row.id,
    habitId: row.habitId,
    title: row.title,
    target: row.target,
    byAmount: row.byAmount,
    effort: row.effort,
    start: fromDbDate(row.startDate),
    end: row.endDate ? fromDbDate(row.endDate) : null,
  };
}

const toEntry = (c: CheckIn) => ({ ...toCheckIn(c), date: fromDbDate(c.localDate) });

function summarize(row: HabitWithHistory, timezone: string, today: string): HabitSummary {
  const { periods, done } = history(row, timezone);
  return { ...toHabit(row), archived: row.archivedAt !== null, stats: habitStats(periods, done, today, row.schedule) };
}

const include = {
  habits: { orderBy: { createdAt: "asc" }, include: withHistory },
  goals: { orderBy: { createdAt: "asc" } },
} satisfies Prisma.UserInclude;

type LoadedUser = { habits: HabitWithHistory[]; goals: GoalRow[]; world: Prisma.JsonValue };

function baseFor(user: LoadedUser, histories: XpHistory[], today: string) {
  return progressBase(histories, today, user.goals.map(toGoal), toPrefs(user.world));
}

function currentProgress(user: LoadedUser, histories: XpHistory[], today: string) {
  const active = histories.filter((h) => !h.archived);
  const entries = active.flatMap((h) => h.entries.filter((e) => e.date === today).map((e) => ({ ...e, habitId: h.id })));
  return progressWithToday(baseFor(user, histories, today), {
    xp: entries.reduce((sum, e) => sum + e.xp, 0),
    due: tallyDays(active, today).get(today)?.due ?? 0,
    entries,
  });
}

async function loadUser(profile: Profile) {
  const user = await prisma.user.findUnique({ where: { id: profile.id }, include });
  if (user) return user;
  return prisma.user.upsert({ where: { id: profile.id }, update: {}, create: profile, include });
}

function zoneOf(timezone: string | null | undefined) {
  return timezone && isValidTimezone(timezone) ? timezone : null;
}

export async function getToday(profile: Profile, now = new Date()): Promise<TodayData | null> {
  const user = await loadUser(profile);
  const timezone = zoneOf(user.timezone);
  if (!timezone) return null;

  const date = localDateIn(timezone, now);
  const habits: TodayHabit[] = [];
  const progress = baseFor(user, user.habits.map((row) => xpHistory(row, timezone)), date);
  let activeCount = 0;

  for (const row of user.habits) {
    if (row.archivedAt) continue;
    const { periods, done } = history(row, timezone);
    const before = new Set([...done].filter((d) => d < date));
    activeCount += 1;

    const habit = toHabit(row);
    const today = row.checkIns.find((c) => fromDbDate(c.localDate) === date);
    const weekStart = weekCountStart(periods, date);
    const doneEarlierThisWeek = [...before].filter((d) => d >= weekStart).length;
    // Anything already logged today stays visible so it can be undone.
    if (today || isDueOn(habit, date, doneEarlierThisWeek)) {
      habits.push({
        ...habit,
        checkIn: toCheckIn(today),
        doneEarlierThisWeek,
        streak: streakBase(periods, before, date, habit.schedule),
        recent: dayHistory(periods, before, date, habit.schedule).slice(0, -1),
      });
    }
  }

  return {
    date,
    timezone,
    greeting: greetingFor(localHourIn(timezone, now), user.name),
    dateLabel: dateLabelFor(date),
    habits,
    activeCount,
    archivedCount: user.habits.length - activeCount,
    dayStreak: progress.streak,
    doneOffList: progress.offListDone,
    progress,
  };
}

export async function getOverview(profile: Profile, now = new Date()) {
  const user = await loadUser(profile);
  const timezone = zoneOf(user.timezone) ?? "UTC";
  const today = localDateIn(timezone, now);
  const histories = user.habits.map((row) => xpHistory(row, timezone));
  const anyDone = histories.some((h) => h.done.has(today));
  return {
    habits: user.habits.map((row) => summarize(row, timezone, today)),
    dayStreak: withToday(dayStreakBase(histories, today), anyDone),
    progress: currentProgress(user, histories, today),
    activity: overallHistory(histories, today),
  };
}

export async function getHabit(userId: string, habitId: string, now = new Date()) {
  const row = await prisma.habit.findFirst({
    where: { id: habitId, userId },
    include: { ...withHistory, goals: { orderBy: { createdAt: "asc" } }, user: { select: { timezone: true } } },
  });
  if (!row) return null;
  const timezone = zoneOf(row.user.timezone) ?? "UTC";
  const today = localDateIn(timezone, now);
  const { periods, done } = history(row, timezone);
  const byDate = new Map(row.checkIns.map((c) => [fromDbDate(c.localDate), c]));
  const heatmap: HeatmapDay[] = dayHistory(periods, done, today, row.schedule, HEATMAP_DAYS).map((day) => {
    const checkIn = byDate.get(day.date);
    return { ...day, checkIn: checkIn ? toCheckIn(checkIn) : null };
  });
  const goals = progressWithToday(progressBase([xpHistory(row, timezone)], today, row.goals.map(toGoal)), {
    xp: 0,
    due: 0,
    entries: row.archivedAt ? [] : row.checkIns.map(toEntry).filter((e) => e.date === today).map((e) => ({ ...e, habitId: row.id })),
  }).goals;
  return { ...summarize(row, timezone, today), heatmap, goals, today };
}

/** Only fills in a missing timezone, so travelling never shifts "today" silently. */
export async function initTimezone(userId: string, timezone: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { timezone: true } });
  if (user && (!user.timezone || !isValidTimezone(user.timezone))) {
    await prisma.user.updateMany({ where: { id: userId, timezone: user.timezone }, data: { timezone } });
  }
}

export type SaveResult =
  | { ok: true; checkIn: CheckInState }
  | { ok: false; reason: "stale" | "missing" };

/** Stores the desired state for one day. Repeating the same call changes nothing. */
export async function saveCheckIn(
  userId: string,
  input: CheckInInput & { habitId: string; date: string },
  now = new Date(),
): Promise<SaveResult> {
  const row = await prisma.habit.findFirst({
    where: { id: input.habitId, userId, archivedAt: null },
    include: { user: { select: { timezone: true } }, periods: { orderBy: { startDate: "asc" } } },
  });
  if (!row) return { ok: false, reason: "missing" };

  const timezone = zoneOf(row.user.timezone);
  if (!timezone || localDateIn(timezone, now) !== input.date) {
    return { ok: false, reason: "stale" };
  }

  const habit = toHabit(row);
  const localDate = toDbDate(input.date);
  const key = { habitId: habit.id, localDate };

  const earlier =
    habit.schedule === "WEEKLY_COUNT"
      ? await prisma.checkIn.count({
          where: {
            habitId: habit.id,
            completed: true,
            localDate: { gte: toDbDate(weekCountStart(toPeriods(row, timezone), input.date)), lt: localDate },
          },
        })
      : 0;
  if (!isDueOn(habit, input.date, earlier)) {
    const existing = await prisma.checkIn.findUnique({ where: { habitId_localDate: key } });
    if (!existing) return { ok: false, reason: "stale" };
  }

  const checkIn = deriveCheckIn(habit, input);
  if (isEmptyCheckIn(checkIn)) {
    await prisma.checkIn.deleteMany({ where: key });
  } else {
    const data = { value: checkIn.value, completed: checkIn.completed, usedTinyVersion: checkIn.tiny, xp: xpFor(habit, checkIn) };
    await prisma.checkIn.upsert({
      where: { habitId_localDate: key },
      create: { ...key, ...data },
      update: data,
    });
  }
  return { ok: true, checkIn };
}

/** Serializes habit changes per user so the limit and history stay consistent. */
function withUserLock<T>(userId: string, fn: (tx: Prisma.TransactionClient, timezone: string) => Promise<T>) {
  return prisma.$transaction(
    async (tx) => {
      const [user] = await tx.$queryRaw<{ timezone: string | null }[]>`
        SELECT timezone FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      return fn(tx, zoneOf(user?.timezone) ?? "UTC");
    },
    { maxWait: 10_000, timeout: 15_000 },
  );
}

/** Returns false when the user is already at the habit limit. */
export async function insertHabit(userId: string, { tone, ...habit }: NewHabit) {
  return withUserLock(userId, async (tx, timezone) => {
    const active = await tx.habit.count({ where: { userId, archivedAt: null } });
    if (active >= MAX_ACTIVE_HABITS) return false;
    await tx.habit.create({
      data: {
        ...habit,
        color: tone,
        userId,
        periods: {
          create: {
            startDate: toDbDate(localDateIn(timezone, new Date())),
            schedule: habit.schedule,
            weeklyTarget: habit.weeklyTarget,
          },
        },
      },
    });
    return true;
  });
}

async function changePeriod(
  tx: Prisma.TransactionClient,
  row: HabitRow & { periods: HabitPeriod[] },
  timezone: string,
  today: string,
  next: Pick<Period, "schedule" | "weeklyTarget">,
) {
  let periods = toPeriods(row, timezone);
  if (row.periods.length === 0) {
    const first = await tx.checkIn.findFirst({ where: { habitId: row.id }, orderBy: { localDate: "asc" } });
    periods = toPeriods(row, timezone, first ? fromDbDate(first.localDate) : undefined);
    await tx.habitPeriod.create({
      data: { habitId: row.id, startDate: toDbDate(periods[0].start), schedule: periods[0].schedule, weeklyTarget: periods[0].weeklyTarget },
    });
  }

  const last = periods[periods.length - 1];
  if (last.schedule === next.schedule && last.weeklyTarget === next.weeklyTarget) return;

  // A new weekly target applies to the whole current week, which is still open.
  let from = today;
  if (last.schedule === "WEEKLY_COUNT" && next.schedule === "WEEKLY_COUNT") {
    const week = weekStartOf(today);
    from = last.start > week ? last.start : week;
  }
  if (from < periods[0].start) from = periods[0].start;

  await tx.habitPeriod.deleteMany({ where: { habitId: row.id, startDate: { gte: toDbDate(from) } } });
  const previous = periods.filter((p) => p.start < from).at(-1);
  if (previous && previous.schedule === next.schedule && previous.weeklyTarget === next.weeklyTarget) return;
  await tx.habitPeriod.create({ data: { habitId: row.id, startDate: toDbDate(from), ...next } });
}

export type ChangeResult = "ok" | "missing" | "limit";

export async function editHabit(userId: string, habitId: string, { tone, ...input }: NewHabit): Promise<ChangeResult> {
  return withUserLock(userId, async (tx, timezone) => {
    const row = await tx.habit.findFirst({
      where: { id: habitId, userId, archivedAt: null },
      include: { periods: { orderBy: { startDate: "asc" } } },
    });
    if (!row) return "missing";
    // The tracking type is fixed so old check-ins keep their meaning.
    if (input.type !== row.type) return "missing";

    const today = localDateIn(timezone, new Date());
    await changePeriod(tx, row, timezone, today, { schedule: input.schedule, weeklyTarget: input.weeklyTarget });
    if (input.target !== row.target) {
      // Freeze XP on older check-ins before the target they were judged by changes.
      const legacy = await tx.checkIn.findMany({ where: { habitId, xp: null } });
      const byXp = new Map<number, string[]>();
      for (const c of legacy) {
        const xp = xpFor(row, toCheckIn(c));
        byXp.set(xp, [...(byXp.get(xp) ?? []), c.id]);
      }
      for (const [xp, ids] of byXp) await tx.checkIn.updateMany({ where: { id: { in: ids } }, data: { xp } });
    }
    const updated = await tx.habit.update({ where: { id: habitId }, data: { ...input, color: tone } });

    const checkIn = await tx.checkIn.findUnique({
      where: { habitId_localDate: { habitId, localDate: toDbDate(today) } },
    });
    if (checkIn && updated.target !== row.target) {
      const state = checkIn.usedTinyVersion ? toCheckIn(checkIn) : deriveCheckIn(toHabit(updated), { value: checkIn.value, tiny: false });
      await tx.checkIn.update({ where: { id: checkIn.id }, data: { completed: state.completed, xp: xpFor(updated, state) } });
    }
    return "ok";
  });
}

export async function setArchived(userId: string, habitId: string, archived: boolean): Promise<ChangeResult> {
  return withUserLock(userId, async (tx, timezone) => {
    const row = await tx.habit.findFirst({
      where: { id: habitId, userId },
      include: { periods: { orderBy: { startDate: "asc" } } },
    });
    if (!row) return "missing";
    if ((row.archivedAt !== null) === archived) return "ok";

    if (!archived && (await tx.habit.count({ where: { userId, archivedAt: null } })) >= MAX_ACTIVE_HABITS) {
      return "limit";
    }
    const now = new Date();
    const today = localDateIn(timezone, now);
    let from = today;
    if (archived) {
      // Keep a check-in already made today inside the active stretch.
      const done = await tx.checkIn.count({ where: { habitId, localDate: toDbDate(today), completed: true } });
      if (done) from = addDays(today, 1);
    }
    await changePeriod(
      tx,
      row,
      timezone,
      from,
      archived ? { schedule: null, weeklyTarget: null } : { schedule: row.schedule, weeklyTarget: row.weeklyTarget },
    );
    await tx.habit.update({ where: { id: habitId }, data: { archivedAt: archived ? now : null } });
    return "ok";
  });
}

export type GoalResult = { ok: true } | { ok: false; error: string; field?: "target" | "end" };

const withGoalHistory = { habit: { select: { archivedAt: true, checkIns: { orderBy: { localDate: "asc" } } } } } satisfies Prisma.GoalInclude;
const reached = (row: GoalRow & { habit: { checkIns: CheckIn[] } }) => measureGoal(toGoal(row), row.habit.checkIns.map(toEntry)).reachedOn !== null;

export async function insertGoal(userId: string, input: NewGoal, now = new Date()): Promise<GoalResult> {
  return withUserLock(userId, async (tx, timezone) => {
    const row = await tx.habit.findFirst({ where: { id: input.habitId, userId, archivedAt: null } });
    if (!row) return { ok: false, error: "That habit isn't available anymore." };
    const habit = toHabit(row);
    const byAmount = input.byAmount && habit.type === "COUNT";
    const today = localDateIn(timezone, now);

    const min = minGoalTarget(habit, byAmount);
    if (input.target < min) return { ok: false, field: "target", error: `Aim for at least ${min}.` };
    if (input.end) {
      const span = daysBetween(today, input.end);
      if (span < 0) return { ok: false, field: "end", error: "Pick today or a later date." };
      if (span > MAX_GOAL_DAYS) return { ok: false, field: "end", error: "Pick a date within the next year." };
      if (!byAmount && input.target > span + 1) {
        return { ok: false, field: "end", error: `That leaves ${span + 1} ${span === 0 ? "day" : "days"}. Pick a later date or a smaller target.` };
      }
    }

    const open = await tx.goal.findMany({
      where: { userId, habit: { archivedAt: null }, OR: [{ endDate: null }, { endDate: { gte: toDbDate(today) } }] },
      include: withGoalHistory,
    });
    if (open.filter((g) => !reached(g)).length >= MAX_GOALS) {
      return { ok: false, error: `You can work on ${MAX_GOALS} goals at a time. Finish or remove one first.` };
    }

    await tx.goal.create({
      data: {
        userId,
        habitId: habit.id,
        title: input.title || defaultGoalTitle(habit, input.target, byAmount),
        target: input.target,
        byAmount,
        effort: goalEffort(habit, input.target, byAmount),
        startDate: toDbDate(today),
        endDate: input.end ? toDbDate(input.end) : null,
      },
    });
    return { ok: true };
  });
}

export async function deleteGoal(userId: string, goalId: string): Promise<GoalResult> {
  return withUserLock(userId, async (tx) => {
    const row = await tx.goal.findFirst({ where: { id: goalId, userId }, include: withGoalHistory });
    if (!row) return { ok: true };
    if (reached(row)) return { ok: false, error: "You've already reached this goal, so it stays." };
    await tx.goal.delete({ where: { id: goalId } });
    return { ok: true };
  });
}

export async function storePrefs(userId: string, prefs: WorldPrefs, now = new Date()): Promise<GoalResult> {
  const user = await prisma.user.findUnique({ where: { id: userId }, include });
  if (!user) return { ok: false, error: "Couldn't find your account." };
  const timezone = zoneOf(user.timezone) ?? "UTC";
  const { unlocked } = currentProgress(user, user.habits.map((row) => xpHistory(row, timezone)), localDateIn(timezone, now));
  if (!unlocked.includes(prefs.sky) || (prefs.accessory && !unlocked.includes(prefs.accessory))) {
    return { ok: false, error: "One of those rewards isn't unlocked yet." };
  }
  await prisma.user.update({ where: { id: userId }, data: { world: prefs } });
  return { ok: true };
}