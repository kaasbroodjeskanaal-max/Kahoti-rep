import React, { useState, useEffect } from "react";
import { supabase } from "../supabase";
import { GameSession, Player, Question, checkIsCorrect, calculateQuestionPoints, getThemeConfig } from "../types";
import { Check, X, Award, Loader2, Sparkles, LogOut, Clock, Trophy, ChevronUp, ChevronDown, Sliders, GripVertical, Flame, Crown, Medal, Lock, Dices, ListOrdered, Lightbulb, Snowflake, Sun, Palmtree, Ghost, Zap, Gamepad2, Ban, Search, Users, Volume2, VolumeX, BarChart3 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import SnowEffect from "./SnowEffect";
import { parseNicknameAndAvatar, ShapeIcon, parseQuizTitle } from "../avatarUtils";
import confetti from "../lib/pixelConfetti";
import { LuckyWheel } from "./LuckyWheel";
import { translations } from "../translations";
import { sfx } from "../soundManager";
import { toast } from "./Toast";
import LobbyWaitingStage from "./LobbyWaitingStage";
import ErrorScreen from "./ErrorScreen";
import JoinCinematic from "./JoinCinematic";
import LeaderboardTop3Pixel from "./LeaderboardTop3Pixel";
import TrophyAwardCinematic from "./TrophyAwardCinematic";
import QuizRecapCinematic from "./QuizRecapCinematic";
import { loadRecap, saveRecapQuestion, saveRecapFinalMeta, QuizRecapData } from "../recapStorage";

interface GamePlayerProps {
  lang?: "nl" | "en";
  sessionId: string;
  nickname: string;
  onExit: () => void;
  onJoinAnother?: () => void;
}

export default function GamePlayer({ lang = "nl", sessionId, nickname, onExit, onJoinAnother }: GamePlayerProps) {
  const t = translations[lang];

  const { displayName, avatarUrl, isVerified } = parseNicknameAndAvatar(nickname || "");
  const [session, setSession] = useState<GameSession | null>(null);
  const [self, setSelf] = useState<Player | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Maintain refs to avoid stale closure pitfalls in interval timers and realtime database subscriptions
  const questionsRef = React.useRef<Question[]>([]);
  const isLoadingRef = React.useRef<boolean>(true);
  const isFetchingQuestionsRef = React.useRef<boolean>(false);
  const isFetchingSessionRef = React.useRef<boolean>(false);
  const hasConfirmedSelfRef = React.useRef<boolean>(false);
  const missingSelfCountRef = React.useRef<number>(0);
  const missingSessionCountRef = React.useRef<number>(0);
  const lastInitializedQuestionIdxRef = React.useRef<number | null>(null);
  const localQuestionStartRef = React.useRef<number | null>(null);
  const scoreSnapshotRef = React.useRef<{ questionIdx: number; score: number; streak: number } | null>(null);

  const updateQuestions = (newQuestions: Question[]) => {
    questionsRef.current = newQuestions;
    setQuestions(newQuestions);
  };

  const updateIsLoading = (loading: boolean) => {
    isLoadingRef.current = loading;
    setIsLoading(loading);
  };

  const [playerUid, setPlayerUid] = useState<string>("");
  const [playerCountdown, setPlayerCountdown] = useState<number | string>(3);
  const [isKicked, setIsKicked] = useState(false);
  const [sessionEndedError, setSessionEndedError] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [showGameStartCinematic, setShowGameStartCinematic] = useState(false);
  const [showGameEndCinematic, setShowGameEndCinematic] = useState(false);
  const [showTrophyCeremony, setShowTrophyCeremony] = useState(false);
  const [showRecap, setShowRecap] = useState(false);
  const [recapData, setRecapData] = useState<QuizRecapData | null>(null);
  const trophyCeremonyPlayedRef = React.useRef<boolean>(false);
  const prevSessionStatusRef = React.useRef<string | null>(null);
  const [puzzleItems, setPuzzleItems] = useState<{ originalIndex: number; text: string }[]>([]);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [sliderVal, setSliderVal] = useState<number>(3);

  const [allPlayersSorted, setAllPlayersSorted] = useState<{ id: string; nickname: string; score: number }[]>([]);
  const [playerRank, setPlayerRank] = useState<number | null>(null);
  const [playerEndTab, setPlayerEndTab] = useState<"podium" | "ranking">("podium");
  const [playerRankingSearch, setPlayerRankingSearch] = useState<string>("");

  // Anti-cheat tracking states
  const [isCheatingBlocked, setIsCheatingBlocked] = useState(false);
  const [cheatStrikes, setCheatStrikes] = useState(0);

  const currentQuestionIdx = session?.currentQuestionIndex ?? 0;
  const activeQuestion = questions[currentQuestionIdx];

  // States & Ref for player lobby music
  const [selectedPlayerLobbyMusicUrl, setSelectedPlayerLobbyMusicUrl] = useState("https://www.image2url.com/r2/default/audio/1781202460294-d546fcf7-83a2-4b68-9824-82d64768dffb.mp3");
  const playerLobbyAudioRef = React.useRef<HTMLAudioElement | null>(null);

  // States & Ref for start intro video (eenmalig bij aanvang van de quiz)
  const [hasWatchedIntro, setHasWatchedIntro] = useState(false);
  const [isIntroMuted, setIsIntroMuted] = useState(false);
  const introVideoRef = React.useRef<HTMLVideoElement | null>(null);

  // States & Ref for outro video at the end of the quiz
  const [isPlayerOutroMuted, setIsPlayerOutroMuted] = useState(false);
  const playerOutroVideoRef = React.useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!sessionId || session?.status !== "lobby") return;

    const fetchLobbyMusic = async () => {
      try {
        const res = await fetch(`/api/session-music/${sessionId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.musicUrl) {
            setSelectedPlayerLobbyMusicUrl((prev) => {
              if (data.musicUrl !== prev) {
                return data.musicUrl;
              }
              return prev;
            });
          }
        }
      } catch (err) {
        console.error("Fout bij ophalen speler lobbymuziek:", err);
      }
    };

    fetchLobbyMusic();
    const intv = setInterval(fetchLobbyMusic, 4000);

    return () => clearInterval(intv);
  }, [sessionId, session?.status]);

  useEffect(() => {
    const isLobbyActive = session?.status === "lobby";

    if (isLobbyActive && selectedPlayerLobbyMusicUrl) {
      if (!playerLobbyAudioRef.current) {
        const audio = new Audio(selectedPlayerLobbyMusicUrl);
        audio.loop = true;
        playerLobbyAudioRef.current = audio;
        audio.play().catch((e) => {
          console.warn("Player lobby audio autoplay blocked:", e);
        });
      } else {
        const currentSrc = playerLobbyAudioRef.current.src;
        if (!currentSrc.includes(selectedPlayerLobbyMusicUrl) && selectedPlayerLobbyMusicUrl) {
          playerLobbyAudioRef.current.src = selectedPlayerLobbyMusicUrl;
          playerLobbyAudioRef.current.load();
        }
        if (playerLobbyAudioRef.current.paused) {
          playerLobbyAudioRef.current.play().catch((e) => {
            console.warn("Player lobby audio failed to play:", e);
          });
        }
      }
    } else {
      if (playerLobbyAudioRef.current) {
        playerLobbyAudioRef.current.pause();
        playerLobbyAudioRef.current = null;
      }
    }
  }, [session?.status, selectedPlayerLobbyMusicUrl]);

  // Trigger cinematics when host starts or ends the quiz
  useEffect(() => {
    const status = session?.status;
    if (!status) return;
    const prev = prevSessionStatusRef.current;
    if (
      prev === "lobby" &&
      (status === "countdown" || status === "question")
    ) {
      setShowGameStartCinematic(true);
    } else if (
      prev &&
      prev !== "ended" &&
      prev !== "lobby" &&
      status === "ended"
    ) {
      setShowGameEndCinematic(true);
    }
    prevSessionStatusRef.current = status;
  }, [session?.status]);

  // Clean play on unmount completely
  useEffect(() => {
    return () => {
      if (playerLobbyAudioRef.current) {
        playerLobbyAudioRef.current.pause();
        playerLobbyAudioRef.current = null;
      }
    };
  }, []);

  // Audio elements for questions playing music
  const questionAudioRef = React.useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const isQuestionActive = session?.status === "question";
    const timeLimit = activeQuestion?.timeLimit;

    if (isQuestionActive) {
      const url = timeLimit === 10
        ? "https://www.image2url.com/r2/default/audio/1781202021800-73412b16-d558-4596-828e-b1fff5e7170a.mp3"
        : "https://www.image2url.com/r2/default/audio/1781202394272-3a6b2a52-a005-4588-9d46-de96327a7bcd.mp3";

      if (questionAudioRef.current) {
        questionAudioRef.current.pause();
        questionAudioRef.current = null;
      }

      const audio = new Audio(url);
      audio.loop = true; // Loop the question track nicely so it continues through long question timers
      questionAudioRef.current = audio;

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn("Audio autoplay blocked or failed for player:", err);
        });
      }
    } else {
      if (questionAudioRef.current) {
        questionAudioRef.current.pause();
        questionAudioRef.current = null;
      }
    }

    return () => {
      if (questionAudioRef.current) {
        questionAudioRef.current.pause();
        questionAudioRef.current = null;
      }
    };
  }, [session?.status, session?.currentQuestionIndex, activeQuestion?.timeLimit]);

  useEffect(() => {
    if ((session?.status === "ended" || session?.status === "leaderboard") && sessionId && playerUid) {
      const fetchScoresAndRanking = async () => {
        try {
          const { data, error } = await supabase
            .from("players")
            .select("id, score, nickname")
            .eq("session_id", sessionId)
            .order("score", { ascending: false });

          if (!error && data) {
            setAllPlayersSorted(data.map(p => ({
              id: p.id,
              nickname: p.nickname,
              score: p.score ?? 0
            })));
            
            const index = data.findIndex(p => p.id === playerUid);
            if (index !== -1) {
              setPlayerRank(index + 1);
            }
          }
        } catch (err) {
          console.error("Error fetching end-of-game ranks:", err);
        }
      };

      fetchScoresAndRanking();
    }
  }, [session?.status, sessionId, playerUid, session?.currentQuestionIndex]);

  // Trigger the epic Trophy Award cinematic once when this player's rank is revealed
  useEffect(() => {
    if (session?.status !== "ended") {
      trophyCeremonyPlayedRef.current = false;
      setShowTrophyCeremony(false);
      return;
    }

    if (
      trophyCeremonyPlayedRef.current ||
      showGameEndCinematic ||
      !self ||
      playerRank === null
    ) {
      return;
    }

    const revealStage = session?.currentQuestionIndex ?? 0;
    const isRevealed =
      (playerRank === 5 && revealStage >= 1) ||
      (playerRank === 4 && revealStage >= 2) ||
      (playerRank === 3 && revealStage >= 3) ||
      (playerRank === 2 && revealStage >= 4) ||
      (playerRank === 1 && revealStage >= 5) ||
      (playerRank > 5 && revealStage >= 5);

    if (isRevealed) {
      trophyCeremonyPlayedRef.current = true;
      setShowTrophyCeremony(true);
    }
  }, [session?.status, session?.currentQuestionIndex, playerRank, self, showGameEndCinematic]);

  // Persist final rank, score & total players into local recap history once ended
  useEffect(() => {
    if (session?.status !== "ended" || !playerUid || !self || playerRank === null) return;
    const cleanTitle = session.quizTitle ? parseQuizTitle(session.quizTitle).cleanTitle : "Quiz";
    const parsedSelf = parseNicknameAndAvatar(self.nickname || nickname);
    const updated = saveRecapFinalMeta(sessionId, playerUid, {
      quizTitle: cleanTitle,
      playerName: parsedSelf.displayName,
      playerAvatarUrl: parsedSelf.avatarUrl,
      isVerified: parsedSelf.isVerified,
      totalQuestions: session.totalQuestions || questions.length,
      finalScore: self.score,
      finalRank: playerRank,
      totalPlayers: allPlayersSorted.length,
    });
    if (updated) {
      setRecapData(updated);
    }
  }, [session?.status, session?.quizTitle, session?.totalQuestions, sessionId, playerUid, self?.score, self?.nickname, nickname, playerRank, allPlayersSorted.length, questions.length]);

  // Get active user ID securely using Supabase auth with dynamic local storage fallback
  useEffect(() => {
    async function loadUser() {
      const { data: { session: authSession } } = await supabase.auth.getSession();
      if (authSession?.user?.id) {
        setPlayerUid(authSession.user.id);
      } else {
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
        setPlayerUid(localId);
      }
    }
    loadUser();
  }, []);

  const fetchSessionAndSelf = async () => {
    if (!sessionId || !playerUid || isFetchingSessionRef.current) return;
    try {
      isFetchingSessionRef.current = true;

      // 1. Fetch Session and Player info in parallel to avoid sequential network waterfall
      const [sessionPayload, playerPayload] = await Promise.all([
        supabase
          .from("sessions")
          .select("*")
          .eq("id", sessionId)
          .single(),
        supabase
          .from("players")
          .select("*")
          .eq("id", playerUid)
          .eq("session_id", sessionId)
          .maybeSingle()
      ]);

      const { data: sessionData, error: sErr } = sessionPayload;
      const { data: playerData, error: pErr } = playerPayload;

      if (sErr || !sessionData) {
        const errMsg = (sErr?.message || "").toLowerCase();
        const errCode = (sErr as any)?.code || "";
        const isNotFound = errCode === "PGRST116" || (!sErr && !sessionData);
        const isTransient =
          !isNotFound ||
          errMsg.includes("fetch") ||
          errMsg.includes("load failed") ||
          errMsg.includes("network") ||
          errMsg.includes("timeout") ||
          errMsg.includes("abort") ||
          errMsg.includes("anti_ddos");

        if (isTransient) {
          // Keep current session alive on transient iOS Safari / network / proxy blips
          setConnectionError(sErr?.message || "Verbinding tijdelijk onderbroken");
          updateIsLoading(false);
          return;
        }

        missingSessionCountRef.current += 1;
        if (missingSessionCountRef.current >= 3) {
          setSessionEndedError(true);
        }
        updateIsLoading(false);
        return;
      }

      missingSessionCountRef.current = 0;
      if (connectionError) {
        setConnectionError(null);
      }

      setSession((prev) => {
        if (prev) {
          if (sessionData.status !== "lobby" && sessionData.current_question_index < prev.currentQuestionIndex) {
            return prev;
          }
          if (
            prev.status === sessionData.status &&
            prev.currentQuestionIndex === sessionData.current_question_index &&
            prev.questionStartTime === sessionData.question_start_time &&
            prev.questionDuration === sessionData.question_duration &&
            prev.totalQuestions === sessionData.total_questions &&
            prev.quizTitle === sessionData.quiz_title
          ) {
            return prev;
          }
        }
        return {
          id: sessionData.id,
          hostId: sessionData.host_id,
          code: sessionData.code,
          status: sessionData.status,
          quizId: sessionData.quiz_id,
          quizTitle: sessionData.quiz_title,
          currentQuestionIndex: sessionData.current_question_index,
          questionStartTime: sessionData.question_start_time,
          questionDuration: sessionData.question_duration,
          totalQuestions: sessionData.total_questions,
        };
      });

      // 2. Fetch Quiz questions if not cached yet
      if (questionsRef.current.length === 0 && sessionData.quiz_id && !isFetchingQuestionsRef.current) {
        isFetchingQuestionsRef.current = true;
        supabase
          .from("quizzes")
          .select("questions")
          .eq("id", sessionData.quiz_id)
          .single()
          .then((res) => {
            isFetchingQuestionsRef.current = false;
            if (!res.error && res.data) {
              updateQuestions(res.data.questions || []);
            } else if (res.error) {
              console.error("Fout bij ophalen quizvragen:", res.error);
            }
          });
      }

      if (pErr) {
        console.error("Fout tijdens ophalen spelerdata:", pErr);
      }

      if (playerData) {
        hasConfirmedSelfRef.current = true;
        missingSelfCountRef.current = 0;
      } else if (!pErr && !isLoadingRef.current && hasConfirmedSelfRef.current) {
        missingSelfCountRef.current += 1;
        if (missingSelfCountRef.current >= 4) {
          setIsKicked(true);
          updateIsLoading(false);
          return;
        }
      }

      if (playerData) {
        setSelf((prev) => {
          const nextScore = playerData.score ?? 0;
          const nextStreak = playerData.streak ?? 0;
          if (
            prev &&
            prev.id === playerData.id &&
            prev.nickname === playerData.nickname &&
            prev.score === nextScore &&
            prev.streak === nextStreak &&
            prev.currentAnswerIndex === playerData.current_answer_index &&
            prev.currentAnswerTime === playerData.current_answer_time
          ) {
            return prev;
          }
          return {
            id: playerData.id,
            nickname: playerData.nickname,
            score: nextScore,
            streak: nextStreak,
            currentAnswerIndex: playerData.current_answer_index,
            currentAnswerTime: playerData.current_answer_time,
            isHost: playerData.is_host,
            joinedAt: playerData.joined_at,
          };
        });
        if (playerData.current_answer_index !== null) {
          setHasAnswered(true);
        }
      }
      updateIsLoading(false);
    } catch (err) {
      console.error("Fout tijdens ophalen spelerdata:", err);
    } finally {
      isFetchingSessionRef.current = false;
    }
  };

  // 1. Double layer realtime updates: Periodical Polling fallback + Realtime listener
  // Polling fallback interval is optimized to 1500ms (to prevent system throttle and minimize Supabase DQL usage)
  useEffect(() => {
    if (!sessionId || !playerUid) return;

    hasConfirmedSelfRef.current = false;
    missingSelfCountRef.current = 0;

    fetchSessionAndSelf();
    const interval = setInterval(fetchSessionAndSelf, 2000);

    const channelTopic = `session-player-${sessionId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const realtimeChannel = supabase
      .channel(channelTopic)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sessions", filter: `id=eq.${sessionId}` },
        (payload) => {
          if (payload.new) {
            const sessionData = payload.new as any;
            setSession((prev) => {
              if (prev) {
                if (sessionData.status !== "lobby" && sessionData.current_question_index < prev.currentQuestionIndex) {
                  return prev;
                }
                if (
                  prev.status === sessionData.status &&
                  prev.currentQuestionIndex === sessionData.current_question_index &&
                  prev.questionStartTime === sessionData.question_start_time &&
                  prev.questionDuration === sessionData.question_duration &&
                  prev.totalQuestions === sessionData.total_questions &&
                  prev.quizTitle === sessionData.quiz_title
                ) {
                  return prev;
                }
              }
              return {
                id: sessionData.id,
                hostId: sessionData.host_id,
                code: sessionData.code,
                status: sessionData.status,
                quizId: sessionData.quiz_id,
                quizTitle: sessionData.quiz_title,
                currentQuestionIndex: sessionData.current_question_index,
                questionStartTime: sessionData.question_start_time,
                questionDuration: sessionData.question_duration,
                totalQuestions: sessionData.total_questions,
              };
            });

            // Fetch questions if not cached
            if (questionsRef.current.length === 0 && sessionData.quiz_id && !isFetchingQuestionsRef.current) {
              isFetchingQuestionsRef.current = true;
              supabase
                .from("quizzes")
                .select("questions")
                .eq("id", sessionData.quiz_id)
                .single()
                .then((res) => {
                  isFetchingQuestionsRef.current = false;
                  if (!res.error && res.data) {
                    updateQuestions(res.data.questions || []);
                  }
                });
            }
          } else {
            fetchSessionAndSelf();
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "players", filter: `id=eq.${playerUid}` },
        (payload) => {
          if (payload.eventType === "DELETE") {
            if (hasConfirmedSelfRef.current) {
              // Double-check against DB so a stray realtime event never falsely kicks a player
              fetchSessionAndSelf();
            }
            return;
          }
          if (payload.new && (payload.new as any).id) {
            const playerData = payload.new as any;
            if (playerData.session_id && playerData.session_id !== sessionId) return;
            hasConfirmedSelfRef.current = true;
            missingSelfCountRef.current = 0;
            setSelf((prev) => {
              const nextScore = playerData.score ?? 0;
              const nextStreak = playerData.streak ?? 0;
              if (
                prev &&
                prev.id === playerData.id &&
                prev.nickname === playerData.nickname &&
                prev.score === nextScore &&
                prev.streak === nextStreak &&
                prev.currentAnswerIndex === playerData.current_answer_index &&
                prev.currentAnswerTime === playerData.current_answer_time
              ) {
                return prev;
              }
              return {
                id: playerData.id,
                nickname: playerData.nickname,
                score: nextScore,
                streak: nextStreak,
                currentAnswerIndex: playerData.current_answer_index,
                currentAnswerTime: playerData.current_answer_time,
                isHost: playerData.is_host,
                joinedAt: playerData.joined_at,
              };
            });
            if (playerData.current_answer_index !== null) {
              setHasAnswered(true);
            } else {
              setHasAnswered(false);
            }
          } else {
            fetchSessionAndSelf();
          }
        }
      )
      .subscribe();

    return () => {
      clearInterval(interval);
      supabase.removeChannel(realtimeChannel);
    };
  }, [sessionId, playerUid]);

  // Reset hasWatchedIntro if returning to lobby or transition to question when host starts question
  useEffect(() => {
    if (session?.status === "lobby") {
      setHasWatchedIntro(false);
    } else if (session?.status === "question") {
      setHasWatchedIntro(true);
    }
  }, [session?.status]);

  // Autoplay intro video for players on question 0
  useEffect(() => {
    if (session?.status === "countdown" && session?.currentQuestionIndex === 0 && !hasWatchedIntro) {
      if (introVideoRef.current) {
        introVideoRef.current.currentTime = 0;
        const playPromise = introVideoRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch((err) => {
            console.warn("Autoplay audio blocked on player device, muting:", err);
            if (introVideoRef.current) {
              introVideoRef.current.muted = true;
              setIsIntroMuted(true);
              introVideoRef.current.play().catch(() => {});
            }
          });
        }
      }
      // Safety fallback timer so players never get stuck if video fails to load
      const fallbackTimer = setTimeout(() => {
        setHasWatchedIntro(true);
      }, 6500);
      return () => clearTimeout(fallbackTimer);
    }
  }, [session?.status, session?.currentQuestionIndex, hasWatchedIntro]);

  // Autoplay outro video for players when quiz has ended
  useEffect(() => {
    if (session?.status === "ended") {
      if (playerOutroVideoRef.current) {
        playerOutroVideoRef.current.currentTime = 0;
        const playPromise = playerOutroVideoRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch((err) => {
            console.warn("Autoplay outro audio blocked on player device, muting:", err);
            if (playerOutroVideoRef.current) {
              playerOutroVideoRef.current.muted = true;
              setIsPlayerOutroMuted(true);
              playerOutroVideoRef.current.play().catch(() => {});
            }
          });
        }
      }
    }
  }, [session?.status]);

  const toggleIntroAudio = () => {
    if (introVideoRef.current) {
      const nextMuted = !introVideoRef.current.muted;
      introVideoRef.current.muted = nextMuted;
      setIsIntroMuted(nextMuted);
    }
  };

  // Handle countdown resets & manage dynamic countdown values (3, 2, 1, GO!)
  useEffect(() => {
    if (session?.status === "countdown") {
      setHasAnswered(false);
      setSelectedIndices([]);
      setPlayerCountdown(3);
      const countdownInterval = setInterval(() => {
        setPlayerCountdown((prev) => {
          if (prev === 3) return 2;
          if (prev === 2) return 1;
          if (prev === 1) return "GO!";
          clearInterval(countdownInterval);
          return "GO!";
        });
      }, 1000);
      return () => clearInterval(countdownInterval);
    }
  }, [session?.status, session?.currentQuestionIndex]);

  // Subtle acoustic cue & local recap finalization when seeing active results (correct or incorrect)
  useEffect(() => {
    if (!session || !self || !activeQuestion) return;

    if (session.status === "show_answer") {
      const isWheelQ = activeQuestion.questionType === "wheel_spin";
      const delta = getPointsEarnedForThisQuestion();
      const answered = self.currentAnswerIndex !== null && self.currentAnswerIndex !== undefined && self.currentAnswerIndex >= 0;
      const isCorrect = isWheelQ ? delta >= 0 : checkIsCorrect(self.currentAnswerIndex, activeQuestion);

      if (isCorrect) {
        sfx.playCorrect();
      } else {
        sfx.playIncorrect();
      }

      if (playerUid) {
        const cleanTitle = session.quizTitle ? parseQuizTitle(session.quizTitle).cleanTitle : "Quiz";
        const updated = saveRecapQuestion(
          sessionId,
          playerUid,
          {
            quizTitle: cleanTitle,
            playerName: displayName,
            playerAvatarUrl: avatarUrl,
            isVerified,
            totalQuestions: session.totalQuestions || questions.length,
          },
          {
            questionIndex: currentQuestionIdx,
            questionText: activeQuestion.text || "",
            questionType: activeQuestion.questionType || "multiple_choice",
            answered,
            isCorrect: answered && isCorrect && !isCheatingBlocked,
            isWheel: isWheelQ,
            pointsDelta: delta,
            reactionMs:
              !isWheelQ && answered && typeof self.currentAnswerTime === "number" && self.currentAnswerTime > 0
                ? self.currentAnswerTime
                : undefined,
            timeLimitSec: activeQuestion.timeLimit ?? session.questionDuration ?? 20,
            streakAfter: self.streak ?? 0,
            cheatedBlocked: isCheatingBlocked,
          }
        );
        if (updated) setRecapData(updated);
      }
    }
  }, [session?.status, session?.currentQuestionIndex]);

  // Restore any locally stored recap stats when playerUid/sessionId are ready
  useEffect(() => {
    if (sessionId && playerUid) {
      setRecapData(loadRecap(sessionId, playerUid));
    }
  }, [sessionId, playerUid]);

  // Keep track of the last seen question index so we only reset answer state on real transitions
  const lastQuestionIdxRef = React.useRef<number | null>(null);

  // Reset answer states when the question index increments/changes
  useEffect(() => {
    if (session?.currentQuestionIndex !== undefined) {
      const isNewQuestion = lastQuestionIdxRef.current !== session.currentQuestionIndex;
      if (isNewQuestion) {
        lastQuestionIdxRef.current = session.currentQuestionIndex;
        setHasAnswered(false);
        setSelectedIndices([]);
        setIsCheatingBlocked(false);
        // Snapshot pre-question score & streak once so show_answer computes the exact delta
        scoreSnapshotRef.current = {
          questionIdx: session.currentQuestionIndex,
          score: self?.score ?? 0,
          streak: self?.streak ?? 0,
        };
      }

      const currentQ = questions[session.currentQuestionIndex];
      if (currentQ && currentQ.questionType === "slider") {
        if (isNewQuestion) {
          const isCustom = currentQ.sliderMin !== undefined || currentQ.sliderMax !== undefined;
          if (isCustom) {
            const min = currentQ.sliderMin ?? 1;
            const max = currentQ.sliderMax ?? 5;
            const mid = Math.round((min + max) / 2);
            setSliderVal(mid);
          } else {
            setSliderVal(Math.ceil((currentQ.options?.length || 5) / 2));
          }
        }
      } else if (isNewQuestion) {
        setSliderVal(3);
      }
    }
  }, [session?.currentQuestionIndex, questions]);

  // Keep snapshot synced with real DB score/streak while question is still open (before host scores show_answer)
  useEffect(() => {
    if (!session || !self) return;
    if (session.status === "lobby" || session.status === "countdown" || session.status === "question") {
      scoreSnapshotRef.current = {
        questionIdx: session.currentQuestionIndex,
        score: self.score ?? 0,
        streak: self.streak ?? 0,
      };
    }
  }, [session?.status, session?.currentQuestionIndex, self?.score, self?.streak]);

  // Setup puzzle shuffling on activeQuestion change
  useEffect(() => {
    if (activeQuestion && activeQuestion.questionType === "puzzle") {
      const initialItems = activeQuestion.options.map((text, idx) => ({
        originalIndex: idx,
        text: text
      }));
      // Securely shuffle them so they are not in the correct [0, 1, 2, 3] order initially
      let shuffled = [...initialItems];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      // Safety: check if shuffle is exactly sorted. If so, swap adjacent items
      const isMatched = shuffled.every((item, idx) => item.originalIndex === idx);
      if (isMatched && shuffled.length > 1) {
        [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
      }
      setPuzzleItems(shuffled);
    } else {
      setPuzzleItems([]);
    }
  }, [activeQuestion?.id]);

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= puzzleItems.length) return;
    const updated = [...puzzleItems];
    const [removed] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, removed);
    setPuzzleItems(updated);
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIdx(index);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", index.toString());
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === index) return;
    
    const updated = [...puzzleItems];
    const draggedItem = updated[draggedIdx];
    updated.splice(draggedIdx, 1);
    updated.splice(index, 0, draggedItem);
    setDraggedIdx(index);
    setPuzzleItems(updated);
  };

  const handleDragEnd = () => {
    setDraggedIdx(null);
  };

  const handleTouchStart = (index: number) => {
    setDraggedIdx(index);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (draggedIdx === null) return;
    
    // Disable default body/document dragging scroll on touchmove
    if (e.cancelable) {
      e.preventDefault();
    }

    const touch = e.touches[0];
    
    // Find the element currently being touched/dragged
    const draggedElement = document.querySelector(`[data-puzzle-idx="${draggedIdx}"]`) as HTMLElement;
    let originalPointerEvents = "";
    if (draggedElement) {
      originalPointerEvents = draggedElement.style.pointerEvents;
      draggedElement.style.pointerEvents = "none";
    }

    const element = document.elementFromPoint(touch.clientX, touch.clientY);
    
    if (draggedElement) {
      draggedElement.style.pointerEvents = originalPointerEvents;
    }

    if (!element) return;

    const cardElement = element.closest("[data-puzzle-idx]");
    if (cardElement) {
      const targetIndex = parseInt(cardElement.getAttribute("data-puzzle-idx") || "", 10);
      if (!isNaN(targetIndex) && targetIndex !== draggedIdx) {
        const updated = [...puzzleItems];
        const draggedItem = updated[draggedIdx];
        updated.splice(draggedIdx, 1);
        updated.splice(targetIndex, 0, draggedItem);
        setDraggedIdx(targetIndex);
        setPuzzleItems(updated);
      }
    }
  };

  const handleTouchEnd = () => {
    setDraggedIdx(null);
  };

  const getPuzzleCardColor = (text: string, idx: number) => {
    const clean = text.toLowerCase();
    if (clean.includes("rood") || clean.includes("red") || clean.includes("🔴")) return "from-red-600 to-red-500 text-white shadow-red-500/20";
    if (clean.includes("blauw") || clean.includes("blue") || clean.includes("🔵")) return "from-blue-600 to-blue-500 text-white shadow-blue-500/20";
    if (clean.includes("geel") || clean.includes("yellow") || clean.includes("🟡")) return "from-yellow-500 to-yellow-400 text-slate-950 shadow-yellow-500/10";
    if (clean.includes("groen") || clean.includes("green") || clean.includes("🟢")) return "from-emerald-600 to-emerald-500 text-white shadow-emerald-500/20";
    if (clean.includes("oranje") || clean.includes("orange") || clean.includes("🟠")) return "from-orange-500 to-orange-400 text-white shadow-orange-500/20";
    if (clean.includes("paars") || clean.includes("purple") || clean.includes("🟣")) return "from-purple-600 to-purple-500 text-white shadow-purple-500/20";
    
    // fallback based on index
    const fallbacks = [
      "from-red-600 to-red-500 text-white shadow-red-500/10",
      "from-blue-600 to-blue-500 text-white shadow-blue-500/10",
      "from-yellow-500 to-yellow-400 text-slate-950 shadow-yellow-500/10",
      "from-emerald-600 to-emerald-500 text-white shadow-emerald-500/10",
      "from-purple-600 to-purple-500 text-white shadow-purple-500/10",
      "from-orange-500 to-orange-400 text-white shadow-orange-500/10",
    ];
    return fallbacks[idx % fallbacks.length];
  };

  // Helper to submit raw answer index or bitmask to DB
  const submitAnswerToSupabase = async (answerValue: number) => {
    if (hasAnswered || !session || !playerUid) return;

    // Play subtle answer selection audio cue
    sfx.playSelectAnswer();

    try {
      const startTimeStamp = localQuestionStartRef.current ?? (session.questionStartTime ? new Date(session.questionStartTime).getTime() : Date.now());
      const reactionDelay = Math.max(0, Date.now() - startTimeStamp);

      // Save chosen color buttons & reaction time locally for the end-of-quiz Recap
      if (activeQuestion) {
        const qType = activeQuestion.questionType || "multiple_choice";
        const isChoiceQ = qType !== "slider" && qType !== "puzzle" && qType !== "wheel_spin";
        const isMulti = Boolean(activeQuestion.correctOptionIndices && activeQuestion.correctOptionIndices.length > 1);
        let colorIndices: number[] = [];
        if (isChoiceQ) {
          if (isMulti) {
            const count = Math.min(6, activeQuestion.options?.length ?? 6);
            for (let i = 0; i < count; i++) {
              if ((answerValue & (1 << i)) !== 0) {
                colorIndices.push(i);
              }
            }
          } else if (answerValue >= 0 && answerValue < 6) {
            colorIndices = [answerValue];
          }
        }

        const cleanTitle = session.quizTitle ? parseQuizTitle(session.quizTitle).cleanTitle : "Quiz";
        const updated = saveRecapQuestion(
          sessionId,
          playerUid,
          {
            quizTitle: cleanTitle,
            playerName: displayName,
            playerAvatarUrl: avatarUrl,
            isVerified,
            totalQuestions: session.totalQuestions || questions.length,
          },
          {
            questionIndex: currentQuestionIdx,
            questionText: activeQuestion.text || "",
            questionType: qType,
            answered: true,
            isWheel: qType === "wheel_spin",
            reactionMs: qType === "wheel_spin" ? null : reactionDelay,
            timeLimitSec: activeQuestion.timeLimit ?? session.questionDuration ?? 20,
            colorIndices,
            answerValue,
          }
        );
        if (updated) setRecapData(updated);
      }

      setHasAnswered(true);

      const { error } = await supabase
        .from("players")
        .update({
          current_answer_index: answerValue,
          current_answer_time: reactionDelay,
        })
        .eq("id", playerUid)
        .eq("session_id", sessionId);

      if (error) throw new Error(error.message);
    } catch (err) {
      console.error("Fout bij indienen antwoord:", err);
    }
  };

  // Answer submission Handler for single correct questions
  const handleSelectOption = async (optionIdx: number) => {
    await submitAnswerToSupabase(optionIdx);
  };

  // Toggle handlers for multi correct questions
  const handleToggleOptionSelection = (optionIdx: number) => {
    setSelectedIndices((prev) =>
      prev.includes(optionIdx) ? prev.filter((i) => i !== optionIdx) : [...prev, optionIdx]
    );
  };

  const handleSubmitMultipleAnswers = async () => {
    if (selectedIndices.length === 0) return;
    let bitmask = 0;
    selectedIndices.forEach((idx) => {
      bitmask |= (1 << idx);
    });
    await submitAnswerToSupabase(bitmask);
  };

  const [secondsLeft, setSecondsLeft] = useState(0);
  const [progressPct, setProgressPct] = useState(100);
  const isAnsweringOpen = session?.status === "question";

  // Anti-cheat: Track real tab/app exits during active non-wheel quiz questions
  useEffect(() => {
    if (
      !session ||
      session.status !== "question" ||
      hasAnswered ||
      isCheatingBlocked ||
      activeQuestion?.questionType === "wheel_spin"
    ) {
      return;
    }

    const handleCheat = async () => {
      setCheatStrikes((prev) => prev + 1);
      setIsCheatingBlocked(true);
      setHasAnswered(true);

      // Snel een ongeldig antwoord index (-1) indienen om her-indienen te blokkeren en 0 punten te forceren
      try {
        await supabase
          .from("players")
          .update({
            current_answer_index: -1,
            current_answer_time: 0,
          })
          .eq("id", playerUid)
          .eq("session_id", sessionId);
      } catch (err) {
        console.error("Fout bij indienen anti-cheat straf:", err);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden" || document.hidden) {
        handleCheat();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [session?.status, hasAnswered, isCheatingBlocked, playerUid, sessionId, activeQuestion?.questionType]);

  useEffect(() => {
    if (session?.status === "question" && session?.questionStartTime) {
      const qIdx = session.currentQuestionIndex ?? 0;
      
      // If we haven't initialized the local start time for this question index yet:
      if (lastInitializedQuestionIdxRef.current !== qIdx) {
        lastInitializedQuestionIdxRef.current = qIdx;
        
        const dbStart = new Date(session.questionStartTime).getTime();
        const now = Date.now();
        const elapsedSinceDbStart = now - dbStart;
        
        // If we transitioned naturally from countdown, elapsedSinceDbStart is usually small (e.g. < 5000ms).
        // If they refreshed the page or joined late, we use the dbStart as fallback to keep sync.
        if (elapsedSinceDbStart > 0 && elapsedSinceDbStart < 5000) {
          localQuestionStartRef.current = now;
        } else {
          localQuestionStartRef.current = dbStart;
        }
      }

      const updateTimer = () => {
        const start = localQuestionStartRef.current ?? new Date(session.questionStartTime!).getTime();
        const now = Date.now();
        const elapsedMs = now - start;
        const duration = session.questionDuration ?? 20;
        const durationMs = duration * 1000;
        const remainingMs = Math.max(0, durationMs - elapsedMs);
        const nextSec = Math.max(0, duration - Math.floor(elapsedMs / 1000));
        const nextPct = durationMs > 0 ? Math.round((remainingMs / durationMs) * 100) : 0;
        setSecondsLeft((prev) => (prev === nextSec ? prev : nextSec));
        setProgressPct((prev) => (prev === nextPct ? prev : nextPct));
      };

      updateTimer();
      const timerInterval = setInterval(updateTimer, 250);
      return () => clearInterval(timerInterval);
    } else {
      localQuestionStartRef.current = null;
      lastInitializedQuestionIdxRef.current = null;
    }
  }, [session?.status, session?.questionStartTime, session?.questionDuration, session?.currentQuestionIndex]);

  const firstQ = questions[0];
  const playerTheme = activeQuestion?.theme || firstQ?.theme || "default";
  const lobbyTheme = activeQuestion?.lobbyTheme || firstQ?.lobbyTheme || "default";
  const activeTheme = session?.status === "lobby"
    ? getThemeConfig(lobbyTheme)
    : getThemeConfig(playerTheme);

  const getPointsEarnedForThisQuestion = () => {
    if (!activeQuestion || !self) return 0;
    const snap =
      scoreSnapshotRef.current && scoreSnapshotRef.current.questionIdx === currentQuestionIdx
        ? scoreSnapshotRef.current
        : { score: self.score, streak: self.streak };

    return calculateQuestionPoints(
      activeQuestion,
      snap.score,
      snap.streak,
      self.currentAnswerIndex,
      self.currentAnswerTime
    ).pointsEarned;
  };

  const optionColors = [
    "bg-red-500 hover:bg-red-600 active:bg-red-700",
    "bg-blue-500 hover:bg-blue-600 active:bg-blue-700",
    "bg-yellow-500 hover:bg-yellow-600 active:bg-yellow-700",
    "bg-green-500 hover:bg-green-600 active:bg-green-700",
    "bg-purple-500 hover:bg-purple-600 active:bg-purple-700",
    "bg-orange-500 hover:bg-orange-600 active:bg-orange-700",
  ];

  const shapes = ["▲", "♦", "●", "■", "★", "♣"];

  const currentThemeName = session?.status === "lobby" ? (lobbyTheme || "default") : (playerTheme || "default");
  const isThemeDark = ["space", "halloween", "neon"].includes(currentThemeName) || (currentThemeName === "default" && localStorage.getItem("quiz_dark_mode") === "true");
  const textTitleClass = isThemeDark ? "text-white font-black" : "text-slate-800 font-black";
  const textMutedClass = isThemeDark ? "text-slate-300" : "text-gray-500";

  if (isKicked) {
    return (
      <ErrorScreen
        variant="kicked"
        lang={lang}
        onPrimary={onExit}
        onSecondary={onJoinAnother || onExit}
      />
    );
  }

  if (sessionEndedError) {
    return (
      <ErrorScreen
        variant="session_ended"
        lang={lang}
        onPrimary={onExit}
        onSecondary={onJoinAnother || onExit}
      />
    );
  }

  if (connectionError && !session) {
    return (
      <ErrorScreen
        variant="connection"
        lang={lang}
        onPrimary={() => {
          setConnectionError(null);
          updateIsLoading(true);
          fetchSessionAndSelf();
        }}
        onSecondary={onExit}
      />
    );
  }

  return (
    <div className={`min-h-screen min-h-[100dvh] w-full ${activeTheme.bgClasses} ${isThemeDark ? "text-white" : "text-slate-800"} flex flex-col justify-between p-4 font-sans selection:bg-indigo-100 relative overflow-x-clip`}>
      {/* Decorative background overlays for themes */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden -z-10">
        {activeTheme.name === "Winter" && (
          <>
            <SnowEffect count={25} />
            <div className="absolute top-[18%] left-[55%] text-indigo-200/40 animate-bounce"><Snowflake className="w-5 h-5" /></div>
          </>
        )}
        {activeTheme.name === "Zomer" && (
            <>
              <div className="absolute top-[8%] left-[22%] text-amber-300/40 animate-spin duration-10000"><Sun className="w-9 h-9" /></div>
              <div className="absolute top-[20%] left-[80%] text-emerald-400/40 animate-pulse"><Palmtree className="w-9 h-9" /></div>
              <div className="absolute bottom-[12%] left-[6%] text-amber-400/40"><Sun className="w-7 h-7" /></div>
              <div className="absolute bottom-[18%] right-[12%] text-emerald-300/40 animate-bounce"><Palmtree className="w-9 h-9" /></div>
            </>
          )}
          {activeTheme.name === "Halloween" && (
            <>
              <div className="absolute top-[12%] left-[12%] text-purple-300/40 animate-bounce"><Ghost className="w-9 h-9" /></div>
              <div className="absolute top-[45%] left-[82%] text-orange-400/40 animate-pulse"><Ghost className="w-9 h-9" /></div>
              <div className="absolute bottom-[18%] left-[40%] text-purple-300/40 animate-bounce"><Ghost className="w-9 h-9" /></div>
              <div className="absolute top-[28%] left-[68%] text-orange-400/30"><Ghost className="w-7 h-7" /></div>
            </>
          )}
          {activeTheme.name === "Kosmisch" && (
            <>
              <div className="absolute top-[12%] left-[22%] text-amber-200/40 animate-pulse"><Sparkles className="w-6 h-6" /></div>
              <div className="absolute top-[48%] left-[85%] text-indigo-300/40 animate-pulse"><Sparkles className="w-7 h-7" /></div>
              <div className="absolute bottom-[18%] left-[12%] text-indigo-400/40 animate-pulse"><Sparkles className="w-9 h-9" /></div>
              <div className="absolute top-[68%] left-[58%] text-amber-300/40 animate-pulse"><Sparkles className="w-6 h-6" /></div>
            </>
          )}
          {activeTheme.name === "Neon Retro" && (
            <>
              <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0)_95%,rgba(244,63,94,0.15)_95%)] bg-[size:100%_40px] animate-pulse" />
              <div className="absolute top-[12%] left-[12%] text-pink-400/40 animate-pulse"><Zap className="w-8 h-8" /></div>
              <div className="absolute top-[58%] left-[85%] text-cyan-400/40 animate-pulse"><Gamepad2 className="w-8 h-8" /></div>
            </>
          )}
        </div>

      <AnimatePresence>
        {(isLoading || !playerUid || session?.status === "lobby") && (
          <LobbyWaitingStage
            lang={lang}
            isConnecting={isLoading || !playerUid}
            playerName={displayName}
            playerAvatarUrl={avatarUrl}
            isVerified={isVerified}
            pinCode={
              session?.code
                ? `${String(session.code).padStart(6, "0").slice(0, 3)} ${String(session.code).padStart(6, "0").slice(3)}`
                : undefined
            }
            quizTitle={session?.quizTitle ? parseQuizTitle(session.quizTitle).cleanTitle : undefined}
            onExit={onExit}
          />
        )}
      </AnimatePresence>

      {showGameStartCinematic && (
        <JoinCinematic
          mode="game_start"
          lang={lang}
          quizTitle={session?.quizTitle ? parseQuizTitle(session.quizTitle).cleanTitle : undefined}
          totalQuestions={session?.totalQuestions || questions.length || undefined}
          playerName={displayName}
          playerAvatarUrl={avatarUrl}
          isVerified={isVerified}
          onComplete={() => setShowGameStartCinematic(false)}
        />
      )}

      {showGameEndCinematic && (
        <JoinCinematic
          mode="game_end"
          lang={lang}
          quizTitle={session?.quizTitle ? parseQuizTitle(session.quizTitle).cleanTitle : undefined}
          totalQuestions={session?.totalQuestions || questions.length || undefined}
          playerName={displayName}
          playerAvatarUrl={avatarUrl}
          isVerified={isVerified}
          score={self?.score}
          onComplete={() => setShowGameEndCinematic(false)}
        />
      )}

      {showTrophyCeremony && self && playerRank !== null && (
        <TrophyAwardCinematic
          rank={playerRank}
          totalPlayers={Math.max(allPlayersSorted.length, playerRank)}
          playerName={displayName}
          playerAvatarUrl={avatarUrl}
          isVerified={isVerified}
          score={self.score}
          lang={lang}
          onClose={() => setShowTrophyCeremony(false)}
        />
      )}

      {showRecap && self && (
        <QuizRecapCinematic
          recap={recapData ?? loadRecap(sessionId, playerUid)}
          quizTitle={session?.quizTitle ? parseQuizTitle(session.quizTitle).cleanTitle : "Quiz"}
          playerName={displayName}
          playerAvatarUrl={avatarUrl}
          isVerified={isVerified}
          totalQuestions={session?.totalQuestions || questions.length}
          finalScore={self.score}
          finalRank={playerRank}
          totalPlayers={allPlayersSorted.length}
          lang={lang}
          onClose={() => setShowRecap(false)}
        />
      )}

      {!isLoading && !!playerUid && session?.status !== "lobby" && !showGameStartCinematic && !showGameEndCinematic && (
        <AnimatePresence mode="wait">

          {/* INTRO VIDEO AT QUIZ START (EENMALIG VOOR SPELERS) */}
          {(session?.status === "countdown" || (session?.status === "question" && !hasAnswered)) && currentQuestionIdx === 0 && !hasWatchedIntro ? (
            <motion.div
              key="intro_video"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center text-center space-y-4 py-4 px-4 relative z-10 max-w-md mx-auto w-full"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 font-bold text-xs rounded-full uppercase tracking-wider animate-pulse">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Quiz Start!
                </span>
                <p className="text-slate-400 text-xs font-mono font-bold tracking-wider">
                  VRAAG 1 VAN DE {session.totalQuestions}
                </p>
              </div>

              <div className="w-full relative aspect-video rounded-2xl overflow-hidden bg-black border-2 border-indigo-500/40 shadow-2xl flex items-center justify-center">
                <video
                  ref={introVideoRef}
                  autoPlay
                  playsInline
                  disablePictureInPicture
                  onEnded={() => setHasWatchedIntro(true)}
                  onPause={(e) => {
                    const v = e.currentTarget;
                    if (!v.ended) {
                      v.play().catch(() => {});
                    }
                  }}
                  className="w-full h-full object-contain pointer-events-none select-none"
                >
                  <source src="/uploads/intro_kahotie.mp4" type="video/mp4" />
                  <source src="/uploads/Intro%20kahotie.mp4" type="video/mp4" />
                  Jouw browser ondersteunt deze video niet.
                </video>
              </div>

              <div className="flex items-center justify-between w-full px-2 text-xs text-slate-300">
                <button
                  type="button"
                  onClick={toggleIntroAudio}
                  className="flex items-center gap-1.5 bg-slate-800/90 hover:bg-slate-700 text-slate-200 px-3.5 py-1.5 rounded-full border border-slate-700 cursor-pointer transition font-medium text-xs shadow-sm"
                >
                  {isIntroMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
                  <span>{isIntroMuted ? "Geluid aan" : "Geluid dempen"}</span>
                </button>
                <span className="text-[11px] text-slate-400 font-mono">
                  Speelt automatisch af
                </span>
              </div>
            </motion.div>
          ) : session?.status === "countdown" ? (
            <motion.div
              key="countdown"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center text-center space-y-6 py-6 px-4 relative z-10"
            >
              <div className="space-y-1">
                <span className="inline-block px-3 py-1 bg-indigo-50 border-indigo-100 text-indigo-700 border font-bold text-xs rounded-full uppercase tracking-wider">
                  Bereid je voor!
                </span>
                <p className="text-slate-400 text-xs font-bold font-mono tracking-wider">
                  VRAAG {currentQuestionIdx + 1} VAN DE {session.totalQuestions}
                </p>
              </div>

              <div className={`${activeTheme.cardBg} rounded-3xl p-8 shadow-lg max-w-sm w-full text-center space-y-3 border border-white/5 relative z-10`}>
                <p className="text-[10px] text-indigo-200 font-extrabold tracking-widest uppercase">
                  {currentQuestionIdx === 0 ? "QUIZ" : "VRAAG"}
                </p>
                <h2 className="font-extrabold font-display text-2xl md:text-3xl text-white leading-tight flex flex-wrap items-center justify-center gap-2">
                  {currentQuestionIdx === 0 
                    ? (() => {
                        const { cleanTitle, isVerified: isQuizVerified } = parseQuizTitle(session?.quizTitle || "Inladen...");
                        return (
                          <>
                            <span>{cleanTitle}</span>
                            {isQuizVerified && (
                              <span className="inline-flex items-center justify-center bg-blue-500 text-white rounded-full w-4 h-4 text-[9px] font-black shrink-0 shadow-sm" title="Geverifieerde Maker">
                                ✓
                              </span>
                            )}
                          </>
                        );
                      })()
                    : (activeQuestion?.questionText || "Volgende vraag...")}
                </h2>
              </div>

              <div className="relative flex items-center justify-center">
                <div className="absolute w-24 h-24 rounded-full bg-indigo-500/10 animate-ping" />
                <AnimatePresence mode="popLayout">
                  <motion.div
                    key={playerCountdown}
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1.1, opacity: 1 }}
                    exit={{ scale: 1.4, opacity: 0 }}
                    className={`w-20 h-20 rounded-full flex items-center justify-center shadow-md font-black text-2xl ${
                      playerCountdown === "GO!" 
                        ? "bg-emerald-500 text-white animate-pulse" 
                        : "bg-indigo-600 text-white"
                    }`}
                  >
                    {playerCountdown}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          ) : null}

          {/* ACTIVE QUESTION OPTIONS INPUT PANEL */}
          {session?.status === "question" && activeQuestion && (hasWatchedIntro || currentQuestionIdx > 0) && (
            <motion.div
              key="question"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col justify-between space-y-4 relative z-10"
            >
              {/* High-visibility Dynamic Question Display Header */}
              <div className={`${activeTheme.cardBg} rounded-3xl p-5 md:p-6 flex flex-col gap-3 shadow-md border border-white/5 relative z-10`}>
                <div className="flex justify-between items-center bg-white/5 px-2.5 py-1 rounded-full border border-white/10 self-start w-full">
                  <span className="text-[10px] text-indigo-300 font-black tracking-widest uppercase">
                    VRAAG {currentQuestionIdx + 1} / {session.totalQuestions}
                  </span>
                  <div className="flex items-center gap-2">
                    {self && (
                      <span className="text-[10px] font-mono font-extrabold text-amber-300 bg-amber-400/10 border border-amber-400/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Trophy className="w-3 h-3 text-amber-400 inline" /> {self.score} pt
                      </span>
                    )}
                    <div className="bg-white/10 border border-white/15 px-2 py-0.5 rounded-full text-white font-bold font-mono text-[10px] flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3 text-indigo-300 animate-pulse" /> {secondsLeft}s
                    </div>
                  </div>
                </div>

                {/* Real-time Visual Progress Bar (GPU-composited scaleX) */}
                <div className="w-full bg-slate-950/40 border border-white/5 h-2.5 rounded-full overflow-hidden relative shadow-inner">
                  <div
                    className={`w-full h-full rounded-full origin-left transition-transform duration-200 ease-linear ${
                      progressPct > 50
                        ? "bg-emerald-500"
                        : progressPct > 20
                        ? "bg-amber-500"
                        : "bg-rose-500"
                    }`}
                    style={{ transform: `scaleX(${Math.max(0, Math.min(1, progressPct / 100))})` }}
                  />
                </div>

                <h1 className="text-lg sm:text-xl font-bold font-display text-white leading-snug">
                  {activeQuestion.questionText}
                </h1>

                {activeQuestion.imageUrl && (
                  <div className="flex justify-center max-h-36 overflow-hidden rounded-xl border border-white/5 bg-black/20">
                    <img 
                      src={activeQuestion.imageUrl} 
                      alt="Question Context" 
                      referrerPolicy="no-referrer"
                      className="object-contain" 
                    />
                  </div>
                )}
              </div>

              {/* Action Buttons Interface */}
              {!hasAnswered ? (
                !isAnsweringOpen ? (
                  <div className={`flex-1 flex flex-col items-center justify-center text-center space-y-4 ${activeTheme.cardBg} rounded-3xl p-8 shadow-md relative z-10`}>
                    <div className="w-12 h-12 rounded-full border-4 border-indigo-400 border-t-transparent animate-spin mb-2" />
                    <h3 className="text-xl font-extrabold font-display text-indigo-300 flex items-center justify-center gap-2">
                      <Dices className="w-6 h-6 text-indigo-300 inline" /> Maak je klaar!
                    </h3>
                    <p className="text-slate-400 text-xs">
                      Je mag zo meteen aan het Rad van Fortuin draaien...
                    </p>
                  </div>
                ) : activeQuestion.questionType === "wheel_spin" ? (
                  <div className={`flex-1 flex flex-col justify-center items-center py-4 px-2 space-y-4 ${activeTheme.cardBg} rounded-3xl p-6 relative z-10 shadow-lg border border-white/5`}>
                    <div className="text-center">
                      <span className="text-xs font-black tracking-widest text-amber-500 uppercase flex items-center justify-center gap-1.5">
                        <Dices className="w-4 h-4 text-amber-500 inline" /> Geluksronde - Waag een gokje
                      </span>
                      <p className="text-slate-400 text-xs mt-1 max-w-xs leading-relaxed">
                        Klik op de spin knop om te zien hoeveel bonuspunten jij verdient of verliest!
                      </p>
                    </div>

                    <LuckyWheel
                      options={activeQuestion.options}
                      lang={lang}
                      onSpinComplete={async (winIdx, winOptionText) => {
                        if (winOptionText.includes("+") || winOptionText.toLowerCase().includes("verdubbel") || winOptionText.toLowerCase().includes("double") || winOptionText.toLowerCase().includes("x2")) {
                          confetti({
                            particleCount: 80,
                            spread: 60,
                            origin: { y: 0.75 },
                            colors: ["#F59E0B", "#10B981", "#3B82F6", "#EC4899"]
                          });
                        }
                        await submitAnswerToSupabase(winIdx);
                      }}
                    />
                  </div>
                ) : activeQuestion.questionType === "puzzle" ? (
                  <div className="flex-1 flex flex-col gap-4 pb-4 select-none">
                    <div className="bg-purple-500/10 border border-purple-500/30 p-3 rounded-2xl text-center">
                      <p className="text-xs text-purple-300 font-bold uppercase tracking-wider flex items-center justify-center gap-1.5">
                        <ListOrdered className="w-4 h-4 text-purple-300 inline" /> Sleep de kaarten in de juiste volgorde!
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Bovenste is #1, of gebruik de pijltjes.</p>
                    </div>

                    <div className="flex flex-col gap-2.5">
                      <AnimatePresence mode="popLayout">
                        {puzzleItems.map((item, idx) => {
                          const cardColor = getPuzzleCardColor(item.text, item.originalIndex);
                          const isBeingDragged = draggedIdx === idx;
                          return (
                            <motion.div
                              layout
                              key={item.originalIndex}
                              initial={{ opacity: 0, y: 15 }}
                              animate={{ 
                                opacity: isBeingDragged ? 0.75 : 1, 
                                scale: isBeingDragged ? 1.02 : 1,
                                y: 0 
                              }}
                              exit={{ opacity: 0 }}
                              transition={{ type: "spring", stiffness: 350, damping: 25 }}
                              draggable
                              onDragStart={(e) => handleDragStart(e, idx)}
                              onDragOver={(e) => handleDragOver(e, idx)}
                              onDragEnd={handleDragEnd}
                              onDrop={(e) => handleDragOver(e, idx)}
                              onTouchStart={() => handleTouchStart(idx)}
                              onTouchMove={handleTouchMove}
                              onTouchEnd={handleTouchEnd}
                              data-puzzle-idx={idx}
                              className={`flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r ${cardColor} shadow-md border ${
                                isBeingDragged ? "border-purple-300 shadow-purple-500/30" : "border-white/10"
                              } cursor-grab active:cursor-grabbing touch-none transition-shadow hover:shadow-lg`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <span className="text-white/40 hover:text-white transition-colors p-1 shrink-0 select-none">
                                  <GripVertical className="w-5 h-5" />
                                </span>
                                <span className="w-7 h-7 rounded-lg bg-black/25 flex items-center justify-center font-black font-mono text-xs text-white shrink-0">
                                  {idx + 1}
                                </span>
                                <span className="font-extrabold text-white truncate text-base">
                                  {item.text}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                                <button
                                  type="button"
                                  onClick={() => moveItem(idx, idx - 1)}
                                  disabled={idx === 0}
                                  className="w-9 h-9 rounded-xl flex items-center justify-center bg-black/20 hover:bg-black/35 text-white disabled:opacity-20 disabled:hover:bg-black/20 transition-all cursor-pointer"
                                  title="Omhoog verplaatsen"
                                >
                                  <ChevronUp className="w-5 h-5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveItem(idx, idx + 1)}
                                  disabled={idx === puzzleItems.length - 1}
                                  className="w-9 h-9 rounded-xl flex items-center justify-center bg-black/20 hover:bg-black/35 text-white disabled:opacity-20 disabled:hover:bg-black/20 transition-all cursor-pointer"
                                  title="Omlaag verplaatsen"
                                >
                                  <ChevronDown className="w-5 h-5" />
                                </button>
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>

                    <button
                      onClick={async () => {
                        let val = 0;
                        for (let i = 0; i < puzzleItems.length; i++) {
                          val = val * 10 + puzzleItems[i].originalIndex;
                        }
                        await submitAnswerToSupabase(val);
                      }}
                      className="btn-shimmer w-full mt-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-display font-extrabold py-4 rounded-2xl border border-violet-400/30 shadow-lg shadow-violet-600/25 hover:scale-[1.01] active:scale-[0.98] transition-transform uppercase tracking-wider text-sm cursor-pointer flex items-center justify-center gap-2 min-h-[52px]"
                    >
                      <span>{lang === "nl" ? "Volgorde Bevestigen" : "Confirm Order"}</span>
                      <Check className="w-5 h-5" />
                    </button>
                  </div>
                ) : activeQuestion.questionType === "slider" ? (
                  <div className="flex-1 flex flex-col gap-6 py-4 px-2 space-y-4 select-none">
                    <div className="text-center">
                      <span className="text-sm font-black tracking-widest text-teal-400 uppercase flex items-center justify-center gap-1.5">
                        <Sliders className="w-4 h-4 text-teal-400 inline" /> Schuif of typ het juiste getal
                      </span>
                      <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                        Gebruik de schuifbalk om een waarde van {(activeQuestion.sliderMin ?? 1).toLocaleString("nl-NL")} tot {(activeQuestion.sliderMax ?? (activeQuestion.options?.length ?? 5)).toLocaleString("nl-NL")} te kiezen!
                      </p>
                    </div>

                    {/* Massive visual value display */}
                    <div className="relative flex justify-center items-center py-6">
                      <div className="hero-glow-sky absolute inset-0 rounded-full opacity-25 pointer-events-none" />
                      <motion.div
                        key={sliderVal}
                        initial={{ scale: 0.75, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="px-6 h-24 min-w-[7rem] rounded-3xl bg-teal-500 text-white text-3xl md:text-3xl font-black font-display flex flex-col items-center justify-center shadow-lg shadow-teal-500/25 border-4 border-white relative"
                      >
                        <span>{parseFloat(Number(sliderVal).toFixed(4)).toLocaleString("nl-NL")}</span>
                        <div className="absolute -bottom-2 bg-black text-white text-[9px] font-black px-2 py-0.5 rounded-md uppercase tracking-widest leading-none border border-teal-500/30">
                          Gekozen
                        </div>
                      </motion.div>
                    </div>

                    {/* Highly tactile slider input */}
                    <div className="space-y-4 px-4">
                      {(() => {
                        const min = activeQuestion.sliderMin ?? 1;
                        const max = activeQuestion.sliderMax ?? (activeQuestion.options?.length ?? 5);
                        const step = activeQuestion.sliderStep ?? 1;
                        const mid = Math.round((min + max) / 2);
                        return (
                          <>
                            <input
                              type="range"
                              min={min}
                              max={max}
                              step={step}
                              value={sliderVal}
                              onChange={(e) => setSliderVal(Number(e.target.value))}
                              className="w-full h-3 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-teal-500 border border-slate-800"
                            />
                            <div className="flex justify-between text-xs font-mono text-slate-400 px-1 font-bold">
                              <span>Min ({min.toLocaleString("nl-NL")})</span>
                              <span>Midden ({mid.toLocaleString("nl-NL")})</span>
                              <span>Max ({max.toLocaleString("nl-NL")})</span>
                            </div>
                          </>
                        );
                      })()}
                    </div>

                    {/* Selector Dots or Input Textbox depending on custom scale */}
                    {(() => {
                      const isCustom = activeQuestion.sliderMin !== undefined || activeQuestion.sliderMax !== undefined;
                      const min = activeQuestion.sliderMin ?? 1;
                      const max = activeQuestion.sliderMax ?? (activeQuestion.options?.length ?? 5);
                      const step = activeQuestion.sliderStep ?? 1;
                      
                      if (isCustom) {
                        return (
                          <div className="flex items-center gap-3 justify-center pt-2 bg-slate-900/40 p-4 rounded-xl border border-slate-800">
                            <span className="text-xs font-semibold text-slate-400">Of typ je antwoord:</span>
                            <input
                              type="number"
                              min={min}
                              max={max}
                              step="any"
                              value={sliderVal}
                              onChange={(e) => {
                                let val = Number(e.target.value);
                                setSliderVal(val);
                              }}
                              className="w-36 px-3 py-1.5 border border-slate-700 bg-slate-950 text-center font-extrabold text-sm text-teal-400 rounded-xl outline-none focus:ring-2 focus:ring-teal-500 transition shadow-inner"
                            />
                          </div>
                        );
                      } else {
                        return (
                          <div className="flex flex-wrap justify-center gap-2 max-w-md mx-auto">
                            {(activeQuestion.options || ["1", "2", "3", "4", "5"]).map((_, idx) => {
                              const num = idx + 1;
                              return (
                                <button
                                  key={num}
                                  type="button"
                                  onClick={() => setSliderVal(num)}
                                  className={`w-9 h-9 rounded-full font-black text-sm flex items-center justify-center border-2 transition-all cursor-pointer ${
                                    sliderVal === num
                                      ? "bg-teal-500 border-teal-600 text-white shadow-md scale-110"
                                      : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                                  }`}
                                >
                                  {num}
                                </button>
                              );
                            })}
                          </div>
                        );
                      }
                    })()}

                    <button
                      onClick={async () => {
                        const isCustom = activeQuestion.sliderMin !== undefined || activeQuestion.sliderMax !== undefined;
                        await submitAnswerToSupabase(isCustom ? sliderVal : sliderVal - 1);
                      }}
                      className="btn-shimmer w-full bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-display font-extrabold py-4 rounded-2xl border border-teal-400/30 shadow-lg shadow-teal-600/25 hover:scale-[1.01] active:scale-[0.98] transition-transform uppercase tracking-wider text-sm cursor-pointer flex items-center justify-center gap-2 min-h-[52px]"
                    >
                      <span>{lang === "nl" ? "Bevestig Getal" : "Confirm Number"} ({parseFloat(Number(sliderVal).toFixed(4)).toLocaleString("nl-NL")})</span>
                      <Check className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col gap-3 pb-4">
                    {/* Instructions banner */}
                    {activeQuestion.correctOptionIndices && activeQuestion.correctOptionIndices.length > 1 && (
                      <div className="bg-indigo-50 dark:bg-indigo-950/30 text-indigo-800 dark:text-indigo-200 p-3 rounded-2xl border border-indigo-200/70 dark:border-indigo-500/30 text-xs font-bold flex items-center gap-2">
                        <Lightbulb className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
                        <span>{lang === "nl" ? "Multi-select: vink alle juiste opties aan en bevestig onderaan." : "Multi-select: pick all correct options and submit below."}</span>
                      </div>
                    )}
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {activeQuestion.options.map((option, idx) => {
                        const isMultiCorrect = activeQuestion.correctOptionIndices && activeQuestion.correctOptionIndices.length > 1;
                        const isSelected = selectedIndices.includes(idx);
                        
                        return (
                          <button
                            key={idx}
                            onClick={() => {
                              if (isMultiCorrect) {
                                handleToggleOptionSelection(idx);
                              } else {
                                handleSelectOption(idx);
                              }
                            }}
                            className={`w-full rounded-2xl text-white font-display text-lg font-extrabold flex items-center justify-between px-5 py-4 gap-4 border border-white/20 shadow-md hover:scale-[1.01] active:scale-[0.98] transition-transform cursor-pointer min-h-[68px] ${
                              optionColors[idx % optionColors.length]
                            } ${isSelected ? "ring-4 ring-white border-white scale-[1.015] shadow-xl" : ""}`}
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <span className="w-10 h-10 rounded-xl bg-black/15 flex items-center justify-center shrink-0">
                                <ShapeIcon idx={idx} className="w-6 h-6 fill-white" />
                              </span>
                              <span className="text-base font-bold text-left block max-w-full leading-snug truncate pr-1">
                                {option}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {isSelected && (
                                <div className="bg-white text-slate-900 w-6 h-6 rounded-full flex items-center justify-center shrink-0 font-black text-xs shadow-sm">
                                  ✓
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {activeQuestion.correctOptionIndices && activeQuestion.correctOptionIndices.length > 1 && (
                      <button
                        onClick={() => handleSubmitMultipleAnswers()}
                        disabled={selectedIndices.length === 0}
                        className="btn-shimmer w-full mt-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-display font-extrabold py-4 rounded-2xl border border-indigo-400/30 hover:scale-[1.01] active:scale-[0.98] shadow-lg shadow-indigo-600/25 transition-transform uppercase tracking-wider text-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 min-h-[52px]"
                      >
                        {lang === "nl" ? `Antwoord Insturen (${selectedIndices.length})` : `Submit Answer (${selectedIndices.length})`}
                      </button>
                    )}
                  </div>
                )
              ) : isCheatingBlocked ? (
                /* ANTI-CHEAT BLOCKED STATE - MODERN & CRISP */
                <div className="relative overflow-hidden flex-1 flex flex-col items-center justify-center text-center space-y-5 rounded-3xl p-8 bg-slate-900/95 border border-rose-500/30 shadow-2xl max-w-sm mx-auto w-full my-auto">
                  <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500" />
                  <div className="relative flex items-center justify-center">
                    <span
                      aria-hidden="true"
                      className="animate-error-radar absolute w-20 h-20 rounded-full border border-rose-500/50"
                    />
                    <div className="w-16 h-16 bg-gradient-to-tr from-rose-600 to-orange-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-rose-500/30 ring-4 ring-rose-500/15">
                      <Lock className="w-7 h-7 text-white" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-rose-400">
                      {lang === "nl" ? "Eerlijk spel" : "Fair play"}
                    </p>
                    <h3 className="text-2xl font-display font-extrabold text-white tracking-tight">
                      {lang === "nl" ? "Antwoord vergrendeld" : "Answer locked"}
                    </h3>
                    <p className="text-sm max-w-xs text-slate-300 leading-relaxed">
                      {lang === "nl"
                        ? "Je verliet het scherm of wisselde van tabblad. Je antwoord is voor deze ronde gepauzeerd."
                        : "You left the screen or switched tabs. Your answer is paused for this round."}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2 bg-rose-500/15 border border-rose-500/30 px-3.5 py-1.5 rounded-full text-rose-200 text-xs font-mono font-bold">
                    <span>{lang === "nl" ? "Waarschuwingen" : "Warnings"}</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] leading-none tabular-nums">
                      {cheatStrikes}
                    </span>
                  </div>
                </div>
              ) : (
                /* UPGRADED WAITING SCREEN AFTER ANSWER SUBMISSION */
                (() => {
                  const isLightWaitCard = ["summer", "winter"].includes(currentThemeName);
                  const waitTitleClass = isLightWaitCard ? "text-slate-900" : "text-white";
                  const waitSubClass = isLightWaitCard ? "text-slate-600" : "text-slate-300";
                  const waitMutedClass = isLightWaitCard ? "text-slate-500" : "text-slate-400";
                  const waitDividerClass = isLightWaitCard ? "border-slate-200/80" : "border-white/10";
                  const waitTrackClass = isLightWaitCard ? "bg-slate-200/80" : "bg-white/10";
                  const waitChipBg = isLightWaitCard
                    ? "bg-white/70 border-slate-200/80"
                    : "bg-white/5 border-white/10";

                  const waitingQuotes =
                    lang === "nl"
                      ? [
                          "Scherp geantwoord! Wachten op de rest...",
                          "Je zit in de game. Kijk naar het grote scherm!",
                          "Spannend... straks zie je of je goed zat.",
                        ]
                      : [
                          "Quick reflexes! Waiting for everyone else...",
                          "Locked in! Keep an eye on the big screen.",
                          "Hang tight... results are coming right up.",
                        ];
                  const quote = waitingQuotes[currentQuestionIdx % waitingQuotes.length];

                  return (
                    <motion.div
                      key="answered-waiting"
                      initial={{ opacity: 0, scale: 0.94, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                      className={`${activeTheme.cardBg} flex-1 flex flex-col items-center justify-between text-center rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden`}
                    >
                      {/* Subtle Top Confirmation Accent */}
                      <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500" />

                      {/* Main Confirmation Section */}
                      <div className="flex-1 flex flex-col items-center justify-center w-full space-y-5 py-4">
                        <div className="relative flex items-center justify-center">
                          <motion.div
                            initial={{ scale: 0.7, opacity: 0.75 }}
                            animate={{ scale: 1.75, opacity: 0 }}
                            transition={{ duration: 1.0, ease: "easeOut" }}
                            className="absolute inset-0 rounded-full border-2 border-emerald-400 pointer-events-none"
                          />
                          <motion.div
                            initial={{ scale: 0, rotate: -25 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ type: "spring", stiffness: 360, damping: 18 }}
                            className="w-20 h-20 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 relative z-10"
                          >
                            <Check className="w-10 h-10 stroke-[3]" />
                          </motion.div>
                        </div>

                        <div className="space-y-1.5 max-w-xs">
                          <h3 className={`text-2xl sm:text-3xl font-extrabold font-display tracking-tight ${waitTitleClass}`}>
                            {lang === "nl" ? "Antwoord ingediend!" : "Answer locked in!"}
                          </h3>
                          <p className={`text-sm font-medium leading-relaxed ${waitSubClass}`}>
                            {quote}
                          </p>
                        </div>

                        {/* Live Remaining Time Bar */}
                        <div className="w-full max-w-xs space-y-2 pt-1">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className={`inline-flex items-center gap-1.5 ${waitMutedClass}`}>
                              <Clock className="w-3.5 h-3.5" />
                              {lang === "nl" ? "Tijd resterend" : "Time remaining"}
                            </span>
                            <span className={`font-mono tabular-nums font-bold ${waitTitleClass}`}>
                              {secondsLeft}s
                            </span>
                          </div>
                          <div className={`w-full h-2.5 rounded-full overflow-hidden ${waitTrackClass}`}>
                            <div
                              className={`w-full h-full rounded-full origin-left transition-transform duration-200 ease-linear ${
                                progressPct > 50
                                  ? "bg-emerald-500"
                                  : progressPct > 20
                                  ? "bg-amber-400"
                                  : "bg-rose-500"
                              }`}
                              style={{ transform: `scaleX(${Math.max(0, Math.min(1, progressPct / 100))})` }}
                            />
                          </div>
                        </div>

                        {/* Real Live Stats Strip */}
                        <div className={`w-full max-w-xs grid grid-cols-3 divide-x ${waitDividerClass} border rounded-2xl py-3 ${waitChipBg}`}>
                          <div className="px-2 flex flex-col items-center">
                            <span className={`text-[10px] font-semibold uppercase tracking-wider ${waitMutedClass}`}>
                              {lang === "nl" ? "Score" : "Score"}
                            </span>
                            <span className={`font-mono tabular-nums text-sm sm:text-base font-extrabold mt-0.5 ${waitTitleClass}`}>
                              {self?.score ?? 0}
                            </span>
                          </div>
                          <div className="px-2 flex flex-col items-center">
                            <span className={`text-[10px] font-semibold uppercase tracking-wider ${waitMutedClass}`}>
                              {lang === "nl" ? "Streak" : "Streak"}
                            </span>
                            <span className={`font-mono tabular-nums text-sm sm:text-base font-extrabold mt-0.5 inline-flex items-center gap-0.5 ${
                              (self?.streak ?? 0) > 0 ? "text-amber-500" : waitTitleClass
                            }`}>
                              {(self?.streak ?? 0) > 0 && <Flame className="w-3.5 h-3.5 fill-amber-500" />}
                              {self?.streak ?? 0}
                            </span>
                          </div>
                          <div className="px-2 flex flex-col items-center">
                            <span className={`text-[10px] font-semibold uppercase tracking-wider ${waitMutedClass}`}>
                              {lang === "nl" ? "Vraag" : "Round"}
                            </span>
                            <span className={`font-mono tabular-nums text-sm sm:text-base font-extrabold mt-0.5 ${waitTitleClass}`}>
                              {currentQuestionIdx + 1}/{session?.totalQuestions || questions.length}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Bottom Player Identity & Subtle Waiting Status */}
                      <div className={`w-full pt-4 border-t ${waitDividerClass} flex items-center justify-between gap-3`}>
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={avatarUrl}
                            alt={displayName}
                            className="w-8 h-8 rounded-full object-cover bg-slate-800 border border-white/20 shrink-0"
                          />
                          <span className={`text-xs font-bold truncate ${waitTitleClass}`}>
                            {displayName}
                          </span>
                        </div>
                        <span className={`inline-flex items-center gap-1.5 text-xs font-medium shrink-0 ${waitMutedClass}`}>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-500" />
                          <span>{lang === "nl" ? "Even geduld..." : "Waiting..."}</span>
                        </span>
                      </div>
                    </motion.div>
                  );
                })()
              )}
            </motion.div>
          )}

          {/* QUESTION RESULT SCREEN: SHOW CORRECTNESS */}
          {session?.status === "show_answer" && activeQuestion && self && (
            <motion.div
              key="show_answer"
              initial={{ scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full py-6"
            >
              {activeQuestion.questionType === "wheel_spin" ? (
                /* LUCKY WHEEL RESULT DESIGN */
                <div className="relative overflow-hidden bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600 rounded-3xl p-8 text-white text-center space-y-5 shadow-2xl shadow-amber-600/25 border border-white/25">
                  <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-yellow-200 via-white to-yellow-200 opacity-75" />
                  <div className="relative flex items-center justify-center">
                    <span aria-hidden="true" className="animate-cinema-ring absolute w-24 h-24 rounded-full border-2 border-yellow-200/70" />
                    <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center mx-auto ring-4 ring-white/20 shadow-lg">
                      <Sparkles className="w-10 h-10 text-yellow-200" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-amber-100">
                      {lang === "nl" ? "Geluksrad" : "Lucky Wheel"}
                    </p>
                    <h2 className="text-3xl font-extrabold font-display tracking-tight">
                      {lang === "nl" ? "Gok Resultaat!" : "Spin Result!"}
                    </h2>
                    <p className="text-amber-50 font-medium text-sm">
                      {lang === "nl" ? "Jij landde op:" : "You landed on:"}{" "}
                      <span className="font-extrabold underline decoration-yellow-200/70 underline-offset-2">
                        {self.currentAnswerIndex !== null && self.currentAnswerIndex !== undefined && self.currentAnswerIndex >= 0
                          ? activeQuestion.options[self.currentAnswerIndex]
                          : lang === "nl" ? "Geen gok gedaan" : "No spin"}
                      </span>
                    </p>
                  </div>

                  <div className="bg-black/20 px-6 py-3.5 rounded-2xl border border-white/20 inline-flex flex-col items-center">
                    <span className="text-[10px] text-amber-100 uppercase font-mono font-bold tracking-[0.18em]">
                      {lang === "nl" ? "Scoreverandering" : "Score change"}
                    </span>
                    <span className="text-3xl font-mono font-extrabold text-white tabular-nums mt-0.5">
                      {getPointsEarnedForThisQuestion() >= 0 ? "+" : ""}{getPointsEarnedForThisQuestion().toLocaleString("nl-NL")} pt
                    </span>
                  </div>

                  <p className="text-xs text-amber-50/85 leading-relaxed max-w-xs mx-auto">
                    {lang === "nl"
                      ? "Spannende gokronde! Je score is direct bijgewerkt."
                      : "Exciting bonus spin! Your score has been updated."}
                  </p>
                </div>
              ) : checkIsCorrect(self.currentAnswerIndex, activeQuestion) ? (
                /* CORRECT ANSWER DESIGN */
                <div className="relative overflow-hidden bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 rounded-3xl p-8 text-white text-center space-y-5 shadow-2xl shadow-emerald-600/25 border border-white/25">
                  <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-emerald-200 via-white to-teal-200 opacity-80" />
                  <div className="relative flex items-center justify-center">
                    <span aria-hidden="true" className="animate-cinema-ring absolute w-24 h-24 rounded-full border-2 border-emerald-200/80" />
                    <div className="animate-cinema-slam w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center mx-auto ring-4 ring-white/25 shadow-lg">
                      <Check className="w-11 h-11 text-white stroke-[3]" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-100">
                      {lang === "nl" ? "Raak!" : "Spot on!"}
                    </p>
                    <h2 className="text-3xl font-extrabold font-display tracking-tight">
                      {lang === "nl" ? "Helemaal goed!" : "Correct answer!"}
                    </h2>
                    <p className="text-emerald-50/90 font-medium text-sm">
                      {lang === "nl" ? "Sterk werk! Jouw reflexen zitten scherp." : "Nice work! Sharp reflexes."}
                    </p>
                  </div>

                  <div className="bg-black/20 px-6 py-3.5 rounded-2xl border border-white/20 inline-flex flex-col items-center">
                    <span className="text-[10px] text-emerald-100 uppercase font-mono font-bold tracking-[0.18em]">
                      {lang === "nl" ? "Punten verdiend" : "Points earned"}
                    </span>
                    <span className="text-3xl font-mono font-extrabold text-white tabular-nums flex items-center gap-1.5 mt-0.5">
                      <Sparkles className="w-5 h-5 text-yellow-300" />
                      +{getPointsEarnedForThisQuestion().toLocaleString("nl-NL")} pt
                    </span>
                  </div>

                  {self.streak > 1 && (
                    <div>
                      <div className="bg-gradient-to-r from-orange-500 to-amber-500 py-1.5 px-4 border border-white/25 rounded-full inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-md">
                        <Flame className="w-4 h-4 text-yellow-200" />
                        {lang === "nl" ? `${self.streak}× Streak!` : `${self.streak}× Streak!`}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* INCORRECT / UNANSWERED DESIGN */
                <div className="relative overflow-hidden bg-gradient-to-br from-rose-500 via-red-500 to-rose-700 rounded-3xl p-8 text-white text-center space-y-5 shadow-2xl shadow-rose-600/25 border border-white/25">
                  <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-rose-200 via-white to-orange-200 opacity-75" />
                  <div className="relative flex items-center justify-center">
                    <div className="animate-error-shake w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center mx-auto ring-4 ring-white/20 shadow-lg">
                      <X className="w-11 h-11 text-white stroke-[3]" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-rose-100">
                      {self.currentAnswerIndex === null
                        ? lang === "nl" ? "Tijd is op" : "Time's up"
                        : lang === "nl" ? "Net naast" : "Missed it"}
                    </p>
                    <h2 className="text-3xl font-extrabold font-display tracking-tight">
                      {self.currentAnswerIndex === null
                        ? lang === "nl" ? "Te laat!" : "Too late!"
                        : lang === "nl" ? "Helaas, onjuist!" : "Not quite right!"}
                    </h2>
                    <p className="text-rose-50/90 text-sm leading-relaxed">
                      {lang === "nl" ? "Juiste antwoord:" : "Correct answer:"}{" "}
                      <span className="font-extrabold underline decoration-white/60 underline-offset-2">
                        {(activeQuestion.correctOptionIndices && activeQuestion.correctOptionIndices.length > 1)
                          ? activeQuestion.correctOptionIndices.map((idx) => activeQuestion.options[idx]).join(", ")
                          : activeQuestion.options[activeQuestion.correctOptionIndex ?? 0]}
                      </span>
                    </p>
                  </div>

                  <div className="bg-black/20 px-4 py-3 rounded-2xl border border-white/15 text-xs font-medium text-rose-50/90">
                    {lang === "nl"
                      ? "Volgende vraag nieuwe kans! Blijf scherp."
                      : "Next question is a fresh chance! Stay sharp."}
                  </div>
                </div>
              )}

              {/* Candidate current points indicator */}
              <div className="mt-4 bg-slate-900/95 text-white px-5 py-4 rounded-2xl border border-white/10 flex justify-between items-center shadow-xl w-full mx-auto">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center">
                    <Trophy className="w-4 h-4 text-amber-400" />
                  </div>
                  <span className="text-xs text-slate-300 font-bold uppercase tracking-wider">
                    {lang === "nl" ? "Jouw Totaalscore" : "Total Score"}
                  </span>
                </div>
                <span className="text-xl font-extrabold font-mono text-indigo-300 tabular-nums">
                  {self.score.toLocaleString("nl-NL")} pt
                </span>
              </div>

              <p className={`text-center text-xs mt-5 ${textMutedClass}`}>
                {lang === "nl"
                  ? "Kijk op het grote scherm van de host voor de scoreverdeling!"
                  : "Check the host's big screen for the score breakdown!"}
              </p>
            </motion.div>
          )}

          {/* INTER LEVEL WAITING BOARD */}
          {session?.status === "leaderboard" && self && (
            <motion.div
              key="leaderboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col justify-center space-y-4 max-w-md w-full mx-auto py-4 px-1"
            >
              <LeaderboardTop3Pixel
                resetToken={session.currentQuestionIndex}
                players={allPlayersSorted.slice(0, 3).map((player) => {
                  const parsed = parseNicknameAndAvatar(player.nickname || "");
                  return {
                    id: player.id,
                    displayName: parsed.displayName,
                    avatarUrl: parsed.avatarUrl,
                    isVerified: parsed.isVerified,
                    score: player.score,
                  };
                })}
                lang={lang}
                compact
                soundEnabled={false}
                questionNumber={session.currentQuestionIndex + 1}
                totalQuestions={session.totalQuestions}
                highlightPlayerId={self.id}
              />

              <div className="flex items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 rounded-2xl px-4 py-3">
                <div className="text-left min-w-0">
                  <p className="text-indigo-400 font-mono text-[10px] font-bold tracking-[0.18em] uppercase">
                    {lang === "nl"
                      ? playerRank !== null ? `Jouw plek: #${playerRank}` : "Jouw score"
                      : playerRank !== null ? `Your rank: #${playerRank}` : "Your score"}
                  </p>
                  <p className="text-2xl font-display font-extrabold tracking-tight tabular-nums text-white leading-tight">
                    {self.score.toLocaleString("nl-NL")} pt
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 bg-indigo-500/15 text-indigo-300 px-3 py-1.5 text-xs rounded-full border border-indigo-400/30 font-bold font-mono shrink-0">
                  <Flame className="w-3.5 h-3.5 text-orange-400" />
                  <span>{self.streak}</span>
                </div>
              </div>
            </motion.div>
          )}

          {/* FINAL RESULTS GRAPH/PODIUM CLIENT DISPLAY */}
          {session?.status === "ended" && self && (() => {
            const revealStage = session?.currentQuestionIndex ?? 0;

            // Check if this player's rank is officially revealed yet
            let isMyRankRevealed = false;
            if (playerRank !== null) {
              if (playerRank === 5 && revealStage >= 1) isMyRankRevealed = true;
              else if (playerRank === 4 && revealStage >= 2) isMyRankRevealed = true;
              else if (playerRank === 3 && revealStage >= 3) isMyRankRevealed = true;
              else if (playerRank === 2 && revealStage >= 4) isMyRankRevealed = true;
              else if (playerRank === 1 && revealStage >= 5) isMyRankRevealed = true;
              else if (playerRank > 5 && revealStage >= 5) isMyRankRevealed = true;
            }

            // 1. WHILE REVEAL IS IN PROGRESS (< 5): Keep all players in Live Reveal Arena so they can watch places 5, 4, 3, 2, 1 unfold!
            if (revealStage < 5) {
              return (
                <motion.div
                  key="ended-live-reveal-arena"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 flex flex-col space-y-4 max-w-md mx-auto py-4 px-3"
                >
                  <div className="text-center space-y-1.5">
                    <span className="bg-indigo-500/10 text-indigo-400 border-indigo-500/20 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border animate-pulse">
                      Live Finale Onthulling
                    </span>
                    <h1 className={`text-2xl font-display ${textTitleClass} leading-tight`}>
                      {isMyRankRevealed ? "Live Podium Ontknoping!" : "Op welke plaats sta jij?"}
                    </h1>
                    <p className={`text-xs ${textMutedClass}`}>
                      De host onthult nu live de plaatsen van 5 naar 1!
                    </p>
                  </div>

                  {/* Personal celebration callout if your rank has been revealed */}
                  {isMyRankRevealed && playerRank !== null && (
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className={`p-3.5 rounded-2xl border flex items-center gap-3 shadow-md ${
                        playerRank === 3
                          ? "bg-amber-500/15 border-amber-500/40 text-amber-200"
                          : playerRank === 2
                          ? "bg-slate-300/15 border-slate-300/40 text-slate-200"
                          : playerRank === 1
                          ? "bg-amber-400/20 border-amber-400/50 text-amber-300"
                          : "bg-indigo-500/15 border-indigo-500/40 text-indigo-200"
                      }`}
                    >
                      {playerRank === 1 ? (
                        <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                          <Trophy className="w-6 h-6 text-amber-300" />
                        </div>
                      ) : playerRank === 2 ? (
                        <div className="w-11 h-11 rounded-2xl bg-slate-300/20 border border-slate-300/40 flex items-center justify-center shrink-0">
                          <Medal className="w-6 h-6 text-slate-200" />
                        </div>
                      ) : playerRank === 3 ? (
                        <div className="w-11 h-11 rounded-2xl bg-amber-600/20 border border-amber-500/40 flex items-center justify-center shrink-0">
                          <Medal className="w-6 h-6 text-amber-400" />
                        </div>
                      ) : (
                        <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center shrink-0">
                          <Award className="w-6 h-6 text-indigo-300" />
                        </div>
                      )}
                      <div className="text-left min-w-0 flex-1">
                        <p className="font-extrabold text-white text-sm truncate">
                          {playerRank === 3
                            ? `Gefeliciteerd ${displayName}! Je staat op Brons!`
                            : playerRank === 2
                            ? `Geweldig ${displayName}! Je staat op Zilver!`
                            : playerRank === 1
                            ? `Fantastisch ${displayName}! Je bent de Winnaar!`
                            : `Goed gedaan ${displayName}! Je bent ${playerRank}e finalist!`}
                        </p>
                        <p className="text-[11px] opacity-90">
                          {playerRank === 3
                            ? "Kijk nu live mee naar wie er op plek 2 en 1 eindigen..."
                            : playerRank === 2
                            ? "Kijk nu live mee naar wie de 1e plaats pakt..."
                            : "Blijf kijken hoe de rest van het podium opengaat..."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowTrophyCeremony(true)}
                        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold text-white cursor-pointer transition-colors"
                      >
                        <Trophy className="w-3.5 h-3.5 text-amber-300" />
                        <span>Trofee</span>
                      </button>
                    </motion.div>
                  )}

                  {/* Real-time progression stats for the 5 spots */}
                  <div className="space-y-2.5 bg-slate-900/95 p-4 rounded-3xl border border-white/10 shadow-xl">
                    <div className="flex items-center justify-between px-1">
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest text-left">
                        Finale Standen
                      </p>
                      <span className="text-[10px] text-indigo-300 font-mono font-bold tabular-nums">
                        Stap {revealStage} van 5
                      </span>
                    </div>
                    
                    {[1, 2, 3, 4, 5].map((place) => {
                      let isPlaceRevealed = false;
                      if (place === 5 && revealStage >= 1) isPlaceRevealed = true;
                      if (place === 4 && revealStage >= 2) isPlaceRevealed = true;
                      if (place === 3 && revealStage >= 3) isPlaceRevealed = true;
                      if (place === 2 && revealStage >= 4) isPlaceRevealed = true;
                      if (place === 1 && revealStage >= 5) isPlaceRevealed = true;

                      const playerAtPlace = allPlayersSorted[place - 1];

                      if (isPlaceRevealed && playerAtPlace) {
                        const { displayName: pName, avatarUrl: pAvatar, isVerified: isPVerified } = parseNicknameAndAvatar(playerAtPlace.nickname || "");
                        const isYou = playerRank === place;
                        return (
                          <motion.div
                            key={`place-${place}`}
                            initial={{ x: -16, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            transition={{ type: "spring", stiffness: 320, damping: 26 }}
                            className={`flex items-center justify-between p-3 rounded-2xl border transition-colors ${
                              isYou
                                ? "bg-indigo-600/25 border-indigo-400/70 shadow-md ring-2 ring-indigo-400/30"
                                : place === 1
                                ? "bg-amber-500/12 border-amber-400/35"
                                : place === 2
                                ? "bg-slate-300/10 border-slate-300/30"
                                : place === 3
                                ? "bg-amber-600/12 border-amber-500/30"
                                : "bg-slate-800/50 border-white/10"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="relative shrink-0">
                                <img src={pAvatar} alt="avatar" className="w-9 h-9 rounded-full bg-slate-800 border border-white/15 object-cover" />
                                <span className={`absolute -top-1 -left-1 text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border ${
                                  place === 1 ? "bg-amber-400 border-amber-200 text-slate-950" : place === 2 ? "bg-slate-300 border-white text-slate-950" : place === 3 ? "bg-amber-700 border-amber-400 text-white" : "bg-indigo-600 border-white/70 text-white"
                                }`}>
                                  {place}
                                </span>
                              </div>
                              <div className="min-w-0 text-left">
                                <p className="font-bold text-slate-200 text-xs truncate flex items-center gap-1.5">
                                  <span className="text-white truncate">{pName.replace(/[:|~]/g, "")}</span>
                                  {isPVerified && (
                                    <span className="inline-flex items-center justify-center bg-blue-500 text-white rounded-full w-3.5 h-3.5 text-[7px] font-black shrink-0 shadow-sm">
                                      ✓
                                    </span>
                                  )}
                                  {isYou && (
                                    <span className="bg-indigo-500 text-white text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-full shrink-0">Jij</span>
                                  )}
                                </p>
                                <p className="text-[10px] text-slate-400 flex items-center gap-1">
                                  {place === 1 ? (
                                    <><Trophy className="w-3 h-3 text-amber-400 inline" /> Winnaar (Goud)</>
                                  ) : place === 2 ? (
                                    <><Medal className="w-3 h-3 text-slate-300 inline" /> 2e Plaats (Zilver)</>
                                  ) : place === 3 ? (
                                    <><Medal className="w-3 h-3 text-amber-500 inline" /> 3e Plaats (Brons)</>
                                  ) : (
                                    <><Award className="w-3 h-3 text-indigo-400 inline" /> Finalist</>
                                  )}
                                </p>
                              </div>
                            </div>
                            <span className="font-mono text-xs font-extrabold text-indigo-300 tabular-nums shrink-0">
                              {playerAtPlace.score.toLocaleString("nl-NL")} pt
                            </span>
                          </motion.div>
                        );
                      } else {
                        return (
                          <div
                            key={`place-${place}`}
                            className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/35 border border-white/5 opacity-60"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-9 h-9 rounded-full bg-slate-900 border border-white/5 flex items-center justify-center text-slate-500 text-xs shrink-0">
                                <Lock className="w-3.5 h-3.5" />
                              </div>
                              <div className="text-left">
                                <p className="text-xs font-bold text-slate-400">
                                  {place === 1 ? "1e Plaats (Goud)" : place === 2 ? "2e Plaats (Zilver)" : place === 3 ? "3e Plaats (Brons)" : `${place}e Plaats`}
                                </p>
                                <p className="text-[10px] text-slate-500">Wordt zo onthuld...</p>
                              </div>
                            </div>
                            <span className="font-mono text-xs font-bold text-slate-600">??? pt</span>
                          </div>
                        );
                      }
                    })}
                  </div>

                  <div className="bg-slate-900/95 text-slate-300 rounded-2xl p-3.5 flex items-center justify-center gap-3 border border-white/10">
                    <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
                    <span className="font-bold text-xs uppercase tracking-widest font-mono text-white">
                      Host onthult live...
                    </span>
                  </div>
                </motion.div>
              );
            }

            // 2. GRAND FINALE: ALL REVEAL STAGES COMPLETE (revealStage >= 5)
            // Displays both the individual achievement card AND the complete Top 3 podium so everyone (including 3rd place) clearly sees 1st and 2nd place!
            const firstPlace = allPlayersSorted[0];
            const secondPlace = allPlayersSorted[1];
            const thirdPlace = allPlayersSorted[2];
            const fourthPlace = allPlayersSorted[3];
            const fifthPlace = allPlayersSorted[4];

            return (
              <motion.div
                key="ended-grand-finale"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 280, damping: 24 }}
                className="flex-1 flex flex-col space-y-4 max-w-md mx-auto w-full py-4 px-3"
              >
                {/* Personal Achievement Header Banner */}
                {playerRank === 1 && (
                  <div className="relative overflow-hidden bg-gradient-to-br from-amber-500/25 via-yellow-500/10 to-slate-900/90 border border-amber-400/50 rounded-3xl p-5 text-center space-y-2 shadow-xl">
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500" />
                    <div className="flex items-center justify-center gap-2">
                      <Trophy className="w-5 h-5 text-amber-300" />
                      <span className="text-amber-300 text-[11px] font-bold uppercase tracking-[0.18em] font-mono">
                        Eerste Plaats · Winnaar
                      </span>
                      <Sparkles className="w-4 h-4 text-amber-200" />
                    </div>
                    <h1 className="text-2xl font-display font-extrabold text-white tracking-tight leading-tight">
                      Gefeliciteerd {displayName}!
                    </h1>
                    <p className="text-xs text-amber-100/85">
                      Absolute winnaar van de quiz met{" "}
                      <strong className="text-amber-300 font-mono tabular-nums">{self.score.toLocaleString("nl-NL")} pt</strong>!
                    </p>
                  </div>
                )}

                {playerRank === 2 && (
                  <div className="relative overflow-hidden bg-gradient-to-br from-slate-300/20 via-slate-400/10 to-slate-900/90 border border-slate-300/45 rounded-3xl p-5 text-center space-y-2 shadow-xl">
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-slate-200 via-white to-slate-400" />
                    <div className="flex items-center justify-center gap-2">
                      <Medal className="w-5 h-5 text-slate-200" />
                      <span className="text-slate-200 text-[11px] font-bold uppercase tracking-[0.18em] font-mono">
                        Tweede Plaats · Zilver
                      </span>
                    </div>
                    <h1 className="text-2xl font-display font-extrabold text-white tracking-tight leading-tight">
                      Super gepresteerd {displayName}!
                    </h1>
                    <p className="text-xs text-slate-200/85">
                      Fantastische 2e plaats op het podium met{" "}
                      <strong className="text-white font-mono tabular-nums">{self.score.toLocaleString("nl-NL")} pt</strong>!
                    </p>
                  </div>
                )}

                {playerRank === 3 && (
                  <div className="relative overflow-hidden bg-gradient-to-br from-amber-600/25 via-orange-700/10 to-slate-900/90 border border-amber-500/45 rounded-3xl p-5 text-center space-y-2 shadow-xl">
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 via-orange-300 to-amber-700" />
                    <div className="flex items-center justify-center gap-2">
                      <Medal className="w-5 h-5 text-amber-400" />
                      <span className="text-amber-300 text-[11px] font-bold uppercase tracking-[0.18em] font-mono">
                        Derde Plaats · Brons
                      </span>
                    </div>
                    <h1 className="text-2xl font-display font-extrabold text-white tracking-tight leading-tight">
                      Mooi gedaan {displayName}!
                    </h1>
                    <p className="text-xs text-amber-100/85">
                      Je eindigt op een eervolle 3e plaats met{" "}
                      <strong className="text-amber-300 font-mono tabular-nums">{self.score.toLocaleString("nl-NL")} pt</strong>!
                    </p>
                  </div>
                )}

                {playerRank !== null && playerRank > 3 && (
                  <div className="relative overflow-hidden bg-slate-900/95 border border-indigo-400/35 rounded-3xl p-5 text-center space-y-2 shadow-xl">
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-400 to-sky-400" />
                    <div className="flex items-center justify-center gap-2">
                      <Award className="w-5 h-5 text-indigo-400" />
                      <span className="text-indigo-300 text-[11px] font-bold uppercase tracking-[0.18em] font-mono">
                        {playerRank <= 5 ? "Top Finalist" : "Quiz Volbracht"}
                      </span>
                    </div>
                    <h1 className="text-2xl font-display font-extrabold text-white tracking-tight leading-tight">
                      {playerRank}e Plaats
                    </h1>
                    <p className="text-xs text-slate-300">
                      Goed gespeeld {displayName}! Je eindigt als {playerRank}e van {allPlayersSorted.length} spelers met{" "}
                      <strong className="text-indigo-300 font-mono tabular-nums">{self.score.toLocaleString("nl-NL")} pt</strong>.
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {playerRank !== null && (
                    <button
                      type="button"
                      onClick={() => setShowTrophyCeremony(true)}
                      className={`w-full py-3 px-4 rounded-2xl border font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98] shadow-md ${
                        playerRank === 1
                          ? "bg-amber-400 hover:bg-amber-300 border-amber-200 text-slate-950"
                          : playerRank === 2
                          ? "bg-slate-200 hover:bg-white border-white text-slate-950"
                          : playerRank === 3
                          ? "bg-amber-600 hover:bg-amber-500 border-amber-300 text-white"
                          : "bg-indigo-600 hover:bg-indigo-500 border-indigo-400/60 text-white"
                      }`}
                    >
                      <Trophy className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {lang === "nl" ? "Bekijk mijn trofee" : "View my trophy"}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setRecapData(loadRecap(sessionId, playerUid));
                      setShowRecap(true);
                    }}
                    className={`w-full py-3 px-4 rounded-2xl border border-emerald-300/60 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98] shadow-md ${
                      playerRank === null ? "sm:col-span-2" : ""
                    }`}
                  >
                    <BarChart3 className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {lang === "nl" ? "Mijn Quiz Recap" : "My Quiz Recap"}
                    </span>
                  </button>
                </div>

                {/* Tab Navigation for Player */}
                <div className="flex p-1 rounded-2xl bg-slate-900/90 border border-white/10 max-w-xs mx-auto w-full gap-1">
                  <button
                    onClick={() => setPlayerEndTab("podium")}
                    className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                      playerEndTab === "podium"
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5 text-amber-300" /> Podium
                  </button>
                  <button
                    onClick={() => setPlayerEndTab("ranking")}
                    className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                      playerEndTab === "ranking"
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <ListOrdered className="w-3.5 h-3.5 text-indigo-300" /> Ranglijst ({allPlayersSorted.length})
                  </button>
                </div>

                {playerEndTab === "podium" ? (
                  <>
                    {/* THE COMPLETE PODIUM (TOP 3) - ALWAYS VISIBLE TO ALL PLAYERS */}
                <div className="bg-slate-900/95 p-4 rounded-3xl border border-white/10 shadow-xl">
                  <div className="flex items-center justify-between mb-3 px-1">
                    <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                      <Trophy className="w-4 h-4 text-amber-400" /> Het Officiële Podium
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono font-bold">Top 3</span>
                  </div>

                  <div className="flex items-end justify-center gap-2 pt-2 pb-1">
                    {/* 2nd Place Column (Left) */}
                    <div className="flex-1 flex flex-col items-center">
                      {secondPlace ? (() => {
                        const { displayName: sName, avatarUrl: sAvatar, isVerified: sVer } = parseNicknameAndAvatar(secondPlace.nickname || "");
                        const isYou = playerRank === 2;
                        return (
                          <>
                            <div className="relative mb-2 flex flex-col items-center">
                              <img src={sAvatar} alt="2nd" className={`w-11 h-11 rounded-full bg-slate-800 border-2 object-cover ${isYou ? "border-indigo-400 ring-2 ring-indigo-400" : "border-slate-300"}`} />
                              <span className="absolute -top-1.5 -left-1.5 bg-slate-300 text-slate-950 font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center border border-white">
                                2
                              </span>
                              {isYou && (
                                <span className="mt-1 bg-indigo-500 text-white text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-full">Jij</span>
                              )}
                            </div>
                            <p className="text-[11px] font-bold text-slate-200 truncate w-20 text-center flex items-center justify-center gap-1">
                              <span className="truncate">{sName.replace(/[:|~]/g, "")}</span>
                              {sVer && <span className="text-blue-400 text-[8px]">✓</span>}
                            </p>
                            <span className="text-[10px] font-mono font-extrabold text-slate-300 mb-1.5 tabular-nums">{secondPlace.score.toLocaleString("nl-NL")} pt</span>
                            <div className="w-full h-24 rounded-t-2xl bg-gradient-to-b from-slate-300 to-slate-500 border-t-2 border-white/60 flex flex-col items-center justify-center text-slate-950 shadow-md">
                              <span className="font-mono text-2xl font-black">2</span>
                              <span className="text-[9px] font-black uppercase tracking-wider">Zilver</span>
                            </div>
                          </>
                        );
                      })() : (
                        <div className="w-full h-24 rounded-t-2xl bg-slate-800/40 border-t border-white/10 flex items-center justify-center text-slate-600 text-xs">
                          -
                        </div>
                      )}
                    </div>

                    {/* 1st Place Column (Center, Taller) */}
                    <div className="flex-1 flex flex-col items-center">
                      {firstPlace ? (() => {
                        const { displayName: fName, avatarUrl: fAvatar, isVerified: fVer } = parseNicknameAndAvatar(firstPlace.nickname || "");
                        const isYou = playerRank === 1;
                        return (
                          <>
                            <Crown className="w-5 h-5 text-amber-300 mb-1" />
                            <div className="relative mb-2 flex flex-col items-center">
                              <img src={fAvatar} alt="1st" className={`w-13 h-13 rounded-full bg-slate-800 border-2 object-cover ${isYou ? "border-indigo-400 ring-2 ring-indigo-400" : "border-amber-300"}`} />
                              <span className="absolute -top-1.5 -left-1.5 bg-amber-400 text-slate-950 font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center border border-white">
                                1
                              </span>
                              {isYou && (
                                <span className="mt-1 bg-indigo-500 text-white text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-full">Jij</span>
                              )}
                            </div>
                            <p className="text-xs font-extrabold text-amber-200 truncate w-22 text-center flex items-center justify-center gap-1">
                              <span className="truncate">{fName.replace(/[:|~]/g, "")}</span>
                              {fVer && <span className="text-blue-400 text-[8px]">✓</span>}
                            </p>
                            <span className="text-[10px] font-mono font-extrabold text-amber-300 mb-1.5 tabular-nums">{firstPlace.score.toLocaleString("nl-NL")} pt</span>
                            <div className="w-full h-32 rounded-t-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 border-t-2 border-yellow-100 flex flex-col items-center justify-center text-slate-950 shadow-lg">
                              <span className="font-mono text-3xl font-black">1</span>
                              <span className="text-[9px] font-black uppercase tracking-wider">Winnaar</span>
                            </div>
                          </>
                        );
                      })() : (
                        <div className="w-full h-32 rounded-t-2xl bg-slate-800/40 border-t border-white/10 flex items-center justify-center text-slate-600 text-xs">
                          -
                        </div>
                      )}
                    </div>

                    {/* 3rd Place Column (Right) */}
                    <div className="flex-1 flex flex-col items-center">
                      {thirdPlace ? (() => {
                        const { displayName: tName, avatarUrl: tAvatar, isVerified: tVer } = parseNicknameAndAvatar(thirdPlace.nickname || "");
                        const isYou = playerRank === 3;
                        return (
                          <>
                            <div className="relative mb-2 flex flex-col items-center">
                              <img src={tAvatar} alt="3rd" className={`w-10 h-10 rounded-full bg-slate-800 border-2 object-cover ${isYou ? "border-indigo-400 ring-2 ring-indigo-400" : "border-amber-600"}`} />
                              <span className="absolute -top-1.5 -left-1.5 bg-amber-700 text-white font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center border border-white">
                                3
                              </span>
                              {isYou && (
                                <span className="mt-1 bg-indigo-500 text-white text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-full">Jij</span>
                              )}
                            </div>
                            <p className="text-[11px] font-bold text-slate-300 truncate w-20 text-center flex items-center justify-center gap-1">
                              <span className="truncate">{tName.replace(/[:|~]/g, "")}</span>
                              {tVer && <span className="text-blue-400 text-[8px]">✓</span>}
                            </p>
                            <span className="text-[10px] font-mono font-extrabold text-amber-400 mb-1.5 tabular-nums">{thirdPlace.score.toLocaleString("nl-NL")} pt</span>
                            <div className="w-full h-20 rounded-t-xl bg-linear-to-b from-amber-600 to-amber-800 border-t-2 border-amber-400 flex flex-col items-center justify-center text-white shadow-md">
                              <span className="font-mono text-xl font-black">3</span>
                              <span className="text-[8px] font-black uppercase tracking-wider">Brons</span>
                            </div>
                          </>
                        );
                      })() : (
                        <div className="w-full h-20 rounded-t-xl bg-slate-800/40 border-t-2 border-slate-700 flex items-center justify-center text-slate-600 text-xs">
                          -
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Finalists Row (4th & 5th) */}
                {(fourthPlace || fifthPlace) && (
                  <div className="grid grid-cols-2 gap-2">
                    {fourthPlace && (() => {
                      const { displayName: foName, avatarUrl: foAvatar } = parseNicknameAndAvatar(fourthPlace.nickname || "");
                      const isYou = playerRank === 4;
                      return (
                        <div className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                          isYou ? "bg-indigo-600/30 border-indigo-500" : "bg-slate-900/50 border-slate-800"
                        }`}>
                          <img src={foAvatar} alt="4th" className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700" />
                          <div className="min-w-0 text-left">
                            <p className="text-[11px] font-bold text-slate-300 truncate">
                              4. {foName.replace(/[:|~]/g, "")} {isYou && <span className="text-indigo-400">(Jij)</span>}
                            </p>
                            <p className="text-[9px] font-mono text-indigo-400 font-bold">{fourthPlace.score} pt</p>
                          </div>
                        </div>
                      );
                    })()}

                    {fifthPlace && (() => {
                      const { displayName: fiName, avatarUrl: fiAvatar } = parseNicknameAndAvatar(fifthPlace.nickname || "");
                      const isYou = playerRank === 5;
                      return (
                        <div className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                          isYou ? "bg-indigo-600/30 border-indigo-500" : "bg-slate-900/50 border-slate-800"
                        }`}>
                          <img src={fiAvatar} alt="5th" className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700" />
                          <div className="min-w-0 text-left">
                            <p className="text-[11px] font-bold text-slate-300 truncate">
                              5. {fiName.replace(/[:|~]/g, "")} {isYou && <span className="text-indigo-400">(Jij)</span>}
                            </p>
                            <p className="text-[9px] font-mono text-indigo-400 font-bold">{fifthPlace.score} pt</p>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Bedankt voor het meespelen Slotvideo */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 }}
                  className="bg-slate-900/70 dark:bg-slate-950/70 p-4 rounded-2xl border border-indigo-500/30 shadow-xl overflow-hidden space-y-2.5"
                >
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-bold text-indigo-300 uppercase tracking-widest flex items-center gap-1.5 font-mono">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Bedankt voor het meespelen!
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">Slotboodschap</span>
                  </div>
                  <div className="relative rounded-xl overflow-hidden bg-black aspect-video border border-slate-800 flex items-center justify-center shadow-inner">
                    <video
                      ref={playerOutroVideoRef}
                      src="/uploads/IMG_6220.MP4"
                      playsInline
                      autoPlay
                      disablePictureInPicture
                      onPause={(e) => {
                        const v = e.currentTarget;
                        if (!v.ended) {
                          v.play().catch(() => {});
                        }
                      }}
                      className="w-full h-full object-contain pointer-events-none select-none"
                    >
                      <source src="/uploads/IMG_6220.MP4" type="video/mp4" />
                      <source src="/uploads/IMG_6220.mp4" type="video/mp4" />
                      Jouw browser ondersteunt deze video niet.
                    </video>
                  </div>
                  <div className="flex items-center justify-between px-1 text-xs text-slate-400">
                    <button
                      type="button"
                      onClick={() => {
                        if (playerOutroVideoRef.current) {
                          const nextMuted = !playerOutroVideoRef.current.muted;
                          playerOutroVideoRef.current.muted = nextMuted;
                          setIsPlayerOutroMuted(nextMuted);
                        }
                      }}
                      className="flex items-center gap-1.5 bg-slate-800/90 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-full border border-slate-700 cursor-pointer transition font-medium text-xs shadow-sm"
                    >
                      {isPlayerOutroMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
                      <span>{isPlayerOutroMuted ? "Geluid aanzetten" : "Geluid dempen"}</span>
                    </button>
                    <span className="text-[11px] text-slate-400 font-mono">
                      Speelt automatisch af
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 text-center font-medium">
                    Bedankt voor het spelen van de quiz!
                  </p>
                </motion.div>
              </>
            ) : (
              /* FULL RANKING OVERVIEW FOR PLAYER */
              <div className="bg-slate-900/70 dark:bg-slate-950/70 p-4 rounded-2xl border border-slate-800 shadow-xl space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <ListOrdered className="w-4 h-4 text-indigo-400" /> Alle Deelnemers
                    </h3>
                    <p className="text-[10px] text-slate-400">Overzicht van de volledige eindstand</p>
                  </div>
                  <span className="text-[10px] font-mono bg-indigo-950/60 text-indigo-300 px-2.5 py-1 rounded-full border border-indigo-800 font-bold">
                    {allPlayersSorted.length} Spelers
                  </span>
                </div>

                {/* Search box if there are more than 5 players */}
                {allPlayersSorted.length > 5 && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Zoek een speler..."
                      value={playerRankingSearch}
                      onChange={(e) => setPlayerRankingSearch(e.target.value)}
                      className="w-full bg-slate-800/80 text-white text-xs pl-8 pr-3 py-2 rounded-xl border border-slate-700/60 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                )}

                {/* Scrollable list of all players */}
                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                  {allPlayersSorted
                    .filter((p) => {
                      if (!playerRankingSearch.trim()) return true;
                      const { displayName: pName } = parseNicknameAndAvatar(p.nickname || "");
                      return pName.toLowerCase().includes(playerRankingSearch.toLowerCase().trim());
                    })
                    .map((p) => {
                      const rank = allPlayersSorted.findIndex(item => item.id === p.id) + 1;
                      const { displayName: pName, avatarUrl: pAvatar, isVerified: pVer } = parseNicknameAndAvatar(p.nickname || "");
                      const isSelf = p.id === playerUid || pName === displayName;
                      return (
                        <div
                          key={p.id}
                          className={`flex items-center justify-between p-2.5 rounded-xl border transition ${
                            isSelf
                              ? "bg-indigo-600/25 border-indigo-500 shadow-xs"
                              : rank === 1
                              ? "bg-amber-500/10 border-amber-500/30"
                              : rank === 2
                              ? "bg-slate-300/10 border-slate-400/30"
                              : rank === 3
                              ? "bg-amber-700/10 border-amber-700/30"
                              : "bg-slate-800/50 border-slate-800"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className={`w-6 h-6 rounded-full font-mono font-black text-[10px] flex items-center justify-center shrink-0 ${
                              rank === 1
                                ? "bg-amber-500 text-slate-950 font-black"
                                : rank === 2
                                ? "bg-slate-300 text-slate-950 font-black"
                                : rank === 3
                                ? "bg-amber-700 text-white font-black"
                                : "bg-slate-800 text-slate-400"
                            }`}>
                              {rank}
                            </div>
                            <img src={pAvatar} alt="avatar" className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 shrink-0" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1">
                                <p className={`text-xs font-bold truncate ${isSelf ? "text-indigo-300 font-extrabold" : "text-slate-200"}`}>
                                  {pName.replace(/[:|~]/g, "")}
                                </p>
                                {isSelf && (
                                  <span className="bg-indigo-500 text-white text-[9px] font-extrabold px-1.5 py-0.2 rounded-full shrink-0">
                                    Jij
                                  </span>
                                )}
                                {pVer && (
                                  <span className="text-blue-400 text-[10px] shrink-0">✓</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0 pl-2">
                            <span className={`font-mono font-bold text-xs ${
                              rank === 1 ? "text-amber-400" : isSelf ? "text-indigo-300" : "text-slate-300"
                            }`}>
                              {p.score} pt
                            </span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Action button */}
                <button
                  onClick={onExit}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3.5 rounded-xl font-bold tracking-wide transition cursor-pointer shadow-md text-sm uppercase flex items-center justify-center gap-2 mt-2"
                >
                  <span>Klaar en Sluiten</span>
                </button>
              </motion.div>
            );
          })()}
        </AnimatePresence>
      )}
    </div>
  );
}
