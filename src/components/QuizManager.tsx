import React, { useState, useEffect, useRef } from "react";
import { supabase } from "../supabase";
import { Quiz, Question } from "../types";
import { parseQuizTitle } from "../avatarUtils";
import {
  Plus,
  Trash2,
  Play,
  Pause,
  ArrowLeft,
  ArrowRight,
  HelpCircle,
  Loader2,
  Settings,
  Copy,
  ChevronUp,
  ChevronDown,
  Image as ImageIcon,
  Sliders,
  Music,
  Clock,
  Award,
  X,
  Check,
  Search,
  Sparkles,
  LogOut,
  User,
  Gamepad2,
  Shuffle,
  CheckCircle2,
  AlertCircle,
  Film,
  Layers,
  Calendar,
  Moon,
  Sun,
  Snowflake,
  Ghost,
  Orbit,
  Zap,
  Scale,
  CircleDot,
  Puzzle,
  SlidersHorizontal,
  FileText,
  Lock,
  Trophy,
  Timer,
  ThumbsUp,
  ThumbsDown,
  Lightbulb,
  Download,
  Upload,
  FileUp,
} from "lucide-react";
import { translations } from "../translations";
import { ImageUploader } from "./ImageUploader";
import confetti from "../lib/pixelConfetti";
import { sfx } from "../soundManager";
import { toast } from "./Toast";

interface QuizManagerProps {
  lang?: "nl" | "en";
  onHostGame: (quiz: Quiz) => void;
  onBack: () => void;
}

const THEME_OPTIONS = [
  { id: "default", label: "Standaard Donker", icon: Moon, desc: "Klassiek donkerblauw" },
  { id: "summer", label: "Zomer Strand", icon: Sun, desc: "Zonnige zand & zee sfeer" },
  { id: "winter", label: "Winter Frost", icon: Snowflake, desc: "Frisse sneeuw & ijskristallen" },
  { id: "halloween", label: "Halloween", icon: Ghost, desc: "Spooky pompoenen & paars" },
  { id: "space", label: "Kosmisch Heelal", icon: Orbit, desc: "Sterrennevels & planeten" },
  { id: "neon", label: "Neon Synthwave", icon: Zap, desc: "Retro jaren 80 neon glow" },
] as const;

const MUSIC_OPTIONS = [
  {
    url: "https://www.image2url.com/r2/default/audio/1781202460294-d546fcf7-83a2-4b68-9824-82d64768dffb.mp3",
    label: "Soundtrack 1: Mellow Grooves",
    badge: "Standaard",
  },
  {
    url: "https://www.image2url.com/r2/default/audio/1781202726000-2c24a69f-3877-4838-a150-058ac0110f43.mp3",
    label: "Soundtrack 2: 8-Bit Arcade",
    badge: "Retro",
  },
  {
    url: "https://www.image2url.com/r2/default/audio/1781202806102-a59be124-834b-4f52-af69-f27e4cd90e3e.mp3",
    label: "Soundtrack 3: Upbeat Energie",
    badge: "Dynamisch",
  },
];

export const SAMPLE_QUIZ: Quiz = {
  id: "general_trivia_2026",
  title: "De Grote Algemene Kennis Quiz",
  description: "Afwisselende vragen over wetenschap, cultuur, geografie en algemene kennis voor jong en oud!",
  imageUrl: "",
  creatorId: "system",
  createdAt: "2026-01-01T00:00:00.000Z",
  theme: "default",
  lobbyTheme: "default",
  lobbyMusicUrl: "https://www.image2url.com/r2/default/audio/1781202460294-d546fcf7-83a2-4b68-9824-82d64768dffb.mp3",
  questions: [
    {
      id: "q_sample_1",
      questionText: "Welke planeet staat het dichtst bij de zon?",
      imageUrl: "",
      timeLimit: 20,
      points: 1000,
      options: ["Mercurius", "Venus", "Mars", "Aarde"],
      correctOptionIndex: 0,
      correctOptionIndices: [0],
      questionType: "multiple_choice",
      theme: "default",
    },
    {
      id: "q_sample_2",
      questionText: "Wat is het grootste zoogdier ter wereld?",
      imageUrl: "",
      timeLimit: 20,
      points: 1000,
      options: ["Blauwe vinvis", "Afrikaanse olifant", "Orka", "Giraffe"],
      correctOptionIndex: 0,
      correctOptionIndices: [0],
      questionType: "multiple_choice",
      theme: "default",
    },
    {
      id: "q_sample_3",
      questionText: "Waar of niet waar: De Eiffeltoren kan in de zomer tot wel 15 centimeter hoger zijn door warmte-uitzetting.",
      imageUrl: "",
      timeLimit: 15,
      points: 1000,
      options: ["Waar", "Niet waar"],
      correctOptionIndex: 0,
      correctOptionIndices: [0],
      questionType: "true_false",
      theme: "default",
    },
    {
      id: "q_sample_4",
      questionText: "Welk land heeft de meeste officiële tijdzones (inclusief overzeese gebieden)?",
      imageUrl: "",
      timeLimit: 20,
      points: 1000,
      options: ["Frankrijk", "Rusland", "Verenigde Staten", "Canada"],
      correctOptionIndex: 0,
      correctOptionIndices: [0],
      questionType: "multiple_choice",
      theme: "default",
    },
    {
      id: "q_sample_5",
      questionText: "Hoeveel seconden zitten er precies in één uur?",
      imageUrl: "",
      timeLimit: 20,
      points: 1000,
      options: ["3.600 seconden", "3.000 seconden", "1.800 seconden", "6.000 seconden"],
      correctOptionIndex: 0,
      correctOptionIndices: [0],
      questionType: "multiple_choice",
      theme: "default",
    },
    {
      id: "q_sample_6",
      questionText: "Welk chemisch element heeft het symbool 'Au' in het periodiek systeem?",
      imageUrl: "",
      timeLimit: 25,
      points: 1000,
      options: ["Goud", "Zilver", "Argon", "Aluminium"],
      correctOptionIndex: 0,
      correctOptionIndices: [0],
      questionType: "multiple_choice",
      theme: "default",
    },
  ],
};

const SAMPLE_QUIZ_DISMISSED_KEY = "sample_quiz_dismissed";
const isSampleQuiz = (quizId: string) => quizId === SAMPLE_QUIZ.id;

