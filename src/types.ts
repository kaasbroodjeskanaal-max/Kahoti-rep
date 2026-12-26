export interface Question {
  id: string;
  questionText: string;
  imageUrl?: string;
  timeLimit: number; // in seconds, e.g., 20
  points: number;     // e.g., 1000
  options: string[];  // 2 to 6 answer choices
  correctOptionIndex: number; // 0 to 5
  correctOptionIndices?: number[]; // indices of correct answers
  questionType?: "multiple_choice" | "true_false" | "wheel_spin" | "puzzle" | "slider";
  theme?: "default" | "summer" | "winter" | "halloween" | "space" | "neon" | "christmas";
  lobbyTheme?: "default" | "summer" | "winter" | "halloween" | "space" | "neon" | "christmas";
  lobbyMusicUrl?: string;
  sliderMin?: number;
  sliderMax?: number;
  sliderStep?: number;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  creatorId: string;
  createdAt: any; // Firestore timestamp or standard Date ISO string
  questions: Question[];
  theme?: "default" | "summer" | "winter" | "halloween" | "space" | "neon" | "christmas";
  lobbyTheme?: "default" | "summer" | "winter" | "halloween" | "space" | "neon" | "christmas";
  lobbyMusicUrl?: string;
}

export interface GameSession {
  id: string;
  hostId: string;
  code: string; // 6-digit numeric code
  status: 'lobby' | 'countdown' | 'question' | 'show_answer' | 'leaderboard' | 'ended';
  quizId: string;
  quizTitle: string;
  currentQuestionIndex: number;
  questionStartTime: any; // Firestore Timestamp
  questionDuration: number;
  totalQuestions: number;
}

export interface Player {
  id: string;
  nickname: string;
  score: number;
  streak: number;
  currentAnswerIndex: number | null; // index of chosen answer, or null if not answered yet
  currentAnswerTime: number | null;  // reaction duration or timestamp of answer, null if no answer
  isHost: boolean;
  joinedAt: any; // Firestore Timestamp
}

export const checkIsCorrect = (playerAnswerIndex: number | null, question: Question): boolean => {
  if (playerAnswerIndex === null) return false;
  
  if (question.questionType === "puzzle") {
    // Puzzle checks if the sequence matched. correctOptionIndices is e.g. [0, 1, 2, 3]
    const correctSeq = question.correctOptionIndices || [0, 1, 2, 3];
    let correctVal = 0;
    for (let i = 0; i < correctSeq.length; i++) {
      correctVal = correctVal * 10 + correctSeq[i];
    }
    return playerAnswerIndex === correctVal;
  }
  
  if (question.questionType === "slider") {
    const isCustom = question.sliderMin !== undefined || question.sliderMax !== undefined;
    if (isCustom) {
      return playerAnswerIndex === question.correctOptionIndex;
    } else {
      const correctIdx = question.correctOptionIndex ?? 2;
      return playerAnswerIndex === correctIdx;
    }
  }

  const correctIndices = question.correctOptionIndices || [question.correctOptionIndex ?? 0];
  if (correctIndices.length > 1) {
    // Multi-select comparison via bitmask
    let correctBitmask = 0;
    correctIndices.forEach((idx) => {
      correctBitmask |= (1 << idx);
    });
    return playerAnswerIndex === correctBitmask;
  } else {
    // Single-select comparison
    const singleCorrect = correctIndices[0] ?? question.correctOptionIndex ?? 0;
    return playerAnswerIndex === singleCorrect;
  }
};

