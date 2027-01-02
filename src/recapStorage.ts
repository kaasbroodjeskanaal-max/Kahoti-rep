import {
  deleteRecapFromVault,
  isDesktop,
  loadRecapsFromVault,
  saveRecapToVault,
} from "./lib/desktopBridge";

export interface QuestionRecapEntry {
  questionIndex: number;
  questionText: string;
  questionType: string;
  answered: boolean;
  isCorrect: boolean;
  isWheel: boolean;
  pointsDelta: number;
  reactionMs: number | null;
  timeLimitSec: number;
  colorIndices: number[];
  answerValue: number | null;
  streakAfter: number;
  cheatedBlocked?: boolean;
  timestamp: number;
}

export interface QuizRecapData {
  sessionId: string;
  playerUid: string;
  quizTitle: string;
  playerName: string;
  playerAvatarUrl: string;
  isVerified: boolean;
  totalQuestions: number;
  entries: QuestionRecapEntry[];
  finalScore?: number;
  finalRank?: number | null;
  totalPlayers?: number;
  updatedAt: number;
}

export interface RecapColorStat {
  idx: number;
  nameNl: string;
  nameEn: string;
  hex: string;
  barClass: string;
  shape: string;
  count: number;
  pct: number;
}

export interface RecapAchievement {
  id: string;
  icon: "bolt" | "flame" | "crown" | "star" | "shield" | "target" | "trend" | "palette";
  titleNl: string;
  titleEn: string;
  descNl: string;
  descEn: string;
  colorClass: string;
}

export interface QuizRecapSummary {
  totalQuestions: number;
  recordedCount: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  wheelCount: number;
  accuracyPct: number;
  bestStreak: number;
  avgReactionMs: number | null;
  totalAnswerTimeMs: number;
  fastestReactionMs: number | null;
  slowestReactionMs: number | null;
  fastestQuestionNumber: number | null;
  fastestQuestionText: string | null;
  speedBadgeNl: string;
  speedBadgeEn: string;
  colorStats: RecapColorStat[];
  favoriteColor: RecapColorStat | null;
  leastColor: RecapColorStat | null;
  totalColorTaps: number;
  bestQuestion: QuestionRecapEntry | null;
  totalPointsEarned: number;
  avgPointsPerQuestion: number;
  firstHalfAccuracyPct: number;
  secondHalfAccuracyPct: number;
  momentumNl: string;
  momentumEn: string;
  achievements: RecapAchievement[];
  personalityTitleNl: string;
  personalityTitleEn: string;
  personalityDescNl: string;
  personalityDescEn: string;
  personalityAccent: string;
  timeline: QuestionRecapEntry[];
}

export const RECAP_COLOR_META: Omit<RecapColorStat, "count" | "pct">[] = [
  { idx: 0, nameNl: "Rood", nameEn: "Red", hex: "#ef4444", barClass: "bg-red-500", shape: "▲" },
  { idx: 1, nameNl: "Blauw", nameEn: "Blue", hex: "#3b82f6", barClass: "bg-blue-500", shape: "♦" },
  { idx: 2, nameNl: "Geel", nameEn: "Yellow", hex: "#eab308", barClass: "bg-yellow-400", shape: "●" },
  { idx: 3, nameNl: "Groen", nameEn: "Green", hex: "#22c55e", barClass: "bg-green-500", shape: "■" },
  { idx: 4, nameNl: "Paars", nameEn: "Purple", hex: "#a855f7", barClass: "bg-purple-500", shape: "★" },
  { idx: 5, nameNl: "Oranje", nameEn: "Orange", hex: "#f97316", barClass: "bg-orange-500", shape: "♣" },
];

const RECAP_KEY_PREFIX = "kahoti_recap_v1_";
const MAX_STORED_RECAPS = 10;

function getStorageKey(sessionId: string, playerUid: string): string {
  return `${RECAP_KEY_PREFIX}${sessionId}_${playerUid}`;
}

