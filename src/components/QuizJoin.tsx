import React, { useState, useEffect, useCallback } from "react";
import { supabase } from "../supabase";
import { ArrowLeft, HelpCircle, Loader2, Play, RefreshCw, Sparkles, Sliders, Palette, Dices, ClipboardPaste, Settings2, Shuffle, Check, Gamepad2, Delete, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import confetti from "../lib/pixelConfetti";
import {
  AVATAR_BASES,
  AVATAR_HATS,
  AVATAR_ACCESSORIES,
  AVATAR_GRADIENTS,
  AVATAR_PRESETS,
  AvatarPreset,
  getRandomFunNickname,
  parseNicknameAndAvatar,
  getAvatarUrl,
  parseQuizTitle,
  DICEBEAR_STYLES,
  DICEBEAR_BACKGROUNDS,
  DICEBEAR_POPULAR_SEEDS,
  getDiceBearAvatarUrl,
  getRandomDiceBearConfig
} from "../avatarUtils";
import { translations } from "../translations";
import { sfx } from "../soundManager";
import ErrorScreen, { ErrorScreenVariant } from "./ErrorScreen";
import JoinCinematic from "./JoinCinematic";
import KahotiLogo from "./KahotiLogo";
import SeniorTutorial from "./SeniorTutorial";


// Fun Dutch character personality tags to make customization incredibly delightful!
export const BASE_DESCRIPTIONS: Record<string, string> = {
  earth: "De Wereldreiziger: Heeft overal fans! 🗺️",
  robot: "De Robot Professor: Weet alles sneller! 🤖",
  ghost: "De Spookachtige Schitteraar: Zweeft door de vragen! 👻",
  alien: "De Ruimtevaarder: Kennis uit andere dimensies! 👽",
  cat: "De Chille Huiskat: Altijd scherp, nooit gestrest! 🐱",
  lion: "De Dappere Koning: Brult bij elk goed antwoord! 🦁",
  unicorn: "De Magische Eenhoorn: Gelooft in wonderen! 🦄",
  star: "De Quiz Ster: Schijnt feller dan de rest! ⭐",
  heart: "De Gulle Gever: Verspreidt geluk in de lobby! 💖",
  dino: "De Oeroude Wijze: Heeft miljoenen jaren ervaring! 🦖",
  dragon: "De Vurige Strijder: Blaast de competitie weg! 🐲",
  panda: "De Grote Knuffel: Zachtaardig maar oersterk! 🐼",
  poop: "De Grappige Geluksbrenger: Altijd gieren en brullen! 💩",
  monkey: "De Snelle Slingeraar: Plukt alle punten direct weg! 🐵",
  penguin: "De Chille Pinguïn: Houdt het hoofd altijd ijskoud! 🐧",
  pizza: "De Smaakvolle Denker: Puntje voor puntje het slimst! 🍕",
  donut: "De Cirkel van Wijsheid: Geen gaten in de kennis! 🍩",
  cookie: "De Slimme Koper: Brokkelt nooit onder druk! 🍪",
  avocado: "De Gezonde Rivaal: Boordevol superfood energie! 🥑",
  soccer: "De Teamspeler: Scoort altijd in de 90e minuut! ⚽",
  moneybag: "De Jackpot Winnaar: Speelt puur voor de buit! 💰",
  lightning: "De Flitsende Denker: Reageert sneller dan het licht! ⚡",
  hamburger: "De Snack-Kampioen: Eet quizvragen als ontbijt! 🍔",
  rose: "De Elegante Bloesem: Prachtige stijl, vlijmscherpe geest! 🌹",
  turtle: "De Rustige Strategist: Langzaam maar zeker naar de top! 🐢",
  cheese: "De Ware Kaasbaas: Goudgeel en altijd de slimste! 🧀",
  fox: "De Slimme Vos: Vlijmscherp en altijd de concurrentie te slim af! 🦊",
  bear: "De Knuffelbeer: Zacht van buiten, oersterk in scores! 🐻",
  bunny: "De Turbo Haas: Sneller op de knop dan wie dan ook! 🐰",
  tiger: "De Quiz Tijger: Klauwt zich direct naar plek 1! 🐯",
  dog: "De Trouwe Vriend: Laat nooit een vraag onbeantwoord! 🐶",
  wolf: "De Alfa Wolf: Leidt de roedel met scherpe intelligentie! 🐺",
  koala: "De Relaxte Koala: Rustig, vriendelijk en super slim! 🐨",
  frog: "De Wonder Kikker: Springt vrolijk over elke hindernis! 🐸",
  octopus: "Het Meesterbrein: Acht tentakels om tegelijk te antwoorden! 🐙",
  dolphin: "De Speelse Dolfijn: Zwemt moeiteloos door alle quizzen! 🐬",
  shark: "De Vlijmscherpe Haai: Ruikt direct de juiste antwoorden! 🦈",
  owl: "De Wijze Uil: Ziet alles en weet altijd raad! 🦉",
  butterfly: "De Fladderende Schoonheid: Brengt vrolijkheid in de game! 🦋",
  bee: "De Bezige Bij: Altijd hard aan het werk voor punten! 🐝",
  flamingo: "De Elegante Flamingo: Staat stevig op één poot aan de top! 🦩",
  hedgehog: "De Slimme Egel: Scherp van geest en altijd beschermd! 🦔",
  giraffe: "De Hoge Uitkijk: Ziet de overwinning al van ver aankomen! 🦒",
  duck: "De Snelle Woerd: Altijd in zijn element op het water! 🦆",
  crab: "De Zijwaartse Strateeg: Pakt alle punten razendsnel mee! 🦀",
  peacock: "De Trotse Pauw: Schittert met een prachtige score! 🦚",
  fries: "De Knapperige Snack: Altijd goudbruin en onweerstaanbaar! 🍟",
  taco: "De Pittige Taco: Gevuld met knapperige kennis! 🌮",
  popcorn: "De Popcorn Koning: Popt direct naar de nummer 1 positie! 🍿",
  icecream: "Het Koele IJsje: Smelt nooit onder spanning! 🍦",
  watermelon: "De Frisse Schijf: Vol verfrissende ideeën! 🍉",
  strawberry: "De Zoete Aardbei: Altijd een feestje in de lobby! 🍓",
  chocolate: "De Pure Genieter: Geeft instant hersenenergie! 🍫",
  pancake: "De Gestreken Flens: Stapelt de punten torenhoog op! 🥞",
  sushi: "De Rol Meester: Perfect gerold en vlijmscherp van smaak! 🍣",
  pretzel: "De Gouden Knoop: Geen enkele vraag brengt hem in de knoop! 🥨",
  cupcake: "Het Zoete Gebakje: Versierd met gouden sterren! 🧁",
  hotdog: "De Snelle Snack: Gaat erin als koek! 🌭",
  pineapple: "De Tropische Koning: Draagt altijd een gouden kroontje! 🍍",
  croissant: "De Franse Meester: Flinterdunne laagjes vol wijsheid! 🥐",
  gamepad: "De Hardcore Gamer: Kent alle cheatcodes van het leven! 🎮",
  joystick: "De Retro Legende: Maximale controle over elke ronde! 🕹️",
  basketball: "De Dunk Koning: Raakt elk antwoord loepzuiver! 🏀",
  tennis: "De Acespecialist: Slaat elke moeilijke vraag terug! 🎾",
  skateboard: "De Coole Skater: Doet een kickflip naar plek 1! 🛹",
  racecar: "De Flitsende Coureur: Raast met topsnelheid over de finish! 🏎️",
  rocket: "De Kosmische Astronaut: Schiet naar ongekende hoogtes! 🚀",
  trophy_base: "De Geboren Kampioen: Schittert met puur goud! 🏆",
  boxing: "De Knock-out Specialist: Slaat de concurrentie knock-out! 🥊",
  target: "De Scherpschutter: Schiet altijd pal in de roos! 🎯",
  dice_base: "Het Gelukskind: Gooit altijd een dubbele zes! 🎲",
  guitar: "De Rockster: Speelt de sterren van de hemel! 🎸",
  ufo: "Het Buitenaardse Wonder: Kennis uit verre melkwegstelsels! 🛸",
  fire_base: "Het Vuurvlammetje: Brandt van verlangen om te winnen! 🔥",
  diamond_base: "Het Fonkelende Juweel: Keihard en onverwoestbaar slim! 💎",
  crystal_ball: "De Waarzegger: Weet de antwoorden al voor ze gesteld zijn! 🔮",
  rainbow: "De Kleurenpracht: Brengt zonneschijn na elke regenronde! 🌈",
  clover: "Het Klavertje Vier: Heeft altijd het geluk aan zijn zijde! 🍀",
  crown_base: "De Hoogheid: Regeert met wijsheid over het scorebord! 👑",
  boom: "De Dynamiet Knal: Explodeert van pure quizkennis! 💥",
  sun: "Het Zonnetje: Verlicht de hele spelerslijst! ☀️",
  moon: "De Nachtbraker: Ziet alles in het donker! 🌙",
  palette: "De Kunstenaar: Kleurt het spelveld met prachtige scores! 🎨",
  wand_base: "De Tovenaar: Tovert het ene na het andere goede antwoord tevoorschijn! 🪄",
  pumpkin: "Het Griezel Genie: Laat de tegenstanders bibberen! 🎃",
  skull: "De Onverschrokkene: nergens bang voor in de arena! 💀",
  pixel_monster: "Het 8-Bit Mysterie: Speelt het hele spel uit! 👾",
};

interface QuizJoinProps {
  lang?: "nl" | "en";
  initialCode?: string;
  onJoined: (sessionId: string, nickname: string) => void;
  onBack: () => void;
}

export default function QuizJoin({ lang = "nl", initialCode = "", onJoined, onBack }: QuizJoinProps) {
  const t = translations[lang];
  const [code, setCode] = useState(initialCode);
  const [nickname, setNickname] = useState("");
  const [step, setStep] = useState<"code" | "nickname">("code");
  const [showTutorial, setShowTutorial] = useState(false);


  const [error, setError] = useState("");
  const [screenError, setScreenError] = useState<{
    variant: ErrorScreenVariant;
    code?: string;
    message?: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [targetSessionId, setTargetSessionId] = useState("");
  const [targetQuizTitle, setTargetQuizTitle] = useState("");
  const [pinCinematic, setPinCinematic] = useState<{
    pin: string;
    quizTitle: string;
  } | null>(null);
  const [enterCinematic, setEnterCinematic] = useState<{
    sessionId: string;
    combinedNickname: string;
    displayName: string;
    avatarUrl: string;
    pin: string;
    quizTitle: string;
  } | null>(null);

  // Avatar mode: "dicebear" (recommended, easy & beautiful!) or "emoji"
  const [avatarMode, setAvatarMode] = useState<"dicebear" | "emoji">("dicebear");

  // DiceBear customization states
  const [dbStyle, setDbStyle] = useState<string>("bottts");
  const [dbSeed, setDbSeed] = useState<string>("Sparky");
  const [dbBg, setDbBg] = useState<string>("b6e3f4");
  const [customSeeds, setCustomSeeds] = useState<{ seed: string; name: string }[]>(
    DICEBEAR_POPULAR_SEEDS["bottts"] || []
  );

  // Avatar customization states (Emoji)
  const [baseIdx, setBaseIdx] = useState(5);
  const [hatIdx, setHatIdx] = useState(1);
  const [accIdx, setAccIdx] = useState(0);
  const [gradIdx, setGradIdx] = useState(8);
  const [avatarTab, setAvatarTab] = useState<"characters" | "customize">("characters");
  const [activeCategory, setActiveCategory] = useState<"all" | "animals" | "scifi" | "food" | "heroes">("all");
  const [activePresetId, setActivePresetId] = useState<string | null>("king_lion");
  const [customBaseCategory, setCustomBaseCategory] = useState<"all" | "animals" | "food" | "gaming" | "magic">("all");

  // Keep compatibility for nickname encoding
  const [customHatX, setCustomHatX] = useState(0);
  const [customHatY, setCustomHatY] = useState(0);
  const [customHatSize, setCustomHatSize] = useState(0);
  const [customAccX, setCustomAccX] = useState(0);
  const [customAccY, setCustomAccY] = useState(0);
  const [customAccSize, setCustomAccSize] = useState(0);

  // Reaction triggering states
  const [reactKey, setReactKey] = useState(0);

  const triggerReaction = () => {
    setReactKey((prev) => prev + 1);
  };

  const handleSelectDiceBearStyle = (styleId: string) => {
    setDbStyle(styleId);
    const styleObj = DICEBEAR_STYLES.find((s) => s.id === styleId);
    if (styleObj?.defaultBg) {
      setDbBg(styleObj.defaultBg);
    }
    const seeds = DICEBEAR_POPULAR_SEEDS[styleId] || [];
    setCustomSeeds(seeds);
    if (seeds.length > 0) {
      setDbSeed(seeds[0].seed);
      if (!nickname.trim() || nickname.startsWith("Speler") || nickname.startsWith("Player")) {
        setNickname(seeds[0].name + Math.floor(Math.random() * 89 + 10));
      }
    }
    sfx.playSelectAnswer();
    triggerReaction();
  };

  const shuffleStyleSeeds = () => {
    const prefixes = ["Spark", "Nova", "Leo", "Max", "Zoe", "Sam", "Kai", "Luna", "Ace", "Pixel", "Rex", "Bolt", "Blitz", "Glow", "Fox", "Echo"];
    const newBatch = Array.from({ length: 12 }, () => {
      const p = prefixes[Math.floor(Math.random() * prefixes.length)];
      const num = Math.floor(Math.random() * 900 + 100);
      return { seed: `${p}_${num}`, name: `${p}${num}` };
    });
    setCustomSeeds(newBatch);
    sfx.playSelectAnswer();
    triggerReaction();
  };

  const applyPreset = (p: AvatarPreset) => {
    setAvatarMode("emoji");
    setActivePresetId(p.id);
    setBaseIdx(p.baseIdx);
    setHatIdx(p.hatIdx);
    setAccIdx(p.accIdx);
    setGradIdx(p.gradIdx);
    setCustomHatX(0);
    setCustomHatY(0);
    setCustomHatSize(0);
    setCustomAccX(0);
    setCustomAccY(0);
    setCustomAccSize(0);
    if (!nickname.trim() || nickname.startsWith("Speler") || nickname.startsWith("Player") || AVATAR_PRESETS.some(prev => nickname.startsWith(prev.suggestedName))) {
      setNickname(p.suggestedName);
    }
    sfx.playSelectAnswer();
    triggerReaction();
  };

  const handleRandomNickname = () => {
    const funName = getRandomFunNickname();
    setNickname(funName);
    sfx.playSelectAnswer();
    triggerReaction();
  };

  const handlePasteCode = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      const cleanDigits = clipText.replace(/\D/g, "").slice(0, 6);
      if (cleanDigits) {
        setCode(cleanDigits);
        sfx.playSelectAnswer();
        if (cleanDigits.length === 6) {
          validateAndProceedWithCode(cleanDigits);
        }
      }
    } catch {
      // Ignore if clipboard access is denied
    }
  };

  const randomizeAvatar = () => {
    if (avatarMode === "dicebear") {
      const conf = getRandomDiceBearConfig();
      setDbStyle(conf.style);
      setDbSeed(conf.seed);
      setDbBg(conf.bg);
      setCustomSeeds(DICEBEAR_POPULAR_SEEDS[conf.style] || []);
      setNickname(conf.suggestedName);
    } else {
      const randomPreset = AVATAR_PRESETS[Math.floor(Math.random() * AVATAR_PRESETS.length)];
      applyPreset(randomPreset);
      setNickname(randomPreset.suggestedName + Math.floor(Math.random() * 89 + 10));
    }
    confetti({
      particleCount: 35,
      spread: 65,
      origin: { y: 0.45 },
      colors: ["#6366f1", "#ec4899", "#fbbf24", "#10b981", "#38bdf8"],
      disableForReducedMotion: true,
    });
    sfx.playSelectAnswer();
    triggerReaction();
  };


  const [playerUid, setPlayerUid] = useState<string>("");
  const [isMarko, setIsMarko] = useState(false);

  // Load player ID and check if they are markohoksen@gmail.com on mount
  React.useEffect(() => {
    async function initUser() {
      const { data: { session: authSession } } = await supabase.auth.getSession();
      const userEmail = authSession?.user?.email?.toLowerCase() || "";
      if (userEmail === "markohoksen@gmail.com") {
        setIsMarko(true);
      }
      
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
    initUser();
  }, []);

  // Synchronise player choices in real-time with the host's screen while they are designing
  React.useEffect(() => {
    if (step !== "nickname" || !targetSessionId || !playerUid || pinCinematic || enterCinematic) return;

    const currentName = nickname.trim() || "Kiezen...";
    const nameWithTag = isMarko ? `${currentName}__verified__` : currentName;
    const combinedNickname = avatarMode === "dicebear"
      ? `${nameWithTag}:::db:${dbStyle}:${dbSeed}:${dbBg}`
      : `${nameWithTag}:::${baseIdx}|${hatIdx}|${accIdx}|${gradIdx}|${customHatX}|${customHatY}|${customHatSize}|${customAccX}|${customAccY}|${customAccSize}`;

    const timer = setTimeout(async () => {
      try {
        await supabase
          .from("players")
          .upsert({
            id: playerUid,
            session_id: targetSessionId,
            nickname: combinedNickname,
            score: 0,
            streak: 0,
            current_answer_index: null,
            current_answer_time: null,
            is_host: false,
            joined_at: new Date().toISOString()
          });
      } catch (err) {
        console.error("Draft sync failed:", err);
      }
    }, 400); // 400ms debounce to prevent spamming database on rapid typing/clicking

    return () => clearTimeout(timer);
  }, [step, targetSessionId, nickname, avatarMode, dbStyle, dbSeed, dbBg, baseIdx, hatIdx, accIdx, gradIdx, playerUid, isMarko, pinCinematic, enterCinematic]);

  async function validateAndProceedWithCode(codeToValidate: string) {
    const formattedCode = codeToValidate.trim().replace(/\s+/g, "");
    if (formattedCode.length !== 6) {
      return setError("De code moet exact 6 cijfers zijn.");
    }

    setIsLoading(true);
    setError("");

    try {
      let data: any[] | null = null;
      let queryError: any = null;

      const firstAttempt = await supabase
        .from("sessions")
        .select("*")
        .eq("code", formattedCode);

      data = firstAttempt.data;
      queryError = firstAttempt.error;

      if ((!data || data.length === 0) && !queryError && /^\d+$/.test(formattedCode)) {
        const numericCode = parseInt(formattedCode, 10);
        const secondAttempt = await supabase
          .from("sessions")
          .select("*")
          .eq("code", numericCode);

        if (!secondAttempt.error && secondAttempt.data && secondAttempt.data.length > 0) {
          data = secondAttempt.data;
        }
      }

      if (queryError) {
        throw new Error(queryError.message);
      }

      if (!data || data.length === 0) {
        const displayPin = `${formattedCode.slice(0, 3)} ${formattedCode.slice(3)}`;
        setScreenError({ variant: "not_found", code: displayPin });
        setError("Lobby niet gevonden. Controleer de code en probeer het opnieuw.");
        setIsLoading(false);
        return;
      }

      // Found the session
      const sessionData = data[0];
      const displayPin = `${formattedCode.slice(0, 3)} ${formattedCode.slice(3)}`;

      if (sessionData.status === "ended") {
        setScreenError({ variant: "ended", code: displayPin });
        setIsLoading(false);
        return;
      }

      const { isLocked } = parseQuizTitle(sessionData.quiz_title || "");
      if (isLocked) {
        setScreenError({ variant: "locked", code: displayPin });
        setIsLoading(false);
        return;
      }

      // Limit check to prevent bot flooding (max 60 players per lobby)
      const { data: currentPlayers, error: countErr } = await supabase
        .from("players")
        .select("id")
        .eq("session_id", sessionData.id);

      if (!countErr && currentPlayers && currentPlayers.length >= 60) {
        setScreenError({ variant: "full", code: displayPin });
        setIsLoading(false);
        return;
      }

      const { cleanTitle } = parseQuizTitle(sessionData.quiz_title || "");
      setScreenError(null);
      setTargetSessionId(sessionData.id);
      setTargetQuizTitle(cleanTitle || "");
      if (!nickname.trim()) {
        const conf = getRandomDiceBearConfig();
        setDbStyle(conf.style);
        setDbSeed(conf.seed);
        setDbBg(conf.bg);
        setCustomSeeds(DICEBEAR_POPULAR_SEEDS[conf.style] || []);
        setNickname(conf.suggestedName);
      }
      sfx.playLobbyJoin();
      setPinCinematic({ pin: displayPin, quizTitle: cleanTitle || "" });
    } catch (err: any) {
      console.error(err);
      const displayPin = `${formattedCode.slice(0, 3)} ${formattedCode.slice(3)}`;
      setScreenError({
        variant: "connection",
        code: displayPin,
        message: err?.message || undefined,
      });
      setError(err?.message || "Er is een fout opgetreden bij het zoeken naar de lobby.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleValidateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    await validateAndProceedWithCode(code);
  };

  // Auto-validate and jump to step 2 when joining with initialCode (QR code scan or direct link)
  useEffect(() => {
    if (initialCode && initialCode.trim().length === 6) {
      const clean = initialCode.trim().slice(0, 6);
      setCode(clean);
      validateAndProceedWithCode(clean);
    }
  }, [initialCode]);

  const handleJoinLobby = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) return setError("Vul een nickname in.");
    if (nickname.length > 25) return setError("Je nickname mag maximaal 25 tekens zijn.");

    setIsLoading(true);
    setError("");

    try {
      if (!playerUid) {
        throw new Error("Spelers-ID wordt nog geladen. Probeer het over een seconde opnieuw.");
      }

      // Rate limit joins per device: maximum 1 join action per 5 seconds
      const now = Date.now();
      const lastJoin = localStorage.getItem("last_quiz_join_time");
      if (lastJoin && now - Number(lastJoin) < 5050) {
        const secondsLeft = Math.ceil((5050 - (now - Number(lastJoin))) / 1000);
        throw new Error(`Niet zo snel! Je kunt maximaal één keer per 5 seconden een lobby betreden. Wacht nog ${secondsLeft} seconden.`);
      }

      // Create/Upsert player record in players table
      const currentName = nickname.trim();
      const nameWithTag = isMarko ? `${currentName}__verified__` : currentName;
      const combinedNickname = avatarMode === "dicebear"
        ? `${nameWithTag}:::db:${dbStyle}:${dbSeed}:${dbBg}`
        : `${nameWithTag}:::${baseIdx}|${hatIdx}|${accIdx}|${gradIdx}|${customHatX}|${customHatY}|${customHatSize}|${customAccX}|${customAccY}|${customAccSize}`;

      // Clean up previous double entries with the same name in this session to prevent doubles
      const { data: existingSameNamePlayers } = await supabase
        .from("players")
        .select("id, nickname")
        .eq("session_id", targetSessionId);

      // Verify overall capacity in case someone bypassed code check
      if (existingSameNamePlayers && existingSameNamePlayers.length >= 60) {
        throw new Error("Lobby is vol! Maximaal 60 spelers per sessie toegestaan.");
      }

      if (existingSameNamePlayers && existingSameNamePlayers.length > 0) {
        for (const p of existingSameNamePlayers) {
          const parts = (p.nickname || "").split(":::");
          const namePart = parts[0] ? parts[0].replace("__verified__", "") : "";
          if (namePart.toLowerCase() === currentName.toLowerCase() && p.id !== playerUid) {
            throw new Error("Deze nickname is al in gebruik in deze lobby! Kies s.v.p. een andere naam.");
          }
        }
      }

      const { error: insertError } = await supabase
        .from("players")
        .upsert({
          id: playerUid,
          session_id: targetSessionId,
          nickname: combinedNickname,
          score: 0,
          streak: 0,
          current_answer_index: null,
          current_answer_time: null,
          is_host: false,
          joined_at: new Date().toISOString()
        });

      if (insertError) {
        throw new Error(insertError.message);
      }

      localStorage.setItem("last_quiz_join_time", String(Date.now()));
      const previewAvatarUrl =
        avatarMode === "dicebear"
          ? getDiceBearAvatarUrl(dbStyle, dbSeed, dbBg)
          : getAvatarUrl(
              currentName,
              baseIdx,
              hatIdx,
              accIdx,
              gradIdx,
              customHatX,
              customHatY,
              customHatSize,
              customAccX,
              customAccY,
              customAccSize
            );
      const formattedPin = code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
      sfx.playJoinRoom();
      setEnterCinematic({
        sessionId: targetSessionId,
        combinedNickname,
        displayName: currentName,
        avatarUrl: previewAvatarUrl,
        pin: formattedPin,
        quizTitle: targetQuizTitle,
      });
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Er is een fout opgetreden bij het betreden van de lobby.");
    } finally {
      setIsLoading(false);
    }
  };

  if (enterCinematic) {
    return (
      <JoinCinematic
        mode="character_enter"
        lang={lang}
        pinCode={enterCinematic.pin}
        quizTitle={enterCinematic.quizTitle}
        playerName={enterCinematic.displayName}
        playerAvatarUrl={enterCinematic.avatarUrl}
        isVerified={isMarko}
        onComplete={() => {
          const payload = enterCinematic;
          setEnterCinematic(null);
          onJoined(payload.sessionId, payload.combinedNickname);
        }}
      />
    );
  }

  if (pinCinematic) {
    return (
      <JoinCinematic
        mode="pin_unlocked"
        lang={lang}
        pinCode={pinCinematic.pin}
        quizTitle={pinCinematic.quizTitle}
        onComplete={() => {
          setPinCinematic(null);
          setStep("nickname");
        }}
      />
    );
  }

  if (screenError) {
    return (
      <ErrorScreen
        variant={screenError.variant}
        lang={lang}
        code={screenError.code}
        message={screenError.message}
        onPrimary={() => {
          setScreenError(null);
          setError("");
          setCode("");
          setStep("code");
        }}
        onSecondary={onBack}
      />
    );
  }

  return (
    <div className="w-full max-w-md mx-auto px-5 sm:px-6 pt-8 pb-24 sm:py-10 flex flex-col items-center justify-start sm:justify-center min-h-[100dvh] relative z-10 animate-fade-in">
      {/* Brand Logo */}
      <div className="relative mb-5 sm:mb-6 flex justify-center shrink-0">
        <div className="hero-glow-indigo absolute -inset-8 rounded-full pointer-events-none" />
        <KahotiLogo size="lg" theme="auto" stacked suffix="Play" className="relative" />
      </div>

      <div className="w-full bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-7 shadow-xl shadow-indigo-950/10 dark:shadow-indigo-950/30 border border-slate-200 dark:border-slate-800 relative overflow-x-clip">
        {/* Top gradient indicator bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 rounded-t-[2rem] bg-gradient-to-r from-indigo-600 via-violet-500 to-sky-500" />

        {/* Clean Step Indicator */}
        <div className="flex items-center justify-center gap-3 text-xs font-medium mb-4 pt-1">
          <span className={`font-semibold transition-colors ${step === "code" ? "text-indigo-600 dark:text-indigo-400" : "text-emerald-600 dark:text-emerald-400"}`}>
            {step === "code" ? "01." : "✓"} {lang === "nl" ? "Spelcode" : "Game PIN"}
          </span>
          <span className="h-px w-8 bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
          <span className={`font-semibold transition-colors ${step === "nickname" ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400 dark:text-slate-500"}`}>
            02. {lang === "nl" ? "Karakter" : "Profile"}
          </span>
        </div>

        <div className="flex justify-center mb-4">
          <button
            type="button"
            onClick={() => setShowTutorial(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-full bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-700/70 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap transition-colors"
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>{lang === "nl" ? "Hulp nodig? Bekijk de uitleg" : "Need help? View guide"}</span>
          </button>
        </div>

        {showTutorial && (
          <SeniorTutorial
            lang={lang}
            onClose={() => setShowTutorial(false)}
          />
        )}

        <AnimatePresence mode="wait">
        {step === "code" ? (
          /* STEP 1: UPGRADED PIN MENU */
          <motion.form
            key="step-code"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={handleValidateCode}
            className="space-y-5"
          >
            <div className="text-center space-y-1">
              <h2 className="text-2xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
                {t.enterCode}
              </h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
                {lang === "nl"
                  ? "Voer de 6-cijferige spelcode in."
                  : "Enter the 6-digit game code to join."}
              </p>
            </div>

            {/* Grouped 3+3 Segmented PIN Slots with keyboard overlay */}
            <div className="relative py-1">
              <input
                type="text"
                pattern="[0-9]*"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                  if (val !== code) {
                    sfx.playSelectAnswer();
                    setError("");
                  }
                  setCode(val);
                  if (val.length === 6) {
                    validateAndProceedWithCode(val);
                  }
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20 text-[16px]"
                disabled={isLoading}
                autoFocus={typeof window !== "undefined" && window.matchMedia?.("(pointer: fine)").matches}
                aria-label={lang === "nl" ? "Voer de 6-cijferige pincode in" : "Enter 6-digit PIN"}
              />

              <div className="flex justify-center items-center gap-1.5 sm:gap-2 relative z-10">
                {[0, 1, 2, 3, 4, 5].map((index) => {
                  const digit = code[index];
                  const isFilled = digit !== undefined;
                  const isActive = index === code.length && !isLoading;

                  return (
                    <React.Fragment key={index}>
                      {index === 3 && (
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-0.5 rounded-full bg-slate-300 dark:bg-slate-600 mx-0.5 shrink-0"
                        />
                      )}
                      <div
                        className={`
                          w-11 h-14 sm:w-12 sm:h-16 rounded-2xl flex items-center justify-center border-2 transition-colors duration-150 relative select-none
                          ${
                            isFilled
                              ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-200 shadow-xs"
                              : isActive
                              ? "border-indigo-500 bg-white dark:bg-slate-800 ring-4 ring-indigo-500/15 shadow-sm"
                              : "border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-950/60 text-slate-300 dark:text-slate-600"
                          }
                        `}
                      >
                        {isActive && (
                          <div className="w-0.5 h-6 bg-indigo-600 dark:bg-indigo-400 animate-pulse rounded-full" />
                        )}

                        {isFilled ? (
                          <span
                            key={`${index}-${digit}`}
                            className="animate-pin-pop text-2xl font-extrabold font-mono tabular-nums leading-none"
                          >
                            {digit}
                          </span>
                        ) : !isActive ? (
                          <div className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-700" />
                        ) : null}
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Utility row: Paste & Clear */}
            <div className="flex items-center justify-center gap-3 text-xs">
              <button
                type="button"
                onClick={handlePasteCode}
                disabled={isLoading}
                className="font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                title={lang === "nl" ? "Plak code van klembord" : "Paste code from clipboard"}
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>{t.pasteCode || (lang === "nl" ? "Plak code" : "Paste code")}</span>
              </button>
              {code.length > 0 && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.playSelectAnswer();
                      setCode("");
                      setError("");
                    }}
                    disabled={isLoading}
                    className="font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1 py-1.5 px-3 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{lang === "nl" ? "Wis" : "Clear"}</span>
                  </button>
                </>
              )}
            </div>

            {/* Interactive Tactile Numpad */}
            <div className="grid grid-cols-3 gap-2 pt-0.5">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
                <button
                  key={num}
                  type="button"
                  disabled={isLoading || code.length >= 6}
                  onClick={() => {
                    if (code.length >= 6 || isLoading) return;
                    sfx.playSelectAnswer();
                    setError("");
                    const next = (code + num).slice(0, 6);
                    setCode(next);
                    if (next.length === 6) {
                      validateAndProceedWithCode(next);
                    }
                  }}
                  className="h-12 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-slate-200/80 dark:border-slate-700/70 hover:border-indigo-300 dark:hover:border-indigo-600 text-slate-800 dark:text-white font-display font-bold text-lg tabular-nums transition-transform active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                disabled={isLoading || code.length === 0}
                onClick={() => {
                  sfx.playSelectAnswer();
                  setCode("");
                  setError("");
                }}
                className="h-12 rounded-xl bg-slate-100/80 dark:bg-slate-800/50 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200/80 dark:border-slate-700/70 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 font-semibold text-xs transition-transform active:scale-95 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                {lang === "nl" ? "Wis" : "Clear"}
              </button>
              <button
                type="button"
                disabled={isLoading || code.length >= 6}
                onClick={() => {
                  if (code.length >= 6 || isLoading) return;
                  sfx.playSelectAnswer();
                  setError("");
                  const next = (code + "0").slice(0, 6);
                  setCode(next);
                  if (next.length === 6) {
                    validateAndProceedWithCode(next);
                  }
                }}
                className="h-12 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-slate-200/80 dark:border-slate-700/70 hover:border-indigo-300 dark:hover:border-indigo-600 text-slate-800 dark:text-white font-display font-bold text-lg tabular-nums transition-transform active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                0
              </button>
              <button
                type="button"
                disabled={isLoading || code.length === 0}
                onClick={() => {
                  sfx.playSelectAnswer();
                  setCode((prev) => prev.slice(0, -1));
                  setError("");
                }}
                aria-label={lang === "nl" ? "Verwijder laatste cijfer" : "Delete last digit"}
                className="h-12 rounded-xl bg-slate-100/80 dark:bg-slate-800/50 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 border border-slate-200/80 dark:border-slate-700/70 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-transform active:scale-95 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <motion.div
                key={error}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: [0, -8, 8, -5, 5, 0] }}
                transition={{ duration: 0.36 }}
                className="p-3.5 bg-red-50 dark:bg-red-950/30 border border-red-200/80 dark:border-red-900 text-red-700 dark:text-red-400 rounded-2xl text-center text-sm font-semibold"
              >
                {error}
              </motion.div>
            )}

            <div className="flex gap-3 pt-1">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={onBack}
                className="w-1/3 min-h-[48px] flex items-center justify-center gap-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 py-3.5 rounded-2xl font-bold transition-colors cursor-pointer text-sm"
              >
                <ArrowLeft className="w-4 h-4" /> {t.back}
              </motion.button>
              <motion.button
                type="submit"
                whileHover={code.length === 6 && !isLoading ? { scale: 1.02, y: -1 } : undefined}
                whileTap={code.length === 6 && !isLoading ? { scale: 0.97 } : undefined}
                disabled={isLoading || code.length !== 6}
                className="btn-shimmer w-2/3 min-h-[48px] flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 hover:from-indigo-500 hover:to-violet-500 text-white py-3.5 rounded-2xl font-extrabold shadow-lg shadow-indigo-500/25 transition-shadow cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed text-sm"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    {code.length === 6 && <Check className="w-4 h-4 stroke-[3]" />}
                    <span>{lang === "nl" ? "Volgende" : "Next"}</span>
                  </>
                )}
              </motion.button>
            </div>
          </motion.form>
        ) : (
          /* STEP 2: CHOOSE NICKNAME & AVATAR */
          <motion.form
            key="step-nickname"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={handleJoinLobby}
            className="space-y-4"
          >
            {/* Header */}
            <div className="text-center space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-mono font-bold text-[11px] rounded-full uppercase tracking-[0.16em] border border-emerald-200/80 dark:border-emerald-700/50">
                <Check className="w-3 h-3 stroke-[3]" />
                <span>{lang === "nl" ? "Lobby gevonden" : "Lobby Found"}</span>
              </span>
              <h2 className="text-2xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight pt-1">
                {t.chooseAvatar || "Kies je Karakter"}
              </h2>
              <p className="text-slate-500 dark:text-slate-400 text-xs font-medium">
                {lang === "nl" ? "Kies een karakter of stel je eigen stijl samen." : "Pick a character or customize your own look."}
              </p>
            </div>

            {/* Hero Card: Avatar Spotlight & Nickname */}
            <div className="relative overflow-hidden p-4 rounded-3xl bg-gradient-to-b from-indigo-50/70 via-white to-white dark:from-indigo-950/45 dark:via-slate-900 dark:to-slate-900 border border-indigo-200/70 dark:border-indigo-500/25 shadow-sm flex flex-col gap-3.5">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400" />
              
              {/* Avatar Preview & Surprise Me button */}
              <div className="flex items-center gap-3.5 w-full pt-0.5">
                <motion.div
                  key={reactKey}
                  animate={{
                    scale: [1, 1.12, 0.96, 1],
                    rotate: [0, -3, 3, 0],
                  }}
                  transition={{ duration: 0.32, ease: "easeOut" }}
                  className="relative cursor-pointer group shrink-0"
                  onClick={randomizeAvatar}
                  title={lang === "nl" ? "Klik voor een verrassing!" : "Click for surprise!"}
                >
                  <div className="p-1 rounded-full bg-gradient-to-tr from-indigo-500 via-violet-400 to-sky-400 shadow-lg shadow-indigo-500/20">
                    <img
                      src={
                        avatarMode === "dicebear"
                          ? getDiceBearAvatarUrl(dbStyle, dbSeed, dbBg)
                          : getAvatarUrl(nickname, baseIdx, hatIdx, accIdx, gradIdx, customHatX, customHatY, customHatSize, customAccX, customAccY, customAccSize)
                      }
                      alt="Avatar"
                      className="w-18 h-18 sm:w-20 sm:h-20 rounded-full border-2 border-white dark:border-slate-900 bg-slate-900 transition-transform duration-200 group-hover:scale-105 object-cover"
                    />
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 p-1.5 bg-indigo-600 text-white rounded-full shadow-md border-2 border-white dark:border-slate-900">
                    <Sparkles className="w-3 h-3" />
                  </div>
                </motion.div>

                {/* Quick Surprise CTA & Fun Tagline */}
                <div className="flex flex-col items-start gap-2 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={randomizeAvatar}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-extrabold rounded-xl shadow-md shadow-indigo-600/20 active:scale-[0.97] transition-transform cursor-pointer"
                  >
                    <Dices className="w-4 h-4" />
                    <span>{t.surpriseMe || "Verras Me!"}</span>
                  </button>

                  <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium line-clamp-2 leading-snug select-none">
                    {avatarMode === "dicebear"
                      ? `${DICEBEAR_STYLES.find((s) => s.id === dbStyle)?.emoji || "✨"} ${DICEBEAR_STYLES.find((s) => s.id === dbStyle)?.name || "Karakter"} · ${DICEBEAR_STYLES.find((s) => s.id === dbStyle)?.description || "Klaar voor de overwinning!"}`
                      : (BASE_DESCRIPTIONS[AVATAR_BASES[baseIdx]?.id] || "Klaar voor de overwinning!")}
                  </p>
                </div>
              </div>

              {/* Nickname Input & Name Randomizer */}
              <div className="w-full space-y-1.5 pt-2.5 border-t border-slate-200/80 dark:border-white/10">
                <label className="text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400 block px-0.5">
                  {t.nickname || "Je Spelersnaam"}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    maxLength={18}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value.replace(/[:|~]/g, ""))}
                    placeholder={lang === "nl" ? "Bijv. KaasKoning" : "e.g. QuizKing"}
                    className="w-full text-sm sm:text-base font-bold px-3.5 py-2.5 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-colors bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-white"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={handleRandomNickname}
                    className="px-3.5 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/70 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center gap-1.5 transition-colors active:scale-[0.97] cursor-pointer shrink-0 border border-indigo-200/80 dark:border-indigo-700/50"
                    title={lang === "nl" ? "Genereer een leuke naam" : "Generate fun name"}
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>{t.randomName || "Naam"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 2 Clean Main Tabs: DiceBear Karakters vs Eigen Stijl */}
            <div className="flex rounded-2xl bg-slate-100 dark:bg-slate-900/90 p-1 border border-slate-200/80 dark:border-white/10 gap-1">
              <button
                type="button"
                onClick={() => { setAvatarMode("dicebear"); sfx.playSelectAnswer(); triggerReaction(); }}
                className={`flex-1 py-2.5 text-xs font-extrabold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer relative ${
                  avatarMode === "dicebear"
                    ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 shadow-sm border border-slate-200/70 dark:border-white/10"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <span>🐻</span>
                <span>{t.tabDiceBear || "Karakters"}</span>
                <span className="text-[9px] bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-bold px-1.5 py-0.5 rounded-full">
                  Top
                </span>
              </button>
              <button
                type="button"
                onClick={() => { setAvatarMode("emoji"); sfx.playSelectAnswer(); triggerReaction(); }}
                className={`flex-1 py-2.5 text-xs font-extrabold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                  avatarMode === "emoji"
                    ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 shadow-sm border border-slate-200/70 dark:border-white/10"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <span>🎨</span>
                <span>{t.tabEmoji || "Emoji Stijl"}</span>
              </button>
            </div>

            {/* TAB 1: DICEBEAR (Super intuitive, 1-Click characters & styles) */}
            {avatarMode === "dicebear" && (
              <div className="space-y-3 animate-fade-in max-h-[250px] overflow-y-auto p-1 scrollbar-thin">
                {/* 1. Style Selector */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {t.dicebearStyle || "1. Kies Karaktertype"}
                    </label>
                    <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded-full border border-purple-200/60 dark:border-purple-800/60">
                      {DICEBEAR_STYLES.length} stijlen
                    </span>
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    {DICEBEAR_STYLES.map((style) => (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => handleSelectDiceBearStyle(style.id)}
                        className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold shrink-0 transition-all cursor-pointer ${
                          dbStyle === style.id
                            ? "bg-purple-600 text-white shadow-xs scale-102"
                            : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-purple-300"
                        }`}
                        title={style.description}
                      >
                        <span className="text-sm">{style.emoji}</span>
                        <span>{style.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Quick Pick Gallery */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {t.dicebearPickChar || "2. Kies je Karakter"}
                    </label>
                    <button
                      type="button"
                      onClick={shuffleStyleSeeds}
                      className="text-[10px] font-bold text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 flex items-center gap-1 cursor-pointer bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded-lg border border-purple-200/60 dark:border-purple-800/60"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{t.shuffleChars || "Nieuwe Figuren"}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-36 overflow-y-auto p-1.5 bg-slate-50/70 dark:bg-slate-950/40 rounded-2xl border border-slate-200/70 dark:border-slate-800/80 scrollbar-thin">
                    {customSeeds.map((item) => {
                      const isSelected = dbSeed === item.seed;
                      return (
                        <button
                          key={item.seed}
                          type="button"
                          onClick={() => {
                            setDbSeed(item.seed);
                            if (!nickname.trim() || nickname.startsWith("Speler") || nickname.startsWith("Player")) {
                              setNickname(item.name + Math.floor(Math.random() * 89 + 10));
                            }
                            sfx.playSelectAnswer();
                            triggerReaction();
                          }}
                          className={`p-1.5 rounded-xl flex flex-col items-center gap-1 transition-all cursor-pointer relative select-none ${
                            isSelected
                              ? "bg-purple-100 dark:bg-purple-900/60 border-2 border-purple-600 shadow-sm ring-2 ring-purple-400/40 scale-105"
                              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-purple-300 hover:scale-105"
                          }`}
                        >
                          <img
                            src={getDiceBearAvatarUrl(dbStyle, item.seed, dbBg)}
                            alt={item.name}
                            className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 object-cover"
                            loading="lazy"
                          />
                          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 truncate max-w-full">
                            {item.name}
                          </span>
                          {isSelected && (
                            <div className="absolute top-1 right-1 p-0.5 bg-purple-600 text-white rounded-full">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Character Seed Input */}
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block px-0.5">
                    {t.dicebearSeed || "3. Karakter Zaadje / Eigen Tekst (Optioneel)"}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={dbSeed}
                      maxLength={25}
                      onChange={(e) => {
                        setDbSeed(e.target.value.replace(/[:|~]/g, ""));
                        triggerReaction();
                      }}
                      placeholder="Typ een woord om te morpheren..."
                      className="w-full text-xs font-bold px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-purple-500 outline-none transition bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const words = ["Baas", "Held", "Turbo", "Flits", "Koning", "Brein", "Spook", "Ninja", "Dino", "Pixel", "Raket"];
                        const randWord = `${words[Math.floor(Math.random() * words.length)]}_${Math.floor(Math.random() * 900 + 100)}`;
                        setDbSeed(randWord);
                        sfx.playSelectAnswer();
                        triggerReaction();
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 dark:bg-purple-950 dark:hover:bg-purple-900 text-purple-700 dark:text-purple-300 font-bold text-xs flex items-center gap-1 transition cursor-pointer shrink-0 border border-purple-200 dark:border-purple-800"
                      title="Genereer willekeurig zaadje"
                    >
                      <Dices className="w-3.5 h-3.5" />
                      <span>Rol</span>
                    </button>
                  </div>
                </div>

                {/* 4. Background Color Palette */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block px-0.5">
                    {t.dicebearBg || "4. Achtergrondkleur"}
                  </label>
                  <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                    {DICEBEAR_BACKGROUNDS.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => {
                          setDbBg(bg.hex);
                          sfx.playSelectAnswer();
                          triggerReaction();
                        }}
                        className={`w-7 h-7 rounded-full shrink-0 transition-transform cursor-pointer shadow-xs relative flex items-center justify-center border border-white/40 dark:border-slate-700 ${bg.colorClass} ${
                          dbBg === bg.hex
                            ? "ring-3 ring-purple-500 scale-110 shadow-md"
                            : "hover:scale-105 opacity-90"
                        }`}
                        title={bg.name}
                      >
                        {dbBg === bg.hex && (
                          <Check className="w-3 h-3 text-slate-900 dark:text-white drop-shadow stroke-[3]" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: EMOJI SYSTEM */}
            {avatarMode === "emoji" && (
              <div className="space-y-3 animate-fade-in">
                {/* Sub-tabs for Emoji */}
                <div className="flex rounded-xl bg-slate-100 dark:bg-slate-900 p-0.5 border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => { setAvatarTab("characters"); sfx.playSelectAnswer(); }}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                      avatarTab === "characters"
                        ? "bg-white dark:bg-slate-800 text-purple-600 dark:text-purple-400 shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    🎭 Kant-en-klaar ({AVATAR_PRESETS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAvatarTab("customize"); sfx.playSelectAnswer(); }}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                      avatarTab === "customize"
                        ? "bg-white dark:bg-slate-800 text-purple-600 dark:text-purple-400 shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    ⚙️ Zelf Samenstellen
                  </button>
                </div>

            {/* TAB 1: CHARACTERS (Categorized, 1-Click Cards) */}
            {avatarTab === "characters" && (
              <div className="space-y-2 animate-fade-in">
                {/* Category Filter Pills */}
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {[
                    { id: "all", label: t.catAll || "Alles" },
                    { id: "animals", label: t.catAnimals || "Dieren 🐾" },
                    { id: "scifi", label: t.catSciFi || "Sci-Fi 🚀" },
                    { id: "food", label: t.catFood || "Eten & Fun 🍕" },
                    { id: "heroes", label: t.catHeroes || "Helden ⚡" },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => { setActiveCategory(cat.id as any); sfx.playSelectAnswer(); }}
                      className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition cursor-pointer ${
                        activeCategory === cat.id
                          ? "bg-indigo-600 text-white shadow-xs"
                          : "bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Grid of Characters */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[220px] overflow-y-auto p-1 scrollbar-thin">
                  {AVATAR_PRESETS
                    .filter((p) => activeCategory === "all" || p.category === activeCategory)
                    .map((p) => {
                      const isSelected = activePresetId === p.id || (
                        baseIdx === p.baseIdx && hatIdx === p.hatIdx && accIdx === p.accIdx && gradIdx === p.gradIdx
                      );
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => applyPreset(p)}
                          className={`p-2 rounded-2xl border flex items-center gap-2 text-left transition-all cursor-pointer relative ${
                            isSelected
                              ? "bg-purple-50 dark:bg-purple-950/60 border-purple-500 shadow-sm ring-2 ring-purple-400/60 scale-[1.02]"
                              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-700 hover:bg-purple-50/20"
                          }`}
                        >
                          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xl shrink-0 border border-slate-200 dark:border-slate-700">
                            {p.emojiBadge}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-black text-slate-800 dark:text-white truncate">
                              {p.name}
                            </p>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                              {p.suggestedName}
                            </p>
                          </div>
                          {isSelected && (
                            <div className="absolute top-1.5 right-1.5 p-0.5 bg-purple-600 text-white rounded-full">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {/* TAB 2: CUSTOMIZE (Easy Color Theme + Hat + Accessory) */}
            {avatarTab === "customize" && (
              <div className="space-y-3 animate-fade-in max-h-[220px] overflow-y-auto p-1 scrollbar-thin">
                {/* 1. Theme Color */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block px-0.5">
                    {t.themeColor || "1. Kleur & Sfeer"}
                  </label>
                  <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                    {AVATAR_GRADIENTS.map((g, idx) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          setActivePresetId(null);
                          setGradIdx(idx);
                          sfx.playSelectAnswer();
                          triggerReaction();
                        }}
                        style={{ background: `linear-gradient(135deg, ${g.stops[0]}, ${g.stops[1]})` }}
                        className={`w-9 h-9 rounded-full shrink-0 transition-transform cursor-pointer shadow-xs relative flex items-center justify-center ${
                          gradIdx === idx
                            ? "ring-4 ring-purple-500 scale-110 shadow-md"
                            : "hover:scale-105 opacity-90 border border-white/40"
                        }`}
                        title={g.name}
                      >
                        {gradIdx === idx && (
                          <Check className="w-4 h-4 text-white drop-shadow stroke-[3]" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Base Character with Category Filters and Rich Grid */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-0.5">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {t.tabBase || "2. Karakter Figuur"}
                    </label>
                    <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded-full border border-purple-200/60 dark:border-purple-800/60">
                      {AVATAR_BASES.length} {lang === "nl" ? "emojis" : "emojis"}
                    </span>
                  </div>

                  {/* Sub-category pills for base emojis */}
                  <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
                    {[
                      { id: "all", label: lang === "nl" ? "Alles" : "All" },
                      { id: "animals", label: "🐾 Dieren" },
                      { id: "food", label: "🍔 Eten" },
                      { id: "gaming", label: "🎮 Gaming" },
                      { id: "magic", label: "✨ Magie" },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setCustomBaseCategory(cat.id as any);
                          sfx.playSelectAnswer();
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 transition-all cursor-pointer ${
                          customBaseCategory === cat.id
                            ? "bg-purple-600 text-white shadow-xs scale-102"
                            : "bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* Rich Emoji Grid */}
                  <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 max-h-36 overflow-y-auto p-1.5 bg-slate-50/70 dark:bg-slate-950/40 rounded-2xl border border-slate-200/70 dark:border-slate-800/80 scrollbar-thin">
                    {AVATAR_BASES
                      .map((b, idx) => ({ ...b, originalIdx: idx }))
                      .filter((b) => customBaseCategory === "all" || b.category === customBaseCategory)
                      .map((b) => {
                        const isSelected = baseIdx === b.originalIdx;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              setActivePresetId(null);
                              setBaseIdx(b.originalIdx);
                              sfx.playSelectAnswer();
                              triggerReaction();
                            }}
                            className={`h-10 rounded-xl flex items-center justify-center text-xl transition-all cursor-pointer select-none ${
                              isSelected
                                ? "bg-purple-100 dark:bg-purple-900/70 border-2 border-purple-600 scale-105 shadow-sm ring-2 ring-purple-400/40"
                                : "bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-purple-300 hover:scale-105"
                            }`}
                            title={b.name}
                          >
                            <span>{b.emoji}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* 3. Hat / Headwear */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {t.hatOptional || "3. Hoofddeksel (Optioneel)"}
                    </label>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                      {AVATAR_HATS.length} {lang === "nl" ? "keuzes" : "options"}
                    </span>
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                    {AVATAR_HATS.map((h, idx) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => {
                          setActivePresetId(null);
                          setHatIdx(idx);
                          setCustomHatX(0);
                          setCustomHatY(0);
                          setCustomHatSize(0);
                          sfx.playSelectAnswer();
                          triggerReaction();
                        }}
                        className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold shrink-0 transition-all cursor-pointer ${
                          hatIdx === idx
                            ? "bg-purple-100 dark:bg-purple-900/60 border-2 border-purple-600 text-purple-700 dark:text-purple-300 shadow-sm scale-102"
                            : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-purple-300"
                        }`}
                        title={h.name}
                      >
                        <span className="text-sm">{h.emoji || "✖️"}</span>
                        <span>{idx === 0 ? (t.noneOption || "Geen") : h.name.split(" ")[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Accessory */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {t.accOptional || "4. Bril & Extra's (Optioneel)"}
                    </label>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                      {AVATAR_ACCESSORIES.length} {lang === "nl" ? "keuzes" : "options"}
                    </span>
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                    {AVATAR_ACCESSORIES.map((a, idx) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setActivePresetId(null);
                          setAccIdx(idx);
                          setCustomAccX(0);
                          setCustomAccY(0);
                          setCustomAccSize(0);
                          sfx.playSelectAnswer();
                          triggerReaction();
                        }}
                        className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold shrink-0 transition-all cursor-pointer ${
                          accIdx === idx
                            ? "bg-purple-100 dark:bg-purple-900/60 border-2 border-purple-600 text-purple-700 dark:text-purple-300 shadow-sm scale-102"
                            : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-purple-300"
                        }`}
                        title={a.name}
                      >
                        <span className="text-sm">{a.emoji || "✖️"}</span>
                        <span>{idx === 0 ? (t.noneOption || "Geen") : a.name.split(" ")[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
              </div>
            )}

            {error && (
              <motion.div
                key={error}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: [0, -8, 8, -5, 5, 0] }}
                transition={{ duration: 0.36 }}
                className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 rounded-2xl text-center text-xs font-semibold"
              >
                ⚠️ {error}
              </motion.div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setStep("code")}
                className="w-1/3 min-h-[48px] flex items-center justify-center border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 py-3.5 rounded-2xl font-bold transition-colors cursor-pointer uppercase tracking-wider text-xs"
                disabled={isLoading}
              >
                {t.back}
              </motion.button>
              <motion.button
                type="submit"
                whileTap={!isLoading && nickname.trim() ? { scale: 0.97 } : undefined}
                disabled={isLoading || !nickname.trim()}
                className="btn-shimmer w-2/3 min-h-[48px] flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 hover:from-indigo-500 hover:to-violet-500 text-white py-3.5 rounded-2xl font-extrabold shadow-lg shadow-indigo-600/25 transition-colors cursor-pointer disabled:opacity-40 disabled:shadow-none uppercase tracking-wider text-xs border border-indigo-400/30"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current text-white" /> {lang === "nl" ? "Spel Binnengaan" : "Enter Game"}
                  </>
                )}
              </motion.button>
            </div>
          </motion.form>
        )}
        </AnimatePresence>
      </div>
    </div>
  );
}