export const calculateWheelSpinResult = (
  optionText: string,
  currentScore: number
): { pointsEarned: number; scoreAfter: number } => {
  const safeScore = Math.max(0, Math.round(Number(currentScore) || 0));
  const rawText = (optionText || "").trim();
  const lower = rawText.toLowerCase();

  if (
    lower.includes("bankroet") ||
    lower.includes("verlies alles") ||
    lower.includes("bankrupt") ||
    lower.includes("alles kwijt")
  ) {
    return { pointsEarned: -safeScore, scoreAfter: 0 };
  }

  if (
    lower.includes("halveer") ||
    lower.includes("half") ||
    lower.includes("/2") ||
    lower.includes("÷2")
  ) {
    const scoreAfter = Math.round(safeScore / 2);
    return { pointsEarned: scoreAfter - safeScore, scoreAfter };
  }

  if (
    lower.includes("verdubbel") ||
    lower.includes("double") ||
    lower.includes("x2") ||
    lower.includes("2x") ||
    lower.includes("vermenigvuldig")
  ) {
    return { pointsEarned: safeScore, scoreAfter: safeScore * 2 };
  }

  if (
    lower.includes("gelijkspel") ||
    lower.includes("geen verandering") ||
    lower.includes("no change") ||
    lower.includes("nothing") ||
    lower.includes("gelijk") ||
    lower.includes("niks") ||
    lower.includes("niets") ||
    lower.includes("geen punten") ||
    lower.includes("0 punt")
  ) {
    return { pointsEarned: 0, scoreAfter: safeScore };
  }

  // Strip thousands separators (e.g. "1.000" or "1,000") before parsing signed integers
  const normalized = rawText.replace(/(\d)[.,](\d{3})(?!\d)/g, "$1$2");
  const numberMatches = normalized.match(/[-+]?\s*\d+/g);
  if (numberMatches && numberMatches.length > 0) {
    let parsedValue = parseInt(numberMatches[0].replace(/\s+/g, ""), 10);
    if (!Number.isNaN(parsedValue)) {
      if (
        parsedValue > 0 &&
        (lower.includes("min ") ||
          lower.includes("minus") ||
          lower.includes("verlies") ||
          lower.includes("lose"))
      ) {
        parsedValue = -Math.abs(parsedValue);
      }
      const scoreAfter = Math.max(0, Math.round(safeScore + parsedValue));
      return { pointsEarned: Math.round(parsedValue), scoreAfter };
    }
  }

  if (
    lower.includes("jammer") ||
    lower.includes("pech") ||
    lower.includes("geen") ||
    lower.includes("mis")
  ) {
    return { pointsEarned: 0, scoreAfter: safeScore };
  }

  // Legacy fallback only for unlabeled positive bonus slices
  const bonus = 300;
  return { pointsEarned: bonus, scoreAfter: safeScore + bonus };
};

export const calculateQuestionPoints = (
  question: Question | undefined | null,
  currentScore: number,
  currentStreak: number,
  playerAnswerIndex: number | null | undefined,
  playerAnswerTime: number | null | undefined
): { isCorrect: boolean; pointsEarned: number; newScore: number; newStreak: number } => {
  const safeScore = Math.max(0, Math.round(Number(currentScore) || 0));
  const safeStreak = Math.max(0, Math.round(Number(currentStreak) || 0));

  if (!question) {
    return { isCorrect: false, pointsEarned: 0, newScore: safeScore, newStreak: safeStreak };
  }

  if (question.questionType === "wheel_spin") {
    const idx = playerAnswerIndex;
    const valid =
      idx !== null &&
      idx !== undefined &&
      idx >= 0 &&
      idx < (question.options?.length ?? 0);
    if (!valid) {
      return { isCorrect: false, pointsEarned: 0, newScore: safeScore, newStreak: safeStreak };
    }
    const { pointsEarned, scoreAfter } = calculateWheelSpinResult(
      question.options[idx],
      safeScore
    );
    return {
      isCorrect: true,
      pointsEarned,
      newScore: scoreAfter,
      newStreak: safeStreak,
    };
  }

  const normalizedAnswer = playerAnswerIndex === undefined ? null : playerAnswerIndex;
  const isCorrect = checkIsCorrect(normalizedAnswer, question);
  const newStreak = isCorrect ? safeStreak + 1 : 0;

  if (!isCorrect) {
    return { isCorrect: false, pointsEarned: 0, newScore: safeScore, newStreak: 0 };
  }

  const maxPoints = Number(question.points) || 1000;
  const responseTime = Math.max(0, Number(playerAnswerTime) || 0);
  const timeLimitMs = Math.max(1000, (Number(question.timeLimit) || 20) * 1000);
  const speedRatio = Math.min(1, Math.max(0, responseTime / timeLimitMs));
  const basePoints = Math.round(maxPoints * (1 - speedRatio / 2));
  const streakBonus = newStreak > 2 ? Math.min((newStreak - 2) * 50, 250) : 0;
  const finalEarned = Math.round(basePoints + streakBonus);

  return {
    isCorrect: true,
    pointsEarned: finalEarned,
    newScore: Math.round(Math.max(0, safeScore + finalEarned)),
    newStreak,
  };
};