export default function QuizManager({ lang = "nl", onHostGame, onBack }: QuizManagerProps) {
  const t = translations[lang];

  // Quizzes list state
  const [quizzes, setQuizzes] = useState<Quiz[]>(() => {
    try {
      const cached = localStorage.getItem("cached_quizzes");
      const parsed = cached ? JSON.parse(cached) : [];
      if (parsed.length > 0) return parsed;
      const dismissed = localStorage.getItem(SAMPLE_QUIZ_DISMISSED_KEY) === "true";
      return dismissed ? [] : [SAMPLE_QUIZ];
    } catch {
      return [];
    }
  });

  const [isLoading, setIsLoading] = useState(() => {
    try {
      const cached = localStorage.getItem("cached_quizzes");
      return !cached || JSON.parse(cached).length === 0;
    } catch {
      return true;
    }
  });

  const [activeTab, setActiveTab] = useState<"list" | "create">("list");
  const [searchQuery, setSearchQuery] = useState("");

  // Quiz Editor State
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [theme, setTheme] = useState<"default" | "summer" | "winter" | "halloween" | "space" | "neon">("default");
  const [lobbyTheme, setLobbyTheme] = useState<"default" | "summer" | "winter" | "halloween" | "space" | "neon">("default");
  const [lobbyMusicUrl, setLobbyMusicUrl] = useState("https://www.image2url.com/r2/default/audio/1781202460294-d546fcf7-83a2-4b68-9824-82d64768dffb.mp3");
  const [isSaving, setIsSaving] = useState(false);

  // Audio Preview state
  const [playingMusicUrl, setPlayingMusicUrl] = useState<string | null>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);

  const [questions, setQuestions] = useState<Omit<Question, "id">[]>([
    {
      questionText: "",
      imageUrl: "",
      timeLimit: 20,
      points: 1000,
      options: ["", "", "", ""],
      correctOptionIndex: 0,
      correctOptionIndices: [0],
      questionType: "multiple_choice",
      theme: "default",
    },
  ]);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState<number>(-1);

  // Auth State
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authError, setAuthError] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const getQuestionTypeMeta = (type?: string) => {
    switch (type) {
      case "true_false":
        return {
          label: "Waar / Niet waar",
          color: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60",
          icon: Scale,
        };
      case "wheel_spin":
        return {
          label: "Geluksrad",
          color: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60",
          icon: CircleDot,
        };
      case "puzzle":
        return {
          label: "Puzzel",
          color: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/60",
          icon: Puzzle,
        };
      case "slider":
        return {
          label: "Schuifbalk",
          color: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/60",
          icon: SlidersHorizontal,
        };
      default:
        return {
          label: "Meerkeuze",
          color: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60",
          icon: FileText,
        };
    }
  };

  const getUserId = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user?.id) {
      return session.user.id;
    }
    let localId = localStorage.getItem("quiz_player_uuid");
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!localId || !uuidRegex.test(localId)) {
      localId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            const v = c === "x" ? r : (r & 0x3) | 0x8;
            return v.toString(16);
          });
      localStorage.setItem("quiz_player_uuid", localId);
    }
    return localId;
  };

  const fetchQuizzes = async (silent = false) => {
    if (!silent && quizzes.length === 0) {
      setIsLoading(true);
    }
    try {
      const uId = await getUserId();
      const { data, error } = await supabase
        .from("quizzes")
        .select("*")
        .eq("created_by", uId);

      if (error) throw new Error(error.message);

      const list: Quiz[] = (data || []).map((q: any) => {
        const qList = q.questions || [];
        const firstQ = qList[0];
        const quizTheme = q.theme || firstQ?.theme || "default";
        const quizLobbyTheme = q.lobby_theme || q.lobbyTheme || firstQ?.lobbyTheme || "default";
        const rawMusic = q.lobby_music_url || q.lobbyMusicUrl || firstQ?.lobbyMusicUrl || "";
        const quizLobbyMusicUrl = (!rawMusic || rawMusic.includes("Timeline")) ? "https://www.image2url.com/r2/default/audio/1781202460294-d546fcf7-83a2-4b68-9824-82d64768dffb.mp3" : rawMusic;
        return {
          id: q.id,
          title: q.title || "Naamloze Quiz",
          description: q.description || "",
          imageUrl: q.image_url || "",
          creatorId: q.created_by,
          createdAt: q.created_at,
          questions: qList,
          theme: quizTheme,
          lobbyTheme: quizLobbyTheme,
          lobbyMusicUrl: quizLobbyMusicUrl,
        };
      });

      let sorted = list.sort((a, b) => b.id.localeCompare(a.id));
      let dismissed = false;
      try {
        dismissed = localStorage.getItem(SAMPLE_QUIZ_DISMISSED_KEY) === "true";
      } catch {
        dismissed = false;
      }
      if (dismissed) {
        sorted = sorted.filter((q) => q.id !== SAMPLE_QUIZ.id);
      } else if (sorted.length === 0) {
        sorted = [SAMPLE_QUIZ];
      }
      setQuizzes(sorted);
      try {
        localStorage.setItem("cached_quizzes", JSON.stringify(sorted));
      } catch (e) {
        console.error(e);
      }
    } catch (err: any) {
      console.error("Fout bij ophalen quizzen:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setCurrentUser(session.user);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user || null);
    });

    return () => {
      subscription.unsubscribe();
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
      }
    };
  }, []);

  useEffect(() => {
    const silent = quizzes.length > 0;
    fetchQuizzes(silent);
  }, [currentUser]);

  const handleToggleMusicPreview = (url: string) => {
    if (playingMusicUrl === url) {
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
      }
      setPlayingMusicUrl(null);
    } else {
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
      }
      const audio = new Audio(url);
      audio.volume = 0.5;
      audio.play().catch((err) => console.warn("Audio afspelen mislukt:", err));
      audio.onended = () => setPlayingMusicUrl(null);
      audioPreviewRef.current = audio;
      setPlayingMusicUrl(url);
    }
  };

  const handleSignOut = async () => {
    const lastAuth = localStorage.getItem("last_auth_action_timestamp");
    const now = Date.now();
    if (lastAuth && now - Number(lastAuth) < 5000) {
      toast.warning("In- en uitloggen gebeurt te snel! Wacht even.");
      return;
    }
    localStorage.setItem("last_auth_action_timestamp", String(now));
    await supabase.auth.signOut();
    setCurrentUser(null);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    const now = Date.now();
    const lastAuth = localStorage.getItem("last_auth_action_timestamp");
    if (lastAuth && now - Number(lastAuth) < 5000) {
      setAuthError("Wacht 5 seconden voor je volgende authenticatie poging.");
      return;
    }

    if (authMode === "register") {
      const lastSignUp = localStorage.getItem("last_signup_timestamp");
      if (lastSignUp && now - Number(lastSignUp) < 30000) {
        setAuthError("Om spam te voorkomen kun je maximaal één account per 30 seconden registreren.");
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      if (authMode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: authEmail.trim(),
          password: authPassword,
        });
        if (error) throw error;
        localStorage.setItem("last_auth_action_timestamp", String(now));
        setCurrentUser(data.user);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password: authPassword,
        });
        if (error) throw error;
        localStorage.setItem("last_auth_action_timestamp", String(now));
        localStorage.setItem("last_signup_timestamp", String(now));
        setCurrentUser(data.user);
      }
    } catch (err: any) {
      setAuthError(err.message || "Er is een fout opgetreden bij authenticatie.");
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Question Management
  const handleAddQuestion = () => {
    const newIdx = questions.length;
    setQuestions([
      ...questions,
      {
        questionText: "",
        imageUrl: "",
        timeLimit: 20,
        points: 1000,
        options: ["", "", "", ""],
        correctOptionIndex: 0,
        correctOptionIndices: [0],
        questionType: "multiple_choice",
        theme: "default",
      },
    ]);
    setActiveQuestionIdx(newIdx);
  };

  const handleRemoveQuestion = (idx: number) => {
    if (questions.length === 1) return;
    const nextList = questions.filter((_, i) => i !== idx);
    setQuestions(nextList);
    setActiveQuestionIdx((prev) => {
      if (prev === idx) {
        return Math.max(0, idx - 1);
      } else if (prev > idx) {
        return prev - 1;
      }
      return prev;
    });
  };

  const handleDuplicateQuestion = (idx: number) => {
    const updated = [...questions];
    const original = updated[idx];
    const duplicated = {
      ...original,
      options: [...original.options],
      correctOptionIndices: original.correctOptionIndices ? [...original.correctOptionIndices] : [original.correctOptionIndex ?? 0],
    };
    updated.splice(idx + 1, 0, duplicated);
    setQuestions(updated);
    setActiveQuestionIdx(idx + 1);
  };

  const handleMoveQuestion = (idx: number, direction: "up" | "down") => {
    if (direction === "up" && idx === 0) return;
    if (direction === "down" && idx === questions.length - 1) return;
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    const updated = [...questions];
    const temp = updated[idx];
    updated[idx] = updated[targetIdx];
    updated[targetIdx] = temp;
    setQuestions(updated);
    setActiveQuestionIdx(targetIdx);
  };

  const handleQuestionChange = (idx: number, field: string, value: any) => {
    const updated = [...questions];
    if (field === "questionText") {
      updated[idx].questionText = value;
    } else if (field === "imageUrl") {
      updated[idx].imageUrl = value;
    } else if (field === "timeLimit") {
      updated[idx].timeLimit = Number(value);
    } else if (field === "points") {
      updated[idx].points = Number(value);
    } else if (field === "theme") {
      updated[idx].theme = value;
    } else if (field === "correctOptionIndex") {
      updated[idx].correctOptionIndex = Number(value);
      updated[idx].correctOptionIndices = [Number(value)];
    } else if (field === "correctOptionIndices") {
      updated[idx].correctOptionIndices = value;
      if (value && value.length > 0) {
        updated[idx].correctOptionIndex = value[0];
      }
    } else if (field === "questionType") {
      updated[idx].questionType = value;
      if (value === "true_false") {
        updated[idx].options = ["Waar", "Niet waar"];
        updated[idx].correctOptionIndices = [0];
        updated[idx].correctOptionIndex = 0;
      } else if (value === "wheel_spin") {
        updated[idx].options = ["Bankroet", "Min 500", "Gelijkspel", "Plus 250", "Plus 500", "Plus 1000"];
        updated[idx].correctOptionIndices = [];
        updated[idx].correctOptionIndex = -1;
      } else if (value === "puzzle") {
        updated[idx].options = ["Rood", "Blauw", "Geel", "Groen"];
        updated[idx].correctOptionIndices = [0, 1, 2, 3];
        updated[idx].correctOptionIndex = 123;
      } else if (value === "slider") {
        updated[idx].options = ["1", "2", "3", "4", "5"];
        updated[idx].correctOptionIndices = [2];
        updated[idx].correctOptionIndex = 2;
      } else {
        updated[idx].options = ["", "", "", ""];
        updated[idx].correctOptionIndices = [0];
        updated[idx].correctOptionIndex = 0;
      }
    }
    setQuestions(updated);
  };

  const handleAddOptionToQuestion = (qIdx: number) => {
    const updated = [...questions];
    if (updated[qIdx].options.length >= 6) return;
    updated[qIdx].options.push("");
    setQuestions(updated);
  };

  const handleRemoveOptionFromQuestion = (qIdx: number, oIdx: number) => {
    const updated = [...questions];
    if (updated[qIdx].options.length <= 2) return;

    updated[qIdx].options = updated[qIdx].options.filter((_, idx) => idx !== oIdx);

    const correctIndices = updated[qIdx].correctOptionIndices || [updated[qIdx].correctOptionIndex ?? 0];
    const newCorrect = correctIndices
      .filter((idx) => idx !== oIdx)
      .map((idx) => (idx > oIdx ? idx - 1 : idx));

    updated[qIdx].correctOptionIndices = newCorrect.length > 0 ? newCorrect : [0];
    updated[qIdx].correctOptionIndex = updated[qIdx].correctOptionIndices[0];
    setQuestions(updated);
  };

  const handleOptionChange = (qIdx: number, oIdx: number, value: string) => {
    const updated = [...questions];
    updated[qIdx].options[oIdx] = value;
    setQuestions(updated);
  };

  const handleEditQuiz = (quiz: Quiz) => {
    setEditingQuizId(quiz.id);
    setTitle(parseQuizTitle(quiz.title).cleanTitle);
    setDescription(quiz.description);
    setImageUrl(quiz.imageUrl || "");
    const firstQ = quiz.questions[0];
    const quizTheme = quiz.theme || firstQ?.theme || "default";
    const quizLobbyTheme = quiz.lobbyTheme || firstQ?.lobbyTheme || "default";
    const rawMusic = quiz.lobbyMusicUrl || firstQ?.lobbyMusicUrl || "";
    const quizLobbyMusicUrl = (!rawMusic || rawMusic.includes("Timeline")) ? "https://www.image2url.com/r2/default/audio/1781202460294-d546fcf7-83a2-4b68-9824-82d64768dffb.mp3" : rawMusic;
    setTheme(quizTheme);
    setLobbyTheme(quizLobbyTheme);
    setLobbyMusicUrl(quizLobbyMusicUrl);

    setQuestions(quiz.questions.map(q => ({
      questionText: q.questionText,
      imageUrl: q.imageUrl || "",
      timeLimit: q.timeLimit,
      points: q.points,
      options: [...q.options],
      correctOptionIndex: q.correctOptionIndex ?? 0,
      correctOptionIndices: q.correctOptionIndices ?? [q.correctOptionIndex ?? 0],
      questionType: q.questionType ?? "multiple_choice",
      theme: quizTheme,
      lobbyMusicUrl: quizLobbyMusicUrl,
      sliderMin: q.sliderMin,
      sliderMax: q.sliderMax,
      sliderStep: q.sliderStep,
    })));
    setActiveQuestionIdx(-1);
    setActiveTab("create");
  };

  const handleResetForm = () => {
    setEditingQuizId(null);
    setTitle("");
    setDescription("");
    setImageUrl("");
    setTheme("default");
    setLobbyTheme("default");
    setLobbyMusicUrl("https://www.image2url.com/r2/default/audio/1781202460294-d546fcf7-83a2-4b68-9824-82d64768dffb.mp3");
    setQuestions([
      {
        questionText: "",
        imageUrl: "",
        timeLimit: 20,
        points: 1000,
        options: ["", "", "", ""],
        correctOptionIndex: 0,
        correctOptionIndices: [0],
        questionType: "multiple_choice",
        theme: "default",
      },
    ]);
    setActiveQuestionIdx(-1);
  };

  const handleSaveManualQuiz = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim()) {
      toast.warning("Geef de quiz een titel.");
      setActiveQuestionIdx(-1);
      return;
    }

    if (!editingQuizId) {
      const lastCreationStr = localStorage.getItem("last_quiz_creation_time");
      if (lastCreationStr) {
        const lastCreation = new Date(lastCreationStr);
        const now = new Date();
        const diffMs = now.getTime() - lastCreation.getTime();
        const minutesLeft = 10 - diffMs / (60 * 1000);
        if (minutesLeft > 0) {
          toast.warning(`Je kunt maar 1 quiz per 10 minuten aanmaken. Wacht nog ${Math.ceil(minutesLeft)} minuten.`);
          return;
        }
      }
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.questionText.trim()) {
        toast.warning(`Vraag #${i + 1} heeft nog geen vraagtekst.`);
        setActiveQuestionIdx(i);
        return;
      }
      for (let o = 0; o < q.options.length; o++) {
        if (!q.options[o].trim()) {
          toast.warning(`Vraag #${i + 1}, optie #${o + 1} is nog leeg.`);
          setActiveQuestionIdx(i);
          return;
        }
      }
      if (q.questionType !== "wheel_spin") {
        const corIndices = q.correctOptionIndices || [q.correctOptionIndex ?? 0];
        if (corIndices.length === 0) {
          toast.warning(`Vraag #${i + 1} moet ten minste één correct antwoord hebben.`);
          setActiveQuestionIdx(i);
          return;
        }
      }
    }

    setIsSaving(true);
    try {
      const uId = await getUserId();
      const saveQuizId = editingQuizId || (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            const v = c === "x" ? r : (r & 0x3) | 0x8;
            return v.toString(16);
          }));

      const parsedQuestions = questions.map((q, idx) => ({
        ...q,
        correctOptionIndex: q.correctOptionIndices && q.correctOptionIndices.length > 0 ? q.correctOptionIndices[0] : (q.correctOptionIndex ?? 0),
        correctOptionIndices: q.correctOptionIndices || [q.correctOptionIndex ?? 0],
        questionType: q.questionType || "multiple_choice",
        theme: theme,
        lobbyTheme: lobbyTheme,
        lobbyMusicUrl: lobbyMusicUrl,
        id: `q_${idx}_${Date.now()}`,
      }));

      const userEmail = currentUser?.email?.toLowerCase() || "";
      const isMarko = userEmail === "markohoksen@gmail.com";
      const cleanTitleVal = title.trim().replace("__verified__", "");
      const finalTitleValue = isMarko ? `${cleanTitleVal}__verified__` : cleanTitleVal;

      const payload = {
        id: saveQuizId,
        title: finalTitleValue,
        description: description.trim(),
        image_url: imageUrl.trim() || null,
        created_by: uId,
        created_at: new Date().toISOString(),
        questions: parsedQuestions,
        lobby_music_url: lobbyMusicUrl,
      };

      if (editingQuizId) {
        const { data: existingQuiz } = await supabase
          .from("quizzes")
          .select("created_by")
          .eq("id", editingQuizId)
          .single();

        if (existingQuiz && existingQuiz.created_by !== uId) {
          throw new Error("Je bent niet geautoriseerd om deze quiz aan te passen.");
        }
      }

      const { error } = await supabase.from("quizzes").upsert(payload);
      if (error) throw new Error(error.message);

      if (!editingQuizId) {
        localStorage.setItem("last_quiz_creation_time", new Date().toISOString());
      }

      handleResetForm();
      setActiveTab("list");
      fetchQuizzes(true);
      toast.success(editingQuizId ? "Wijzigingen opgeslagen!" : "Nieuwe quiz succesvol aangemaakt!");
    } catch (err: any) {
      console.error(err);
      toast.error("Fout bij opslaan: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadSampleQuiz = async () => {
    try {
      sfx.playCorrect();
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 },
        colors: ["#6366f1", "#ec4899", "#fbbf24", "#10b981"],
      });

      const existing = quizzes.find((q) => q.id === SAMPLE_QUIZ.id);
      if (existing) {
        toast.info("De standaard voorbeeldquiz staat al in je lijst (deze kan niet worden gehost).");
        return;
      }

      try {
        localStorage.removeItem(SAMPLE_QUIZ_DISMISSED_KEY);
      } catch {
        // ignore storage errors
      }

      const uId = await getUserId();
      const newQuiz: Quiz = {
        ...SAMPLE_QUIZ,
        creatorId: uId,
        createdAt: new Date().toISOString(),
      };

      const updated = [newQuiz, ...quizzes];
      setQuizzes(updated);
      try {
        localStorage.setItem("cached_quizzes", JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }

      // Save to Supabase in background
      supabase.from("quizzes").upsert({
        id: newQuiz.id,
        title: newQuiz.title,
        description: newQuiz.description,
        image_url: newQuiz.imageUrl || null,
        created_by: uId,
        created_at: newQuiz.createdAt,
        questions: newQuiz.questions,
        lobby_music_url: newQuiz.lobbyMusicUrl,
      }).then(({ error }) => {
        if (error) console.warn("Supabase upsert warning:", error);
      });
      toast.success("Standaard voorbeeldquiz toegevoegd! Deze kun je niet hosten, wel bekijken of verwijderen.");
    } catch (e) {
      console.error("Fout bij inladen voorbeeldquiz:", e);
    }
  };

  const handleDeleteQuiz = (quizId: string) => {
    const standardQuiz = isSampleQuiz(quizId);
    toast.confirm({
      title: standardQuiz ? "Standaardquiz verwijderen?" : "Quiz verwijderen?",
      message: standardQuiz
        ? "Weet je zeker dat je de standaard voorbeeldquiz wilt verwijderen? Je kunt hem later altijd weer toevoegen."
        : "Weet je zeker dat je deze quiz wilt verwijderen? Dit kan niet ongedaan worden gemaakt.",
      confirmText: "Verwijderen",
      cancelText: "Annuleren",
      isDestructive: true,
      onConfirm: async () => {
        try {
          if (standardQuiz) {
            try {
              localStorage.setItem(SAMPLE_QUIZ_DISMISSED_KEY, "true");
            } catch {
              // ignore storage errors
            }
            const remaining = quizzes.filter((q) => q.id !== quizId);
            setQuizzes(remaining);
            try {
              localStorage.setItem("cached_quizzes", JSON.stringify(remaining));
            } catch (e) {
              console.error(e);
            }
            // Best-effort cleanup in Supabase if it was persisted for this user
            try {
              const uId = await getUserId();
              await supabase
                .from("quizzes")
                .delete()
                .eq("id", quizId)
                .eq("created_by", uId);
            } catch (e) {
              console.warn("Supabase delete warning for sample quiz:", e);
            }
            toast.success("Standaard voorbeeldquiz verwijderd.");
            return;
          }

          const uId = await getUserId();
          const { error } = await supabase
            .from("quizzes")
            .delete()
            .eq("id", quizId)
            .eq("created_by", uId);

          if (error) throw new Error(error.message);
          fetchQuizzes(true);
          toast.success("Quiz succesvol verwijderd.");
        } catch (error: any) {
          console.error(error);
          toast.error("Fout bij verwijderen quiz: " + error.message);
        }
      }
    });
  };

  // Export Quiz to JSON
  const handleExportQuiz = (quiz: Quiz) => {
    try {
      const exportData = {
        ...quiz,
        exportedAt: new Date().toISOString(),
        format: "kahoti-quiz-v1",
      };
      const jsonStr = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(exportData, null, 2))}`;
      const downloadAnchor = document.createElement("a");
      const cleanName = (parseQuizTitle(quiz.title || "").cleanTitle || "quiz").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 30);
      downloadAnchor.setAttribute("href", jsonStr);
      downloadAnchor.setAttribute("download", `quiz_${cleanName}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      toast.success(`Quiz "${parseQuizTitle(quiz.title).cleanTitle}" geëxporteerd als JSON!`);
    } catch (e: any) {
      toast.error("Exporteren mislukt: " + e.message);
    }
  };

  // File input ref for import
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Import Quiz from JSON
  const handleImportQuiz = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed.title || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
        toast.error("Ongeldig JSON-bestand: titel en minstens één vraag zijn verplicht.");
        return;
      }
      const uId = await getUserId();
      const newId = `quiz_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const cleanTitle = parseQuizTitle(parsed.title).cleanTitle;
      const newQuiz: Quiz = {
        id: newId,
        title: `${cleanTitle} (Geïmporteerd)`,
        description: parsed.description || "",
        imageUrl: parsed.imageUrl || "",
        creatorId: uId,
        createdAt: new Date().toISOString(),
        theme: parsed.theme === "christmas" ? "default" : (parsed.theme || "default"),
        lobbyTheme: parsed.lobbyTheme === "christmas" ? "default" : (parsed.lobbyTheme || "default"),
        lobbyMusicUrl: parsed.lobbyMusicUrl || "",
        questions: parsed.questions.map((q: any, i: number) => ({
          id: `q_${Date.now()}_${i}`,
          questionText: q.questionText || `Vraag ${i + 1}`,
          imageUrl: q.imageUrl || "",
          timeLimit: Number(q.timeLimit) || 20,
          points: Number(q.points) || 1000,
          options: Array.isArray(q.options) && q.options.length >= 2 ? q.options : ["Optie 1", "Optie 2"],
          correctOptionIndex: typeof q.correctOptionIndex === "number" ? q.correctOptionIndex : 0,
          correctOptionIndices: Array.isArray(q.correctOptionIndices) ? q.correctOptionIndices : [typeof q.correctOptionIndex === "number" ? q.correctOptionIndex : 0],
          questionType: q.questionType || "multiple_choice",
        })),
      };

      await supabase.from("quizzes").upsert({
        id: newQuiz.id,
        title: newQuiz.title,
        description: newQuiz.description,
        image_url: newQuiz.imageUrl || null,
        created_by: uId,
        created_at: newQuiz.createdAt,
        questions: newQuiz.questions,
        lobby_music_url: newQuiz.lobbyMusicUrl,
      });

      const updated = [newQuiz, ...quizzes];
      setQuizzes(updated);
      try {
        localStorage.setItem("cached_quizzes", JSON.stringify(updated));
      } catch (err) {}

      toast.success(`Quiz "${newQuiz.title}" succesvol geïmporteerd!`);
    } catch (err: any) {
      toast.error("Importeren mislukt: " + err.message);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // Duplicate Quiz
  const handleDuplicateQuiz = async (quiz: Quiz) => {
    try {
      const uId = await getUserId();
      const newId = `quiz_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const cleanName = parseQuizTitle(quiz.title || "").cleanTitle;
      const copy: Quiz = {
        ...quiz,
        id: newId,
        title: `${cleanName} (Kopie)`,
        creatorId: uId,
        createdAt: new Date().toISOString(),
      };
      await supabase.from("quizzes").upsert({
        id: copy.id,
        title: copy.title,
        description: copy.description,
        image_url: copy.imageUrl || null,
        created_by: uId,
        created_at: copy.createdAt,
        questions: copy.questions,
        lobby_music_url: copy.lobbyMusicUrl,
      });
      const updated = [copy, ...quizzes];
      setQuizzes(updated);
      try {
        localStorage.setItem("cached_quizzes", JSON.stringify(updated));
      } catch (err) {}
      toast.success(`Kopie van "${cleanName}" aangemaakt!`);
    } catch (e: any) {
      toast.error("Dupliceren mislukt: " + e.message);
    }
  };

  const filteredQuizzes = quizzes.filter((q) => {
    const clean = parseQuizTitle(q.title || "").cleanTitle.toLowerCase();
    const desc = (q.description || "").toLowerCase();
    const query = searchQuery.toLowerCase().trim();
    return clean.includes(query) || desc.includes(query);
  });

  const currentQuestion = activeQuestionIdx >= 0 ? questions[activeQuestionIdx] : null;

  return (
    <div id="quiz-manager-root" className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 text-slate-900 dark:text-slate-100 relative">
      {/* Hidden JSON Import Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportQuiz}
        className="hidden"
      />

      {/* Top Application Bar */}
      <header id="quiz-manager-header" className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-white/10 shadow-xs">
        <div className="h-0.5 w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              id="btn-nav-back"
              onClick={onBack}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer min-h-[42px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{lang === "nl" ? "Startscherm" : "Home"}</span>
            </button>
            <div className="h-5 w-px bg-slate-200 dark:bg-white/10 shrink-0" />
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm shadow-indigo-600/25 shrink-0">
                <Zap className="w-4 h-4 fill-current" />
              </span>
              <div className="min-w-0">
                <h1 className="text-base font-display font-extrabold text-slate-900 dark:text-white leading-tight tracking-tight truncate">
                  Kahoti Studio
                </h1>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block truncate">
                  {activeTab === "create"
                    ? editingQuizId
                      ? "Quiz bewerken"
                      : "Nieuwe quiz maken"
                    : "Mijn quiz bibliotheek"}
                </span>
              </div>
            </div>
          </div>

          {/* Right Status / Auth Chip */}
          <div className="flex items-center gap-2.5 shrink-0">
            {currentUser ? (
              <div id="user-profile-chip" className="flex items-center gap-2 pl-2.5 pr-1.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-white/10 text-xs">
                <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[120px] sm:max-w-[190px]">
                  {currentUser.email}
                </span>
                <button
                  id="btn-signout"
                  onClick={handleSignOut}
                  className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-full transition-colors p-1.5 cursor-pointer"
                  title="Uitloggen"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : null}

            {activeTab === "create" && (
              <button
                id="btn-top-save-quiz"
                type="button"
                onClick={() => handleSaveManualQuiz()}
                disabled={isSaving}
                className="btn-shimmer hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] text-white font-extrabold text-xs shadow-sm shadow-indigo-600/25 disabled:opacity-50 transition-transform cursor-pointer min-h-[42px]"
              >
                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                <span>{editingQuizId ? "Opslaan" : "Quiz Opslaan"}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        {!currentUser ? (
          /* Authentication Card */
          <div id="auth-panel" className="relative overflow-hidden max-w-md mx-auto my-12 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-3xl p-8 shadow-xl space-y-6">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400" />
            <div className="text-center space-y-2 pt-1">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-indigo-600/25">
                <Lock className="w-6 h-6" />
              </div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400 pt-1">
                Kahoti Studio
              </p>
              <h2 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white tracking-tight">
                {authMode === "login" ? "Inloggen bij Kahoti" : "Account Registreren"}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Log in om je quizzen op al je apparaten te bewaren en live te hosten.
              </p>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-[0.16em] mb-1.5">
                  E-mailadres
                </label>
                <input
                  id="auth-input-email"
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="jouw-email@voorbeeld.nl"
                  className="w-full px-4 py-3 text-sm border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-[0.16em] mb-1.5">
                  Wachtwoord
                </label>
                <input
                  id="auth-input-password"
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder={authMode === "login" ? "Wachtwoord" : "Minimaal 6 karakters"}
                  className="w-full px-4 py-3 text-sm border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-colors"
                />
              </div>

              {authError && (
                <div className="flex items-center gap-2 p-3 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 rounded-xl">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                id="btn-auth-submit"
                type="submit"
                disabled={authSubmitting}
                className="btn-shimmer w-full min-h-[48px] bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] disabled:opacity-50 text-white font-extrabold py-3 px-6 rounded-xl transition-transform cursor-pointer shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 text-sm"
              >
                {authSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Laden...</span>
                  </>
                ) : (
                  <span>{authMode === "login" ? "Inloggen" : "Account Aanmaken"}</span>
                )}
              </button>

              <div className="text-center pt-1">
                <button
                  id="btn-toggle-auth-mode"
                  type="button"
                  onClick={() => {
                    setAuthMode(authMode === "login" ? "register" : "login");
                    setAuthError("");
                  }}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  {authMode === "login"
                    ? "Nog geen account? Registreer gratis"
                    : "Heb je al een account? Log in"}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <>
            {/* View Mode Segmented Controls */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex p-1 bg-slate-200/70 dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-white/10 gap-1">
                  <button
                    id="tab-quiz-list"
                    type="button"
                    onClick={() => setActiveTab("list")}
                    className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl font-extrabold text-xs transition-colors cursor-pointer min-h-[42px] ${
                      activeTab === "list"
                        ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 shadow-sm border border-slate-200/60 dark:border-white/10"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <Layers className="w-4 h-4" />
                    <span>Mijn Quizzen</span>
                    <span className="ml-0.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 tabular-nums">
                      {quizzes.length}
                    </span>
                  </button>

                  <button
                    id="tab-quiz-create"
                    type="button"
                    onClick={() => {
                      handleResetForm();
                      setActiveTab("create");
                    }}
                    className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl font-extrabold text-xs transition-colors cursor-pointer min-h-[42px] ${
                      activeTab === "create"
                        ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 shadow-sm border border-slate-200/60 dark:border-white/10"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>{editingQuizId ? "Quiz Bewerken" : "Nieuwe Quiz"}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleLoadSampleQuiz}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-xs transition-colors cursor-pointer min-h-[42px] bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 border border-indigo-200/80 dark:border-indigo-700/50 text-indigo-700 dark:text-indigo-300"
                  title="Laad een voorbeeldquiz met 6 algemene kennisvragen"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Voorbeeldquiz</span>
                </button>

                {activeTab === "list" && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-xs transition-colors cursor-pointer min-h-[42px] bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200"
                    title="Importeer een quiz vanuit JSON"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Importeer JSON</span>
                  </button>
                )}
              </div>

              {activeTab === "list" && quizzes.length > 0 && (
                <div className="relative w-full lg:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="search-quiz-input"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Zoek een quiz..."
                    className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-xl text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* TAB: LIST */}
            {activeTab === "list" && (
              <div id="quiz-list-view" className="space-y-5">
                {/* Compact Library Stats Strip */}
                {!isLoading && quizzes.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-2xl px-4 py-3 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Quizzen</p>
                        <p className="text-lg font-display font-extrabold text-slate-900 dark:text-white tabular-nums leading-tight">{quizzes.length}</p>
                      </div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-2xl px-4 py-3 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                        <HelpCircle className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Totaal Vragen</p>
                        <p className="text-lg font-display font-extrabold text-slate-900 dark:text-white tabular-nums leading-tight">
                          {quizzes.reduce((sum, q) => sum + (q.questions?.length || 0), 0)}
                        </p>
                      </div>
                    </div>
                    <div className="hidden sm:flex bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 rounded-2xl px-4 py-3 items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Speeltijd Totaal</p>
                        <p className="text-lg font-display font-extrabold text-slate-900 dark:text-white tabular-nums leading-tight">
                          ~{Math.max(1, Math.round(quizzes.reduce((sum, q) => sum + (q.questions?.reduce((qs, item) => qs + (Number(item.timeLimit) || 20), 0) || 0), 0) / 60))} min
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-24">
                    <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-3" />
                    <p className="text-sm text-slate-500 font-medium">Jouw quizzen ophalen...</p>
                  </div>
                ) : filteredQuizzes.length === 0 ? (
                  <div
                    id="empty-quizzes-card"
                    className="relative overflow-hidden text-center py-16 px-6 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 max-w-lg mx-auto my-8 shadow-sm"
                  >
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-500/15 to-violet-500/15 border border-indigo-200/70 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-4">
                      <Layers className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-display font-extrabold text-slate-900 dark:text-white mb-2">
                      {searchQuery ? "Geen quizzen gevonden" : "Nog geen quizzen aangemaakt"}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                      {searchQuery
                        ? "Probeer een andere zoekterm om jouw quiz te vinden."
                        : "Start direct met onze voorbeeldquiz of bouw je eigen quiz!"}
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={handleLoadSampleQuiz}
                        className="btn-shimmer inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-extrabold text-xs uppercase tracking-wider shadow-md transition-transform active:scale-[0.98] cursor-pointer min-h-[44px]"
                      >
                        <Sparkles className="w-4 h-4 text-white" />
                        <span>Voorbeeldquiz Laden</span>
                      </button>
                      <button
                        id="btn-create-first-quiz"
                        type="button"
                        onClick={() => {
                          handleResetForm();
                          setActiveTab("create");
                        }}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition-colors cursor-pointer min-h-[44px]"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{searchQuery ? "Nieuwe Quiz Maken" : "Zelf Maken"}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredQuizzes.map((quiz) => {
                      const { cleanTitle, isVerified } = parseQuizTitle(quiz.title || "");
                      const quizThemeMeta = THEME_OPTIONS.find((t) => t.id === quiz.theme) || THEME_OPTIONS[0];
                      const themeBannerGradient =
                        quiz.theme === "summer"
                          ? "from-amber-400 via-orange-400 to-sky-400"
                          : quiz.theme === "winter"
                          ? "from-sky-400 via-cyan-400 to-indigo-400"
                          : quiz.theme === "halloween"
                          ? "from-purple-700 via-violet-800 to-orange-600"
                          : quiz.theme === "space"
                          ? "from-slate-900 via-indigo-900 to-violet-900"
                          : quiz.theme === "neon"
                          ? "from-fuchsia-600 via-purple-600 to-cyan-500"
                          : "from-indigo-600 via-violet-600 to-sky-500";
                      const isStandard = isSampleQuiz(quiz.id);
                      const estMinutes = Math.max(
                        1,
                        Math.round((quiz.questions?.reduce((sum, q) => sum + (Number(q.timeLimit) || 20), 0) || 0) / 60)
                      );

                      return (
                        <div
                          key={quiz.id}
                          id={`quiz-card-${quiz.id}`}
                          className="group bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-sm hover:shadow-lg hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-shadow flex flex-col justify-between overflow-hidden"
                        >
                          <div>
                            {/* Card Header Media */}
                            {quiz.imageUrl ? (
                              <div className="relative h-40 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                                <img
                                  src={quiz.imageUrl}
                                  alt={cleanTitle}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                  }}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent pointer-events-none" />
                                <div className="absolute top-3 right-3">
                                  <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-slate-950/80 text-white border border-white/15 shadow-sm tabular-nums">
                                    {quiz.questions?.length || 0} vragen
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <div className={`relative h-28 w-full bg-gradient-to-br ${themeBannerGradient} p-4 flex items-start justify-between overflow-hidden`}>
                                <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/25 text-white flex items-center justify-center shadow-sm">
                                  <quizThemeMeta.icon className="w-5 h-5" />
                                </div>
                                <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-black/25 text-white border border-white/20 tabular-nums">
                                  {quiz.questions?.length || 0} vragen
                                </span>
                                <span className="absolute bottom-2.5 left-4 text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-white/85">
                                  {quizThemeMeta.label}
                                </span>
                              </div>
                            )}

                            {/* Card Content */}
                            <div className="p-5">
                              <div className="flex items-start justify-between gap-2 mb-1.5">
                                <h3 className="text-base font-display font-extrabold text-slate-900 dark:text-white leading-snug line-clamp-1 flex items-center gap-1.5 min-w-0">
                                  <span className="truncate">{cleanTitle}</span>
                                  {isVerified && (
                                    <span
                                      className="inline-flex items-center justify-center bg-blue-500 text-white rounded-full w-4 h-4 text-[9px] font-bold shrink-0"
                                      title="Geverifieerde Quiz"
                                    >
                                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                                    </span>
                                  )}
                                </h3>
                                {isStandard && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300/80 dark:border-amber-500/40 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold uppercase tracking-wide shrink-0 whitespace-nowrap">
                                    <Lock className="w-2.5 h-2.5" />
                                    Standaard
                                  </span>
                                )}
                              </div>

                              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[34px] mb-4 leading-relaxed">
                                {quiz.description || "Geen beschrijving opgegeven."}
                              </p>

                              {/* Metadata Strip */}
                              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-white/10 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                                <span className="inline-flex items-center gap-1">
                                  <quizThemeMeta.icon className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                                  <span>{quizThemeMeta.label}</span>
                                </span>
                                <span className="text-slate-300 dark:text-slate-700">·</span>
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                                  <span>~{estMinutes} min</span>
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Card Actions */}
                          <div className="px-4 py-3.5 bg-slate-50/80 dark:bg-slate-950/50 border-t border-slate-100 dark:border-white/10 flex items-center gap-2">
                            {isStandard ? (
                              <button
                                id={`btn-host-quiz-${quiz.id}`}
                                type="button"
                                disabled
                                aria-disabled="true"
                                title="De standaard voorbeeldquiz kan niet worden gehost. Dupliceer hem of maak een eigen quiz."
                                className="flex-1 min-h-[42px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-200/80 dark:bg-slate-800 border border-slate-300/80 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-extrabold text-xs cursor-not-allowed opacity-85"
                              >
                                <Lock className="w-3.5 h-3.5" />
                                <span>Niet hostbaar</span>
                              </button>
                            ) : (
                              <button
                                id={`btn-host-quiz-${quiz.id}`}
                                type="button"
                                onClick={() => onHostGame(quiz)}
                                className="btn-shimmer flex-1 min-h-[42px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] text-white font-extrabold text-xs shadow-sm shadow-indigo-600/20 transition-transform cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>Host</span>
                              </button>
                            )}

                            <button
                              id={`btn-edit-quiz-${quiz.id}`}
                              type="button"
                              onClick={() => handleEditQuiz(quiz)}
                              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-300 hover:border-indigo-300 dark:hover:border-indigo-500/50 font-bold text-xs transition-colors cursor-pointer"
                              title="Quiz Bewerken"
                            >
                              Bewerken
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDuplicateQuiz(quiz)}
                              className="min-h-[42px] w-[42px] rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-colors cursor-pointer flex items-center justify-center shrink-0"
                              title="Dupliceren"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleExportQuiz(quiz)}
                              className="min-h-[42px] w-[42px] rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 hover:border-emerald-300 dark:hover:border-emerald-500/50 transition-colors cursor-pointer flex items-center justify-center shrink-0"
                              title="Exporteer JSON"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>

                            <button
                              id={`btn-delete-quiz-${quiz.id}`}
                              type="button"
                              onClick={() => handleDeleteQuiz(quiz.id)}
                              className="min-h-[42px] w-[42px] rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 dark:hover:border-rose-500/50 transition-colors cursor-pointer flex items-center justify-center shrink-0"
                              title={isStandard ? "Standaardquiz verwijderen" : "Verwijderen"}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB: CREATE / EDIT */}
            {activeTab === "create" && (
              <div id="quiz-builder-studio" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pb-12">
                {/* LEFT SIDEBAR: Slide Navigator */}
                <div className="lg:col-span-4 xl:col-span-3 space-y-3 lg:sticky lg:top-24">
                  <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-sm space-y-3">
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-white/10">
                      <div className="flex items-center gap-2">
                        <Film className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-slate-700 dark:text-slate-200">
                          Dia Navigator
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 tabular-nums">
                        {questions.length + 1} dia's
                      </span>
                    </div>

                    {/* Master Settings Slide (-1) */}
                    <button
                      id="slide-tab-settings"
                      type="button"
                      onClick={() => setActiveQuestionIdx(-1)}
                      className={`w-full text-left p-3 rounded-2xl border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                        activeQuestionIdx === -1
                          ? "bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-400 dark:border-indigo-400/60 ring-2 ring-indigo-500/15"
                          : "bg-slate-50/70 dark:bg-slate-950/50 border-slate-200/80 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <Settings className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white block truncate">
                            {title.trim() || "Quiz Algemeen"}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                            Titel, cover & muziek
                          </span>
                        </div>
                      </div>
                      {activeQuestionIdx === -1 && (
                        <div className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0" />
                      )}
                    </button>

                    {/* Questions Slides List */}
                    <div className="space-y-2 max-h-[calc(100vh-22rem)] overflow-y-auto pr-1">
                      {questions.map((q, idx) => {
                        const isActive = activeQuestionIdx === idx;
                        const typeMeta = getQuestionTypeMeta(q.questionType);

                        return (
                          <div
                            key={idx}
                            id={`slide-item-${idx}`}
                            onClick={() => setActiveQuestionIdx(idx)}
                            className={`group relative p-3 rounded-2xl border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                              isActive
                                ? "bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-400 dark:border-indigo-400/60 ring-2 ring-indigo-500/15"
                                : "bg-white dark:bg-slate-900/80 border-slate-200/80 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-mono font-bold text-[11px] shrink-0 ${
                                isActive
                                  ? "bg-indigo-600 text-white"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                              }`}>
                                {idx + 1}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 mb-0.5">
                                  <span className={`inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${typeMeta.color}`}>
                                    <typeMeta.icon className="w-2.5 h-2.5" />
                                    <span>{typeMeta.label}</span>
                                  </span>
                                  {q.imageUrl && (
                                    <span className="text-[10px] text-slate-400" title="Bevat afbeelding">
                                      <ImageIcon className="w-3 h-3" />
                                    </span>
                                  )}
                                </div>
                                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block truncate">
                                  {q.questionText.trim() || "Lege vraag..."}
                                </span>
                              </div>
                            </div>

                            {/* Slide Action Bar */}
                            <div className="flex items-center gap-0.5 opacity-60 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveQuestion(idx, "up");
                                }}
                                disabled={idx === 0}
                                className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-white disabled:opacity-20 cursor-pointer"
                                title="Omhoog verplaatsen"
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveQuestion(idx, "down");
                                }}
                                disabled={idx === questions.length - 1}
                                className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-white disabled:opacity-20 cursor-pointer"
                                title="Omlaag verplaatsen"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDuplicateQuestion(idx);
                                }}
                                className="p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 cursor-pointer"
                                title="Dupliceren"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              {questions.length > 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveQuestion(idx);
                                  }}
                                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                  title="Verwijderen"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add Question Button */}
                    <button
                      id="btn-add-question"
                      type="button"
                      onClick={handleAddQuestion}
                      className="btn-shimmer w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] text-white font-extrabold text-xs uppercase tracking-wider shadow-sm shadow-indigo-600/20 transition-transform cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Vraag Toevoegen</span>
                    </button>
                  </div>
                </div>

                {/* RIGHT MAIN PANEL: Active Slide Editor */}
                <div className="lg:col-span-8 xl:col-span-9 space-y-6">
                  {activeQuestionIdx === -1 ? (
                    /* MASTER SETTINGS PANEL */
                    <div id="panel-quiz-settings" className="relative overflow-hidden bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-white/10 shadow-sm space-y-6">
                      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400" />
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-slate-100 dark:border-white/10">
                        <div>
                          <span className="font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.18em] block mb-1">
                            Algemene Instellingen
                          </span>
                          <h2 className="text-xl font-display font-extrabold text-slate-900 dark:text-white tracking-tight">
                            Quiz Details & Sfeer
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveQuestionIdx(0)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                        >
                          <span>Ga naar vraag #1</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="space-y-5">
                        {/* Title Input */}
                        <div>
                          <label htmlFor="quiz-title-input" className="block text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-[0.16em] mb-2">
                            Quiz Titel *
                          </label>
                          <input
                            id="quiz-title-input"
                            type="text"
                            required
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Bijv. De Grote Vrienden Quiz of Film Trivia"
                            className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-base font-bold transition-colors"
                          />
                        </div>

                        {/* Description */}
                        <div>
                          <label htmlFor="quiz-desc-input" className="block text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-[0.16em] mb-2">
                            Korte Omschrijving
                          </label>
                          <textarea
                            id="quiz-desc-input"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Waar gaat deze quiz over? Wie kan er meedoen?"
                            className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm font-medium transition-colors h-20 resize-none"
                          />
                        </div>

                        {/* Cover Image Uploader (ImgBB) */}
                        <div className="pt-2">
                          <ImageUploader
                            id="quiz-cover-uploader"
                            label="Quiz Cover Afbeelding (Optioneel)"
                            imageUrl={imageUrl}
                            onImageChange={setImageUrl}
                            placeholder="https://i.ibb.co/... of upload een coverfoto via de knop"
                          />
                        </div>

                        {/* Themes Selection */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                          <div>
                            <label className="block text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-[0.16em] mb-2">
                              Achtergrond Vragen
                            </label>
                            <select
                              id="select-quiz-theme"
                              value={theme}
                              onChange={(e) => setTheme(e.target.value as any)}
                              className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none font-bold text-sm cursor-pointer transition-colors"
                            >
                              {THEME_OPTIONS.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-[0.16em] mb-2">
                              Achtergrond Lobby
                            </label>
                            <select
                              id="select-lobby-theme"
                              value={lobbyTheme}
                              onChange={(e) => setLobbyTheme(e.target.value as any)}
                              className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none font-bold text-sm cursor-pointer transition-colors"
                            >
                              {THEME_OPTIONS.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Lobby Music Selector with Audio Preview */}
                        <div className="pt-2">
                          <label className="block text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-[0.16em] mb-2">
                            Lobby Achtergrondmuziek
                          </label>
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                            <select
                              id="select-lobby-music"
                              value={lobbyMusicUrl}
                              onChange={(e) => setLobbyMusicUrl(e.target.value)}
                              className="flex-1 px-4 py-3 border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none font-bold text-sm cursor-pointer transition-colors"
                            >
                              {MUSIC_OPTIONS.map((m, idx) => (
                                <option key={idx} value={m.url}>
                                  {m.label} ({m.badge})
                                </option>
                              ))}
                            </select>

                            <button
                              id="btn-preview-music"
                              type="button"
                              onClick={() => handleToggleMusicPreview(lobbyMusicUrl)}
                              className="min-h-[44px] flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold text-xs hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors cursor-pointer shrink-0"
                            >
                              {playingMusicUrl === lobbyMusicUrl ? (
                                <>
                                  <Pause className="w-4 h-4 fill-current" />
                                  <span>Stop Muziek</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-4 h-4 fill-current" />
                                  <span>Luister Preview</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : currentQuestion ? (
                    /* QUESTION EDITOR PANEL */
                    <div id={`panel-question-editor-${activeQuestionIdx}`} className="relative overflow-hidden bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-white/10 shadow-sm space-y-6">
                      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400" />
                      {/* Question Header & Quick Actions */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100 dark:border-white/10">
                        <div className="flex items-center gap-3">
                          <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center font-mono font-extrabold text-sm shadow-sm shadow-indigo-600/25">
                            #{activeQuestionIdx + 1}
                          </span>
                          <div>
                            <span className="font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.18em] block">
                              Vraag Editor
                            </span>
                            <h2 className="text-lg font-display font-extrabold text-slate-900 dark:text-white tracking-tight">
                              Vraag #{activeQuestionIdx + 1} Bewerken
                            </h2>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            id={`btn-duplicate-question-${activeQuestionIdx}`}
                            type="button"
                            onClick={() => handleDuplicateQuestion(activeQuestionIdx)}
                            className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Dupliceren</span>
                          </button>
                          {questions.length > 1 && (
                            <button
                              id={`btn-delete-question-${activeQuestionIdx}`}
                              type="button"
                              onClick={() => handleRemoveQuestion(activeQuestionIdx)}
                              className="min-h-[44px] px-3 py-2 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/50 dark:bg-red-950/20 text-red-600 dark:text-red-400 font-bold text-xs hover:bg-red-50 transition flex items-center gap-1.5 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Verwijderen</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Question Text Field */}
                      <div>
                        <label htmlFor={`question-text-input-${activeQuestionIdx}`} className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
                          Vraagtekst *
                        </label>
                        <input
                          id={`question-text-input-${activeQuestionIdx}`}
                          type="text"
                          required
                          value={currentQuestion.questionText}
                          onChange={(e) => handleQuestionChange(activeQuestionIdx, "questionText", e.target.value)}
                          placeholder="Bijv. Wat is de hoofdstad van Frankrijk?"
                          className="w-full px-4 py-3.5 border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-base font-bold transition-colors placeholder-slate-400"
                        />
                      </div>

                      {/* Question Image Upload (ImgBB) */}
                      <div>
                        <ImageUploader
                          id={`question-image-uploader-${activeQuestionIdx}`}
                          label="Vraag Afbeelding (Optioneel)"
                          imageUrl={currentQuestion.imageUrl || ""}
                          onImageChange={(url) => handleQuestionChange(activeQuestionIdx, "imageUrl", url)}
                          placeholder="https://i.ibb.co/... of klik op Foto Uploaden (ImgBB)"
                        />
                      </div>

                      {/* Parameters Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                        <div>
                          <label className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-[0.16em] mb-2">
                            <Timer className="w-3.5 h-3.5 text-slate-400" />
                            <span>Antwoordtijd</span>
                          </label>
                          <select
                            id={`select-timelimit-${activeQuestionIdx}`}
                            value={currentQuestion.timeLimit}
                            onChange={(e) => handleQuestionChange(activeQuestionIdx, "timeLimit", e.target.value)}
                            className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700/80 rounded-xl bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white font-bold text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 cursor-pointer transition-colors"
                          >
                            <option value={10}>10 seconden (Snel)</option>
                            <option value={20}>20 seconden (Standaard)</option>
                            <option value={30}>30 seconden (Rustig)</option>
                            <option value={60}>60 seconden (Denktijd)</option>
                          </select>
                        </div>

                        <div>
                          <label className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-[0.16em] mb-2">
                            <Trophy className="w-3.5 h-3.5 text-slate-400" />
                            <span>Puntenwaarde</span>
                          </label>
                          <select
                            id={`select-points-${activeQuestionIdx}`}
                            value={currentQuestion.points}
                            onChange={(e) => handleQuestionChange(activeQuestionIdx, "points", e.target.value)}
                            className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700/80 rounded-xl bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white font-bold text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 cursor-pointer transition-colors"
                          >
                            <option value={500}>500 pt (Basis)</option>
                            <option value={1000}>1000 pt (Standaard)</option>
                            <option value={2000}>2000 pt (Dubbele Bonus!)</option>
                          </select>
                        </div>

                        <div>
                          <label className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-[0.16em] mb-2">
                            <Gamepad2 className="w-3.5 h-3.5 text-slate-400" />
                            <span>Type Vraag</span>
                          </label>
                          <select
                            id={`select-type-${activeQuestionIdx}`}
                            value={currentQuestion.questionType || "multiple_choice"}
                            onChange={(e) => handleQuestionChange(activeQuestionIdx, "questionType", e.target.value)}
                            className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700/80 rounded-xl bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white font-bold text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 cursor-pointer transition-colors"
                          >
                            <option value="multiple_choice">Meerkeuze (2-6 opties)</option>
                            <option value="true_false">Waar of Niet Waar</option>
                            <option value="wheel_spin">Geluksrad gokronde</option>
                            <option value="puzzle">Sorteer puzzel volgorde</option>
                            <option value="slider">Schuifbalk getallenschaal</option>
                          </select>
                        </div>
                      </div>

                      {/* Answers / Options Module */}
                      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                            {currentQuestion.questionType === "wheel_spin"
                              ? "Rad Sectoren"
                              : currentQuestion.questionType === "puzzle"
                              ? "Puzzel Volgorde (Van boven naar beneden)"
                              : currentQuestion.questionType === "slider"
                              ? "Schaal & Doelwaarde"
                              : "Antwoordopties (Vink het juiste antwoord aan)"}
                          </label>

                          {currentQuestion.questionType !== "true_false" &&
                            currentQuestion.questionType !== "slider" &&
                            currentQuestion.options.length < 6 && (
                              <button
                                id={`btn-add-option-${activeQuestionIdx}`}
                                type="button"
                                onClick={() => handleAddOptionToQuestion(activeQuestionIdx)}
                                className="min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 transition-colors cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Optie toevoegen ({currentQuestion.options.length}/6)</span>
                              </button>
                            )}
                        </div>

                        {/* SLIDER MODULE */}
                        {currentQuestion.questionType === "slider" ? (
                          <div className="bg-slate-50 dark:bg-slate-950/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                  Minimale Waarde
                                </label>
                                <input
                                  id="slider-min-input"
                                  type="number"
                                  step="any"
                                  value={currentQuestion.sliderMin ?? 1}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    const updated = [...questions];
                                    updated[activeQuestionIdx].sliderMin = val;
                                    setQuestions(updated);
                                  }}
                                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                  Maximale Waarde
                                </label>
                                <input
                                  id="slider-max-input"
                                  type="number"
                                  step="any"
                                  value={currentQuestion.sliderMax ?? 10}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    const updated = [...questions];
                                    updated[activeQuestionIdx].sliderMax = val;
                                    setQuestions(updated);
                                  }}
                                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                  Stapgrootte
                                </label>
                                <input
                                  id="slider-step-input"
                                  type="number"
                                  step="any"
                                  min="0.1"
                                  value={currentQuestion.sliderStep ?? 1}
                                  onChange={(e) => {
                                    const val = Math.max(0.1, Number(e.target.value));
                                    const updated = [...questions];
                                    updated[activeQuestionIdx].sliderStep = val;
                                    setQuestions(updated);
                                  }}
                                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-bold"
                                />
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
                              <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                                <span>Correct antwoord op de schuifbalk:</span>
                                <span className="text-indigo-600 dark:text-indigo-300 font-mono font-extrabold text-sm tabular-nums">
                                  {currentQuestion.correctOptionIndex ?? 5}
                                </span>
                              </div>
                              <input
                                id="slider-range-preview"
                                type="range"
                                min={currentQuestion.sliderMin ?? 1}
                                max={currentQuestion.sliderMax ?? 10}
                                step={currentQuestion.sliderStep ?? 1}
                                value={currentQuestion.correctOptionIndex ?? 5}
                                onChange={(e) => handleQuestionChange(activeQuestionIdx, "correctOptionIndex", Number(e.target.value))}
                                className="w-full accent-indigo-600 cursor-pointer"
                              />
                            </div>
                          </div>
                        ) : currentQuestion.questionType === "true_false" ? (
                          /* TRUE / FALSE MODULE */
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {currentQuestion.options.map((opt, oIdx) => {
                              const isCorrect = (currentQuestion.correctOptionIndices || [currentQuestion.correctOptionIndex ?? 0]).includes(oIdx);
                              const isTrue = oIdx === 0;

                              return (
                                <button
                                  key={oIdx}
                                  id={`btn-tf-option-${oIdx}`}
                                  type="button"
                                  onClick={() => {
                                    handleQuestionChange(activeQuestionIdx, "correctOptionIndices", [oIdx]);
                                    handleQuestionChange(activeQuestionIdx, "correctOptionIndex", oIdx);
                                  }}
                                  className={`p-6 rounded-2xl border-2 transition-colors cursor-pointer text-left flex items-center justify-between min-h-[72px] ${
                                    isCorrect
                                      ? isTrue
                                        ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-100 shadow-sm"
                                        : "bg-red-50 dark:bg-red-950/40 border-red-500 text-red-900 dark:text-red-100 shadow-sm"
                                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                      {isTrue ? (
                                        <ThumbsUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                      ) : (
                                        <ThumbsDown className="w-4 h-4 text-red-600 dark:text-red-400" />
                                      )}
                                    </div>
                                    <div>
                                      <span className="text-base font-black block">{opt}</span>
                                      <span className="text-xs font-semibold opacity-70 flex items-center gap-1">
                                        {isCorrect ? (
                                          <>
                                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                                            <span>Correct antwoord</span>
                                          </>
                                        ) : (
                                          <span>Klik om als correct in te stellen</span>
                                        )}
                                      </span>
                                    </div>
                                  </div>
                                  {isCorrect && (
                                    <div className={`w-7 h-7 rounded-full text-white flex items-center justify-center font-bold ${isTrue ? "bg-emerald-500" : "bg-red-500"}`}>
                                      <Check className="w-4 h-4" />
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        ) : currentQuestion.questionType === "puzzle" ? (
                          /* PUZZLE MODULE */
                          <div className="space-y-2.5">
                            <p className="text-xs text-indigo-700 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-500/15 p-3.5 rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 font-semibold flex items-start gap-2">
                              <Lightbulb className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                              <span>Typ de items hieronder in de <strong>juiste volgorde</strong>. Spelers moeten ze live op hun telefoon in deze exacte volgorde slepen!</span>
                            </p>
                            <div className="space-y-2">
                              {currentQuestion.options.map((opt, oIdx) => (
                                <div key={oIdx} className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-2xl border border-slate-200/80 dark:border-white/10">
                                  <span className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-mono font-extrabold text-xs shrink-0">
                                    #{oIdx + 1}
                                  </span>
                                  <input
                                    id={`puzzle-opt-${oIdx}`}
                                    type="text"
                                    required
                                    value={opt}
                                    onChange={(e) => handleOptionChange(activeQuestionIdx, oIdx, e.target.value)}
                                    placeholder={`Stap #${oIdx + 1}`}
                                    className="flex-1 bg-white dark:bg-slate-900 px-3 py-2 border border-slate-200 dark:border-slate-700/80 rounded-xl text-sm font-semibold text-slate-900 dark:text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                                  />
                                  {currentQuestion.options.length > 2 && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveOptionFromQuestion(activeQuestionIdx, oIdx)}
                                      className="text-slate-400 hover:text-red-500 p-1.5 transition cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          /* MULTIPLE CHOICE & WHEEL MODULE */
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {currentQuestion.options.map((opt, oIdx) => {
                              const badgeLetters = ["A", "B", "C", "D", "E", "F"];
                              const colors = [
                                "border-red-200 dark:border-red-900/60 bg-red-50/20 dark:bg-red-950/20 text-red-600",
                                "border-blue-200 dark:border-blue-900/60 bg-blue-50/20 dark:bg-blue-950/20 text-blue-600",
                                "border-amber-200 dark:border-amber-900/60 bg-amber-50/20 dark:bg-amber-950/20 text-amber-600",
                                "border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/20 dark:bg-emerald-950/20 text-emerald-600",
                                "border-purple-200 dark:border-purple-900/60 bg-purple-50/20 dark:bg-purple-950/20 text-purple-600",
                                "border-orange-200 dark:border-orange-900/60 bg-orange-50/20 dark:bg-orange-950/20 text-orange-600",
                              ];
                              const colorStyle = colors[oIdx % colors.length];

                              const currentCorrects = currentQuestion.correctOptionIndices || [currentQuestion.correctOptionIndex ?? 0];
                              const isCorrect = currentCorrects.includes(oIdx);

                              const toggleOptionCorrect = () => {
                                let newCorrects = [...currentCorrects];
                                if (isCorrect) {
                                  newCorrects = newCorrects.filter((v) => v !== oIdx);
                                } else {
                                  newCorrects.push(oIdx);
                                }
                                handleQuestionChange(activeQuestionIdx, "correctOptionIndices", newCorrects);
                              };

                              return (
                                <div
                                  key={oIdx}
                                  id={`option-card-${oIdx}`}
                                  className={`flex items-center gap-2 p-2.5 rounded-2xl border transition-colors ${
                                    isCorrect
                                      ? "ring-2 ring-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/25 border-emerald-400 dark:border-emerald-500/60"
                                      : `${colorStyle} bg-white dark:bg-slate-900 border-slate-200/80 dark:border-white/10`
                                  }`}
                                >
                                  {currentQuestion.questionType !== "wheel_spin" && (
                                    <button
                                      id={`btn-correct-toggle-${oIdx}`}
                                      type="button"
                                      onClick={toggleOptionCorrect}
                                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono font-extrabold text-xs transition-colors cursor-pointer shrink-0 ${
                                        isCorrect
                                          ? "bg-emerald-500 text-white shadow-xs"
                                          : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                                      }`}
                                      title={isCorrect ? "Correct antwoord" : "Markeer als correct"}
                                    >
                                      {isCorrect ? <Check className="w-5 h-5 stroke-[2.5]" /> : badgeLetters[oIdx]}
                                    </button>
                                  )}

                                  <input
                                    id={`input-opt-${oIdx}`}
                                    type="text"
                                    required
                                    value={opt}
                                    onChange={(e) => handleOptionChange(activeQuestionIdx, oIdx, e.target.value)}
                                    placeholder={
                                      currentQuestion.questionType === "wheel_spin"
                                        ? `Sector ${oIdx + 1} tekst`
                                        : `Antwoord ${badgeLetters[oIdx]}`
                                    }
                                    className="flex-1 bg-transparent px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white outline-none placeholder-slate-400"
                                  />

                                  {currentQuestion.options.length > 2 && (
                                    <button
                                      id={`btn-remove-opt-${oIdx}`}
                                      type="button"
                                      onClick={() => handleRemoveOptionFromQuestion(activeQuestionIdx, oIdx)}
                                      className="text-slate-300 hover:text-rose-500 p-1.5 transition-colors cursor-pointer"
                                      title="Optie verwijderen"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Question Navigation Bar */}
                      <div className="pt-5 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                        <button
                          id="btn-prev-question"
                          type="button"
                          onClick={() => setActiveQuestionIdx(activeQuestionIdx - 1)}
                          className="min-h-[44px] flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200 font-bold text-xs hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>{activeQuestionIdx === 0 ? "Quiz Details" : "Vorige Vraag"}</span>
                        </button>

                        <div className="flex items-center gap-2">
                          {activeQuestionIdx < questions.length - 1 ? (
                            <button
                              id="btn-next-question"
                              type="button"
                              onClick={() => setActiveQuestionIdx(activeQuestionIdx + 1)}
                              className="min-h-[44px] flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
                            >
                              <span>Volgende Vraag</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              id="btn-add-extra-question"
                              type="button"
                              onClick={handleAddQuestion}
                              className="min-h-[44px] flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold text-xs hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Extra Vraag Toevoegen</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* Primary Save Action Button */}
                  <div className="pt-2">
                    <button
                      id="btn-save-quiz-bottom"
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSaveManualQuiz()}
                      className="btn-shimmer w-full min-h-[54px] bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] text-white font-display font-extrabold text-sm uppercase tracking-wider py-4 px-6 rounded-2xl shadow-lg shadow-indigo-600/25 disabled:opacity-50 transition-transform cursor-pointer flex items-center justify-center gap-2 border border-indigo-400/30"
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Quiz wordt opgeslagen...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{editingQuizId ? "Wijzigingen Aan Quiz Opslaan" : "Quiz Voltooien & Opslaan"}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
