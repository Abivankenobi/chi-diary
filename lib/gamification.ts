export interface LevelInfo {
  level: number;
  levelTitle: string;
  baseXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

export const LEVEL_THRESHOLDS: [number, number, number, string][] = [
  [0, 99, 1, 'Sprout Scholar 🌱'],
  [100, 249, 2, 'Focus Explorer 🌿'],
  [250, 499, 3, 'Quest Scholar 🌟'],
  [500, 799, 4, 'Master Learner 🏆'],
  [800, 1199, 5, 'Scholar Adept ⚡'],
  [1200, 1799, 6, 'Concept Master 🎓'],
  [1800, 2499, 7, 'Grandmaster Sage 🔮'],
  [2500, 3299, 8, 'Luminary Polymath 🌌'],
];

export function calculateLevel(score: number): LevelInfo {
  const safeScore = Math.max(0, score || 0);

  for (const [low, high, lvl, title] of LEVEL_THRESHOLDS) {
    if (safeScore >= low && safeScore <= high) {
      const baseXp = low;
      const nextLevelXp = high + 1;
      const progressPercent = Math.min(
        100,
        Math.max(0, Math.floor(((safeScore - baseXp) / (nextLevelXp - baseXp)) * 100))
      );
      return { level: lvl, levelTitle: title, baseXp, nextLevelXp, progressPercent };
    }
  }

  // Open-ended scaling for Level 9+
  const extra = safeScore - 3300;
  const additional = Math.floor(extra / 1000) + 1;
  const level = 8 + additional;
  const baseXp = 3300 + (additional - 1) * 1000;
  const nextLevelXp = baseXp + 1000;
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.floor(((safeScore - baseXp) / (nextLevelXp - baseXp)) * 100))
  );

  return {
    level,
    levelTitle: `Legendary Scholar Lv.${level} ⭐`,
    baseXp,
    nextLevelXp,
    progressPercent,
  };
}