export interface ThemeConfig {
  bgClasses: string;
  cardBg: string;
  textColor: string;
  accentColor: string;
  emoji: string;
  name: string;
}

export const getThemeConfig = (theme?: string): ThemeConfig => {
  switch (theme) {
    case "summer":
      return {
        bgClasses: "bg-amber-100 dark:bg-amber-950 bg-gradient-to-br from-amber-200 via-orange-300 to-yellow-200 text-slate-900 transition-colors duration-300 relative overflow-hidden",
        cardBg: "bg-white/95 dark:bg-slate-900/95 border border-amber-300/50 shadow-lg",
        textColor: "text-amber-950 dark:text-amber-100",
        accentColor: "bg-orange-500 border-orange-650",
        emoji: "",
        name: "Zomer",
      };
    case "winter":
      return {
        bgClasses: "bg-sky-50 dark:bg-slate-950 bg-gradient-to-br from-sky-100 via-indigo-100 to-sky-100 text-slate-900 dark:text-slate-100 transition-colors duration-300 relative overflow-hidden",
        cardBg: "bg-white/95 dark:bg-slate-900/95 border border-sky-300/40 shadow-lg",
        textColor: "text-sky-950 dark:text-sky-100",
        accentColor: "bg-cyan-500 border-cyan-650",
        emoji: "",
        name: "Winter",
      };
    case "halloween":
      return {
        bgClasses: "bg-purple-950 bg-gradient-to-br from-purple-950 via-slate-950 to-orange-950 text-orange-200 transition-colors duration-300 relative overflow-hidden",
        cardBg: "bg-slate-900/95 border border-purple-900/50 shadow-xl",
        textColor: "text-orange-100 dark:text-orange-50",
        accentColor: "bg-orange-600 border-orange-700",
        emoji: "",
        name: "Halloween",
      };
    case "space":
      return {
        bgClasses: "bg-slate-950 bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 text-indigo-200 transition-colors duration-300 relative overflow-hidden",
        cardBg: "bg-slate-900/95 border border-indigo-900/40 shadow-xl",
        textColor: "text-indigo-50 dark:text-indigo-100",
        accentColor: "bg-indigo-600 border-indigo-800",
        emoji: "",
        name: "Kosmisch",
      };
    case "neon":
      return {
        bgClasses: "bg-slate-950 bg-radial-at-t from-fuchsia-950 via-slate-950 to-slate-950 text-fuchsia-300 transition-colors duration-300 relative overflow-hidden",
        cardBg: "bg-slate-900/95 border border-fuchsia-900/50 shadow-xl",
        textColor: "text-fuchsia-100",
        accentColor: "bg-fuchsia-600 border-fuchsia-700",
        emoji: "",
        name: "Neon Retro",
      };
    case "christmas":
    case "default":
    default:
      return {
        bgClasses: "bg-slate-950 bg-gradient-to-br from-slate-950 via-indigo-950/50 to-slate-950 text-slate-100 transition-colors duration-300 relative overflow-hidden",
        cardBg: "bg-slate-900/95 border border-slate-800/80 shadow-lg",
        textColor: "text-slate-100",
        accentColor: "bg-indigo-600 border-indigo-700",
        emoji: "",
        name: "Standaard",
      };
  }
};
