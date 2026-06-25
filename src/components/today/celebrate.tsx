import { CompassIcon, FlagIcon, GiftIcon, MapPinIcon, SproutIcon, TrophyIcon, ZapIcon } from "lucide-react";
import { toast } from "sonner";
import type { Progress } from "@/lib/habits/progression";
import { ACCESSORIES, QUEST_REWARD, SKIES, companionName, goalReward, growthAt, plural, type Reward } from "@/lib/habits/world";

const paid = (r: Reward) => `+${r.xp} XP and +${plural(r.steps, "step")}`;

// Each reward is celebrated once, so undoing and redoing stays quiet.
const celebrated = new Set<string>();

function pop(Icon: typeof ZapIcon) {
  return (
    <Icon
      aria-hidden
      className="size-4 fill-sun/30 text-sun motion-safe:animate-in motion-safe:zoom-in-0 motion-safe:spin-in-[-30deg] motion-safe:duration-300"
    />
  );
}

export function celebrate(before: Progress, after: Progress) {
  const rewards: { id: string; title: string; description: string; icon: typeof ZapIcon }[] = [];
  for (const g of after.goals) {
    if (g.reachedOn && !before.goals.find((b) => b.id === g.id)?.reachedOn) {
      rewards.push({ id: `goal-${g.id}`, title: g.title, description: `Goal reached: ${paid(goalReward(g))}`, icon: FlagIcon });
    }
  }
  if (after.journey.index > before.journey.index) {
    rewards.push({ id: `region-${after.journey.region.id}`, title: `Welcome to ${after.journey.region.name}`, description: "A new place on your journey", icon: MapPinIcon });
  }
  for (const q of after.quests) {
    if (q.done && !before.quests.find((b) => b.kind === q.kind)?.done) {
      rewards.push({ id: `quest-${after.date}-${q.kind}`, title: q.label, description: `Quest complete: ${paid(QUEST_REWARD)}`, icon: CompassIcon });
    }
  }
  for (const m of after.milestones) {
    if (m.reachedOn && !before.milestones.find((b) => b.id === m.id)?.reachedOn) {
      rewards.push({ id: m.id, title: m.title, description: "Achievement unlocked", icon: TrophyIcon });
    }
  }
  if (after.level.level > before.level.level) {
    const grew = after.form.index > before.form.index;
    rewards.push({ id: `level-${after.level.level}`, title: `Level ${after.level.level}`, description: grew ? `${companionName(after.prefs)} grew into ${/^[AEIOU]/.test(after.form.stage.name) ? "an" : "a"} ${after.form.stage.name}` : "You leveled up", icon: ZapIcon });
  }
  for (const u of [...ACCESSORIES, ...SKIES]) {
    if (after.unlocked.includes(u.id) && !before.unlocked.includes(u.id)) {
      rewards.push({ id: `unlock-${u.id}`, title: u.name, description: "New reward in your world", icon: GiftIcon });
    }
  }
  if (after.journey.index === before.journey.index && after.journey.from > before.journey.from) {
    rewards.push({ id: `stop-${before.journey.next.at}`, title: before.journey.next.name, description: "You reached the next stop", icon: MapPinIcon });
  }
  for (const p of after.plants) {
    const was = before.plants.find((b) => b.id === p.id);
    const now = growthAt(p.count);
    if (was && now.index > growthAt(was.count).index) {
      rewards.push({ id: `plant-${p.id}-${now.index}`, title: `${p.name} grew`, description: `Garden stage: ${now.stage.name}`, icon: SproutIcon });
    }
  }
  const fresh = rewards.filter((r) => !celebrated.has(r.id));
  if (fresh.length === 0) return;
  for (const r of fresh) celebrated.add(r.id);
  const [first, ...rest] = fresh;
  toast(first.title, {
    id: "reward",
    icon: pop(first.icon),
    description: rest.length > 0 ? `${first.description}. Also unlocked: ${rest.map((r) => r.title).join(", ")}` : first.description,
  });
}