function pruneOldRecaps(): void {
  if (typeof window === "undefined") return;
  try {
    const keys: { key: string; updatedAt: number }[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(RECAP_KEY_PREFIX)) {
        try {
          const parsed = JSON.parse(localStorage.getItem(k) || "{}");
          keys.push({ key: k, updatedAt: Number(parsed.updatedAt) || 0 });
        } catch {
          keys.push({ key: k, updatedAt: 0 });
        }
      }
    }
    if (keys.length > MAX_STORED_RECAPS) {
      keys.sort((a, b) => a.updatedAt - b.updatedAt);
      const toRemove = keys.length - MAX_STORED_RECAPS;
      for (let i = 0; i < toRemove; i++) {
        localStorage.removeItem(keys[i].key);
      }
    }
  } catch {
    // ignore storage errors
  }
}

export function loadRecap(sessionId: string, playerUid: string): QuizRecapData | null {
  if (typeof window === "undefined" || !sessionId || !playerUid) return null;
  try {
    const raw = localStorage.getItem(getStorageKey(sessionId, playerUid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as QuizRecapData;
    if (!parsed || !Array.isArray(parsed.entries)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function listSavedRecaps(): QuizRecapData[] {
  if (typeof window === "undefined") return [];
  const items: QuizRecapData[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(RECAP_KEY_PREFIX)) continue;
      try {
        const parsed = JSON.parse(localStorage.getItem(k) || "") as QuizRecapData;
        if (parsed && Array.isArray(parsed.entries) && parsed.entries.length > 0 && parsed.sessionId) {
          items.push(parsed);
        }
      } catch {
        // skip corrupted entries
      }
    }
  } catch {
    return [];
  }
  items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return items;
}

export function deleteSavedRecap(sessionId: string, playerUid: string): void {
  if (typeof window === "undefined" || !sessionId || !playerUid) return;
  const key = getStorageKey(sessionId, playerUid);
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
  if (isDesktop()) {
    void deleteRecapFromVault(key);
  }
}

export async function hydrateRecapsFromVault(): Promise<number> {
  if (typeof window === "undefined" || !isDesktop()) return 0;
  const vaultEntries = await loadRecapsFromVault();
  if (!vaultEntries) return 0;
  let restored = 0;
  for (const [key, raw] of Object.entries(vaultEntries)) {
    if (!key.startsWith(RECAP_KEY_PREFIX) || !raw) continue;
    try {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, raw);
        restored++;
      }
    } catch {
      // ignore storage quota errors
    }
  }
  return restored;
}

export function saveRecapFinalMeta(
  sessionId: string,
  playerUid: string,
  meta: {
    quizTitle?: string;
    playerName?: string;
    playerAvatarUrl?: string;
    isVerified?: boolean;
    totalQuestions?: number;
    finalScore: number;
    finalRank: number | null;
    totalPlayers: number;
  }
): QuizRecapData | null {
  if (typeof window === "undefined" || !sessionId || !playerUid) return null;
  try {
    const existing = loadRecap(sessionId, playerUid);
    if (!existing) return null;
    const next: QuizRecapData = {
      ...existing,
      quizTitle: meta.quizTitle || existing.quizTitle,
      playerName: meta.playerName || existing.playerName,
      playerAvatarUrl: meta.playerAvatarUrl || existing.playerAvatarUrl,
      isVerified: meta.isVerified ?? existing.isVerified,
      totalQuestions: Math.max(meta.totalQuestions || 0, existing.totalQuestions || 0, existing.entries.length),
      finalScore: meta.finalScore,
      finalRank: meta.finalRank,
      totalPlayers: meta.totalPlayers,
      updatedAt: Date.now(),
    };
    const key = getStorageKey(sessionId, playerUid);
    const serialized = JSON.stringify(next);
    localStorage.setItem(key, serialized);
    if (isDesktop()) {
      void saveRecapToVault(key, serialized);
    }
    return next;
  } catch {
    return null;
  }
}

export function saveRecapQuestion(
  sessionId: string,
  playerUid: string,
  meta: {
    quizTitle: string;
    playerName: string;
    playerAvatarUrl: string;
    isVerified: boolean;
    totalQuestions: number;
  },
  entryUpdate: Partial<QuestionRecapEntry> & { questionIndex: number }
): QuizRecapData | null {
  if (typeof window === "undefined" || !sessionId || !playerUid) return null;
  try {
    const existing = loadRecap(sessionId, playerUid);
    const entries: QuestionRecapEntry[] = existing?.entries ? [...existing.entries] : [];
    const idx = entries.findIndex((e) => e.questionIndex === entryUpdate.questionIndex);

    if (idx >= 0) {
      const prev = entries[idx];
      entries[idx] = {
        ...prev,
        ...entryUpdate,
        // Preserve recorded colorIndices and reactionMs if update didn't supply newer values
        colorIndices:
          entryUpdate.colorIndices !== undefined && entryUpdate.colorIndices.length > 0
            ? entryUpdate.colorIndices
            : prev.colorIndices,
        reactionMs:
          entryUpdate.reactionMs !== undefined && entryUpdate.reactionMs !== null
            ? entryUpdate.reactionMs
            : prev.reactionMs,
        questionText: entryUpdate.questionText || prev.questionText,
        questionType: entryUpdate.questionType || prev.questionType,
      };
    } else {
      entries.push({
        questionIndex: entryUpdate.questionIndex,
        questionText: entryUpdate.questionText ?? "",
        questionType: entryUpdate.questionType ?? "multiple_choice",
        answered: entryUpdate.answered ?? false,
        isCorrect: entryUpdate.isCorrect ?? false,
        isWheel: entryUpdate.isWheel ?? false,
        pointsDelta: entryUpdate.pointsDelta ?? 0,
        reactionMs: entryUpdate.reactionMs ?? null,
        timeLimitSec: entryUpdate.timeLimitSec ?? 20,
        colorIndices: entryUpdate.colorIndices ?? [],
        answerValue: entryUpdate.answerValue ?? null,
        streakAfter: entryUpdate.streakAfter ?? 0,
        cheatedBlocked: entryUpdate.cheatedBlocked ?? false,
        timestamp: entryUpdate.timestamp ?? Date.now(),
      });
    }

    entries.sort((a, b) => a.questionIndex - b.questionIndex);

    const next: QuizRecapData = {
      sessionId,
      playerUid,
      quizTitle: meta.quizTitle || existing?.quizTitle || "Quiz",
      playerName: meta.playerName || existing?.playerName || "Speler",
      playerAvatarUrl: meta.playerAvatarUrl || existing?.playerAvatarUrl || "",
      isVerified: meta.isVerified ?? existing?.isVerified ?? false,
      totalQuestions: Math.max(meta.totalQuestions || 0, existing?.totalQuestions || 0, entries.length),
      entries,
      updatedAt: Date.now(),
    };

    const key = getStorageKey(sessionId, playerUid);
    const serialized = JSON.stringify(next);
    localStorage.setItem(key, serialized);
    if (isDesktop()) {
      void saveRecapToVault(key, serialized);
    }
    pruneOldRecaps();
    return next;
  } catch {
    return null;
  }
}

export function formatReactionSeconds(ms: number | null, lang: "nl" | "en" = "nl"): string {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return "—";
  const sec = ms / 1000;
  const formatted = sec < 10 ? sec.toFixed(2) : sec.toFixed(1);
  return lang === "nl" ? `${formatted.replace(".", ",")} s` : `${formatted} s`;
}

export function computeRecapSummary(
  recap: QuizRecapData | null,
  fallbackMeta: {
    totalQuestions: number;
    finalScore: number;
    finalRank: number | null;
    totalPlayers: number;
  }
): QuizRecapSummary {
  const entries = (recap?.entries ?? []).slice().sort((a, b) => a.questionIndex - b.questionIndex);
  const totalQuestions = Math.max(fallbackMeta.totalQuestions, recap?.totalQuestions ?? 0, entries.length);

  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;
  let wheelCount = 0;
  let bestStreak = 0;
  let runningStreak = 0;
  let totalPointsEarned = 0;

  const reactionEntries: { ms: number; qNum: number; qText: string }[] = [];
  const colorMap = new Map<number, number>();
  let totalColorTaps = 0;
  let bestQuestion: QuestionRecapEntry | null = null;

  for (const e of entries) {
    totalPointsEarned += e.pointsDelta || 0;

    if (bestQuestion === null || (e.pointsDelta || 0) > (bestQuestion.pointsDelta || 0)) {
      if ((e.pointsDelta || 0) > 0) {
        bestQuestion = e;
      }
    }

    if (e.isWheel) {
      wheelCount++;
    } else if (!e.answered) {
      unansweredCount++;
      runningStreak = 0;
    } else if (e.isCorrect) {
      correctCount++;
      runningStreak = Math.max(runningStreak + 1, e.streakAfter || 0);
      if (runningStreak > bestStreak) bestStreak = runningStreak;
    } else {
      wrongCount++;
      runningStreak = 0;
    }

    if (!e.isWheel && e.answered && e.reactionMs !== null && Number.isFinite(e.reactionMs) && e.reactionMs >= 50) {
      const cappedMs = Math.min(e.reactionMs, Math.max(e.timeLimitSec, 60) * 1000);
      reactionEntries.push({
        ms: cappedMs,
        qNum: e.questionIndex + 1,
        qText: e.questionText,
      });
    }

    if (Array.isArray(e.colorIndices)) {
      for (const cIdx of e.colorIndices) {
        if (cIdx >= 0 && cIdx < RECAP_COLOR_META.length) {
          colorMap.set(cIdx, (colorMap.get(cIdx) ?? 0) + 1);
          totalColorTaps++;
        }
      }
    }
  }

  // Account for questions that were never recorded locally at all
  const nonWheelRecorded = correctCount + wrongCount + unansweredCount;
  const nonWheelTotal = Math.max(0, totalQuestions - wheelCount);
  if (nonWheelRecorded < nonWheelTotal) {
    unansweredCount += nonWheelTotal - nonWheelRecorded;
  }

  const gradableTotal = correctCount + wrongCount + unansweredCount;
  const accuracyPct = gradableTotal > 0 ? Math.round((correctCount / gradableTotal) * 100) : 0;

  let avgReactionMs: number | null = null;
  let totalAnswerTimeMs = 0;
  let fastestReactionMs: number | null = null;
  let slowestReactionMs: number | null = null;
  let fastestQuestionNumber: number | null = null;
  let fastestQuestionText: string | null = null;

  if (reactionEntries.length > 0) {
    totalAnswerTimeMs = Math.round(reactionEntries.reduce((acc, r) => acc + r.ms, 0));
    avgReactionMs = Math.round(totalAnswerTimeMs / reactionEntries.length);

    let fastest = reactionEntries[0];
    let slowest = reactionEntries[0];
    for (const r of reactionEntries) {
      if (r.ms < fastest.ms) fastest = r;
      if (r.ms > slowest.ms) slowest = r;
    }
    fastestReactionMs = Math.round(fastest.ms);
    slowestReactionMs = Math.round(slowest.ms);
    fastestQuestionNumber = fastest.qNum;
    fastestQuestionText = fastest.qText;
  }

  let speedBadgeNl = "Geen tijden vastgelegd";
  let speedBadgeEn = "No times recorded";
  if (avgReactionMs !== null) {
    if (avgReactionMs < 2000) {
      speedBadgeNl = "Bliksemsnel!";
      speedBadgeEn = "Lightning fast!";
    } else if (avgReactionMs < 4000) {
      speedBadgeNl = "Super scherp!";
      speedBadgeEn = "Razor sharp!";
    } else if (avgReactionMs < 7000) {
      speedBadgeNl = "Vlot & zeker";
      speedBadgeEn = "Quick & steady";
    } else {
      speedBadgeNl = "Rustig & doordacht";
      speedBadgeEn = "Calm & thoughtful";
    }
  }

  const colorStats: RecapColorStat[] = RECAP_COLOR_META.map((meta) => {
    const count = colorMap.get(meta.idx) ?? 0;
    const pct = totalColorTaps > 0 ? Math.round((count / totalColorTaps) * 100) : 0;
    return { ...meta, count, pct };
  })
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count || a.idx - b.idx);

  const favoriteColor = colorStats[0] ?? null;
  const leastColor = colorStats.length > 1 ? colorStats[colorStats.length - 1] : null;

  const finalPoints = Math.max(totalPointsEarned, fallbackMeta.finalScore);
  const avgPointsPerQuestion =
    totalQuestions > 0 ? Math.round(finalPoints / totalQuestions) : 0;

  // 1st half vs 2nd half momentum
  const gradableEntries = entries.filter((e) => !e.isWheel);
  const mid = Math.ceil(gradableEntries.length / 2);
  const firstHalf = gradableEntries.slice(0, mid);
  const secondHalf = gradableEntries.slice(mid);
  const firstHalfAccuracyPct =
    firstHalf.length > 0
      ? Math.round((firstHalf.filter((e) => e.answered && e.isCorrect).length / firstHalf.length) * 100)
      : accuracyPct;
  const secondHalfAccuracyPct =
    secondHalf.length > 0
      ? Math.round((secondHalf.filter((e) => e.answered && e.isCorrect).length / secondHalf.length) * 100)
      : accuracyPct;

  let momentumNl = "Stabiele speler";
  let momentumEn = "Steady player";
  if (secondHalf.length > 0 && secondHalfAccuracyPct - firstHalfAccuracyPct >= 15) {
    momentumNl = "Sterke comeback!";
    momentumEn = "Big comeback!";
  } else if (firstHalf.length > 0 && firstHalfAccuracyPct - secondHalfAccuracyPct >= 15) {
    momentumNl = "Bliksemstart!";
    momentumEn = "Rocket start!";
  } else if (accuracyPct >= 75) {
    momentumNl = "Constante topper!";
    momentumEn = "Always on fire!";
  }

  // Unlocked 8-bit achievement badges (max 4 best badges)
  const achievements: RecapAchievement[] = [];
  if (fallbackMeta.finalRank !== null && fallbackMeta.finalRank <= 3) {
    achievements.push({
      id: "podium",
      icon: "crown",
      titleNl: fallbackMeta.finalRank === 1 ? "KONING #1" : "PODIUM HELD",
      titleEn: fallbackMeta.finalRank === 1 ? "KING #1" : "PODIUM HERO",
      descNl: `Eindplek #${fallbackMeta.finalRank}!`,
      descEn: `Finished #${fallbackMeta.finalRank}!`,
      colorClass: "border-amber-300 bg-amber-950/90 text-amber-200",
    });
  }
  if (fastestReactionMs !== null && fastestReactionMs < 2000) {
    achievements.push({
      id: "speed",
      icon: "bolt",
      titleNl: "SNELLE JELLE",
      titleEn: "FLASH FINGERS",
      descNl: `Snelste: ${formatReactionSeconds(fastestReactionMs, "nl")}`,
      descEn: `Fastest: ${formatReactionSeconds(fastestReactionMs, "en")}`,
      colorClass: "border-cyan-300 bg-cyan-950/90 text-cyan-200",
    });
  }
  if (bestStreak >= 3) {
    achievements.push({
      id: "streak",
      icon: "flame",
      titleNl: "ON FIRE",
      titleEn: "ON FIRE",
      descNl: `${bestStreak}× op rij goed!`,
      descEn: `${bestStreak}× streak!`,
      colorClass: "border-orange-300 bg-orange-950/90 text-orange-200",
    });
  }
  if (accuracyPct >= 80 && gradableTotal >= 3) {
    achievements.push({
      id: "sniper",
      icon: "target",
      titleNl: "SCHERPSCHUTTER",
      titleEn: "SHARPSHOOTER",
      descNl: `${accuracyPct}% nauwkeurig!`,
      descEn: `${accuracyPct}% accuracy!`,
      colorClass: "border-emerald-300 bg-emerald-950/90 text-emerald-200",
    });
  }
  if (secondHalf.length > 0 && secondHalfAccuracyPct > firstHalfAccuracyPct) {
    achievements.push({
      id: "comeback",
      icon: "trend",
      titleNl: "COMEBACK",
      titleEn: "COMEBACK",
      descNl: `${firstHalfAccuracyPct}% → ${secondHalfAccuracyPct}%`,
      descEn: `${firstHalfAccuracyPct}% → ${secondHalfAccuracyPct}%`,
      colorClass: "border-sky-300 bg-sky-950/90 text-sky-200",
    });
  }
  if (favoriteColor && totalColorTaps >= 3) {
    achievements.push({
      id: "color",
      icon: "palette",
      titleNl: `${favoriteColor.nameNl.toUpperCase()} FAN`,
      titleEn: `${favoriteColor.nameEn.toUpperCase()} FAN`,
      descNl: `${favoriteColor.count}× gekozen!`,
      descEn: `Picked ${favoriteColor.count}×!`,
      colorClass: "border-fuchsia-300 bg-fuchsia-950/90 text-fuchsia-200",
    });
  }
  if (wheelCount > 0) {
    achievements.push({
      id: "wheel",
      icon: "star",
      titleNl: "RAD SPELER",
      titleEn: "LUCKY SPIN",
      descNl: `${wheelCount}× gedraaid!`,
      descEn: `Spun ${wheelCount}×!`,
      colorClass: "border-violet-300 bg-violet-950/90 text-violet-200",
    });
  }
  if (achievements.length === 0) {
    achievements.push({
      id: "finisher",
      icon: "shield",
      titleNl: "QUIZ STRIJDER",
      titleEn: "QUIZ WARRIOR",
      descNl: "Tot het eind meegedaan!",
      descEn: "Played till the end!",
      colorClass: "border-indigo-300 bg-indigo-950/90 text-indigo-200",
    });
  }

  // Tailored personality badge based on player's real stats
  let personalityTitleNl = "Quizheld";
  let personalityTitleEn = "Quiz Hero";
  let personalityDescNl = "Sterk meegespeeld van begin tot eind!";
  let personalityDescEn = "Played strong from start to finish!";
  let personalityAccent = "from-indigo-500 to-violet-500";

  if (fallbackMeta.finalRank === 1) {
    personalityTitleNl = "De Kampioen";
    personalityTitleEn = "The Champion";
    personalityDescNl = "Niemand kon jou stoppen in deze quiz!";
    personalityDescEn = "Nobody could stop you in this quiz!";
    personalityAccent = "from-amber-400 to-orange-500";
  } else if (accuracyPct >= 85 && gradableTotal >= 3) {
    personalityTitleNl = "Foutloze Meester";
    personalityTitleEn = "Sharp Mastermind";
    personalityDescNl = `Maar liefst ${accuracyPct}% van alle vragen goed!`;
    personalityDescEn = `An impressive ${accuracyPct}% accuracy!`;
    personalityAccent = "from-emerald-400 to-teal-500";
  } else if (avgReactionMs !== null && avgReactionMs < 2500 && correctCount >= 2) {
    personalityTitleNl = "Snelheidsduivel";
    personalityTitleEn = "Speed Demon";
    personalityDescNl = "Jouw vingers waren sneller dan het licht!";
    personalityDescEn = "Your fingers were faster than light!";
    personalityAccent = "from-cyan-400 to-blue-500";
  } else if (bestStreak >= 3) {
    personalityTitleNl = "Streakkampioen";
    personalityTitleEn = "Streak Champion";
    personalityDescNl = `${bestStreak} vragen achter elkaar goed!`;
    personalityDescEn = `${bestStreak} correct answers in a row!`;
    personalityAccent = "from-orange-400 to-rose-500";
  } else if (favoriteColor && favoriteColor.pct >= 50 && totalColorTaps >= 3) {
    personalityTitleNl = `${favoriteColor.nameNl}-Fanaat`;
    personalityTitleEn = `${favoriteColor.nameEn} Fanatic`;
    personalityDescNl = `Je koos ${favoriteColor.pct}% van de tijd voor ${favoriteColor.nameNl.toLowerCase()}!`;
    personalityDescEn = `You picked ${favoriteColor.nameEn.toLowerCase()} ${favoriteColor.pct}% of the time!`;
    personalityAccent = "from-pink-500 to-purple-500";
  }

  return {
    totalQuestions,
    recordedCount: entries.length,
    answeredCount: correctCount + wrongCount,
    correctCount,
    wrongCount,
    unansweredCount,
    wheelCount,
    accuracyPct,
    bestStreak,
    avgReactionMs,
    totalAnswerTimeMs,
    fastestReactionMs,
    slowestReactionMs,
    fastestQuestionNumber,
    fastestQuestionText,
    speedBadgeNl,
    speedBadgeEn,
    colorStats,
    favoriteColor,
    leastColor,
    totalColorTaps,
    bestQuestion,
    totalPointsEarned: finalPoints,
    avgPointsPerQuestion,
    firstHalfAccuracyPct,
    secondHalfAccuracyPct,
    momentumNl,
    momentumEn,
    achievements: achievements.slice(0, 4),
    personalityTitleNl,
    personalityTitleEn,
    personalityDescNl,
    personalityDescEn,
    personalityAccent,
    timeline: entries,
  };
}
