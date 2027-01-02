import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Diamond,
  Gamepad2,
  Hand,
  HelpCircle,
  ListOrdered,
  Minus,
  Plus,
  RotateCw,
  Sliders,
  Sparkles,
  Square,
  Triangle,
  X,
} from "lucide-react";
import RealCharacterMakerDemo from "./RealCharacterMakerDemo";
import confetti from "../lib/pixelConfetti";
import { sfx } from "../soundManager";

interface SeniorTutorialProps {
  lang?: "nl" | "en";
  onClose: () => void;
  onStartJoin?: () => void;
}

const TOTAL_STEPS = 8;
const SAMPLE_PIN = ["4", "8", "2", "9", "1", "5"];

const STEP_TRANSITION_VARIANTS = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? 44 : -44,
    scale: 0.97,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? -44 : 44,
    scale: 0.97,
  }),
};

export default function SeniorTutorial({
  lang = "nl",
  onClose,
  onStartJoin,
}: SeniorTutorialProps) {
  const isNl = lang === "nl";
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [pinCount, setPinCount] = useState(0);
  const [activeOptionIdx, setActiveOptionIdx] = useState(1);
  const [demoWheelAngle, setDemoWheelAngle] = useState(0);
  const [demoWheelResult, setDemoWheelResult] = useState<string | null>(null);
  const [isWheelSpinning, setIsWheelSpinning] = useState(false);
  const [demoPuzzle, setDemoPuzzle] = useState<string[]>([
    isNl ? "Ontbijt" : "Breakfast",
    isNl ? "Diner" : "Dinner",
    isNl ? "Lunch" : "Lunch",
  ]);
  const [puzzleSolved, setPuzzleSolved] = useState(false);
  const [demoSlider, setDemoSlider] = useState(5);
  const wheelTimerRef = useRef<number | null>(null);
  const finaleConfettiFiredRef = useRef(false);

  const goToStep = (next: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_STEPS - 1, next));
    if (clamped === step) return;
    setDirection(clamped > step ? 1 : -1);
    setStep(clamped);
    sfx.playSelectAnswer();
  };

  useEffect(() => {
    return () => {
      if (wheelTimerRef.current !== null) {
        clearTimeout(wheelTimerRef.current);
      }
    };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") goToStep(step + 1);
      if (e.key === "ArrowLeft") goToStep(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Gentle auto-typing demo for Step 2 (PIN entry)
  useEffect(() => {
    if (step !== 1) return;
    setPinCount(0);
    const id = window.setInterval(() => {
      setPinCount((c) => (c >= 6 ? 0 : c + 1));
    }, 620);
    return () => clearInterval(id);
  }, [step]);

  // Animated highlight cycle for Step 4 (Normal question colored buttons)
  useEffect(() => {
    if (step !== 3) return;
    const id = window.setInterval(() => {
      setActiveOptionIdx((idx) => (idx + 1) % 4);
    }, 1050);
    return () => clearInterval(id);
  }, [step]);

  // Celebratory confetti pop on reaching the final step
  useEffect(() => {
    if (step === TOTAL_STEPS - 1 && !finaleConfettiFiredRef.current) {
      finaleConfettiFiredRef.current = true;
      sfx.playCorrect();
      confetti({
        particleCount: 28,
        spread: 75,
        origin: { x: 0.5, y: 0.45 },
        colors: ["#34d399", "#fbbf24", "#38bdf8", "#a78bfa", "#ffffff"],
        zIndex: 260,
      });
    } else if (step !== TOTAL_STEPS - 1) {
      finaleConfettiFiredRef.current = false;
    }
  }, [step]);

  const wheelPrizes = isNl
    ? ["+500 pt", "Verdubbel!", "+200 pt", "Halveer", "+1.000 pt", "Niks"]
    : ["+500 pt", "Double!", "+200 pt", "Half", "+1,000 pt", "Nothing"];

  const spinDemoWheel = () => {
    if (wheelTimerRef.current !== null) {
      clearTimeout(wheelTimerRef.current);
    }
    setIsWheelSpinning(true);
    sfx.playWheelTick(0.6);
    const slice = Math.floor(Math.random() * wheelPrizes.length);
    const extra = 360 * 3 + slice * 60 + 25;
    setDemoWheelAngle((prev) => prev + extra);
    setDemoWheelResult(null);
    wheelTimerRef.current = window.setTimeout(() => {
      const won = wheelPrizes[wheelPrizes.length - 1 - (slice % wheelPrizes.length)];
      setDemoWheelResult(won);
      setIsWheelSpinning(false);
      const isGood = won.includes("+") || won.toLowerCase().includes("verdubbel") || won.toLowerCase().includes("double");
      if (isGood) {
        sfx.playCorrect();
        confetti({
          particleCount: 22,
          spread: 68,
          origin: { x: 0.5, y: 0.5 },
          colors: ["#fbbf24", "#34d399", "#38bdf8", "#ffffff"],
          zIndex: 260,
        });
      }
      wheelTimerRef.current = null;
    }, 950);
  };

  const correctPuzzleOrder = isNl
    ? ["Ontbijt", "Lunch", "Diner"]
    : ["Breakfast", "Lunch", "Dinner"];

  const moveDemoPuzzle = (from: number, to: number) => {
    if (to < 0 || to >= demoPuzzle.length) return;
    sfx.playSelectAnswer();
    setDemoPuzzle((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      const isSolved = next.every((val, idx) => val === correctPuzzleOrder[idx]);
      if (isSolved && !puzzleSolved) {
        setPuzzleSolved(true);
        sfx.playCorrect();
        confetti({
          particleCount: 18,
          spread: 62,
          origin: { x: 0.5, y: 0.55 },
          colors: ["#34d399", "#a78bfa", "#fde047"],
          zIndex: 260,
        });
      } else if (!isSolved) {
        setPuzzleSolved(false);
      }
      return next;
    });
  };

  const stepMeta = [
    {
      badge: isNl ? "Meedoen" : "Joining",
      title: isNl ? "Hoe doet u mee aan een spel?" : "How do you join a game?",
      summary: isNl
        ? "U heeft geen account of wachtwoord nodig. Op het startscherm drukt u gewoon op de grote paarse knop 'Meedoen aan Spel'."
        : "You do not need an account or password. On the home screen, just tap the big purple button 'Join Game'.",
      tip: isNl
        ? "Tip: vraag de spelleider (host) om de 6 cijfers van het spel."
        : "Tip: ask the game host for the 6-digit game code.",
    },
    {
      badge: isNl ? "Spelcode (PIN)" : "Game PIN",
      title: isNl ? "De 6 cijfers invoeren" : "Entering the 6 digits",
      summary: isNl
        ? "Tik één voor één op de grote cijferknoppen op uw scherm om de 6 cijfers in te vullen. Na het 6e cijfer gaat u vanzelf verder!"
        : "Tap the large number buttons on your screen one by one to fill in the 6 digits. After the 6th digit it continues automatically!",
      tip: isNl
        ? "Tip: een verkeerd cijfer? Tik op 'Wis'. Code gekopieerd? Tik op 'Plak code'."
        : "Tip: wrong digit? Tap 'Clear'. Copied the code? Tap 'Paste code'.",
    },
    {
      badge: isNl ? "Uw poppetje" : "Your character",
      title: isNl ? "Uw naam en poppetje kiezen" : "Choosing your name and character",
      summary: isNl
        ? "U ziet nu precies het echte karakterscherm! Kies 'DiceBear Karakters' of 'Emoji Stijl', klik op een figuurtje of op 'Verras Me!', typ uw naam en druk op 'Spel binnengaan'."
        : "This matches the real character screen! Choose 'DiceBear Characters' or 'Emoji Style', tap a figure or 'Surprise Me!', type your name, and tap 'Enter game'.",
      tip: isNl
        ? "Tip: druk op 'Verzin Naam' voor een leuke automatische naam, of kies een achtergrondkleur onderaan."
        : "Tip: tap 'Random Name' for a fun automatic name, or pick a background color below.",
    },
    {
      badge: isNl ? "Gewone vraag" : "Normal question",
      title: isNl ? "Antwoorden met grote gekleurde vakken" : "Answering with big colored buttons",
      summary: isNl
        ? "Lees de vraag op het grote scherm of op uw eigen scherm. Tik daarna op één van de grote gekleurde knoppen waarvan u denkt dat die klopt."
        : "Read the question on the big screen or your device. Then tap one of the big colored buttons that you think is right.",
      tip: isNl
        ? "Bij 'Waar / Niet waar' zijn er maar twee grote knoppen. Hoe sneller u goed antwoordt, hoe meer punten u krijgt."
        : "For 'True / False' there are only two big buttons. Faster correct answers earn more points.",
    },
    {
      badge: isNl ? "Speciale vraag 1" : "Special question 1",
      title: isNl ? "Het Rad: tik erop om te draaien!" : "The Wheel: tap it to spin!",
      summary: isNl
        ? "Soms krijgt u een speciaal rad. U hoeft geen vraag te beantwoorden: tik gewoon één keer midden op het rad om te draaien."
        : "Sometimes you get a special wheel. There is no quiz question: simply tap once on the wheel to spin it.",
      tip: isNl
        ? "Probeer het hierboven zelf maar even uit! U kunt extra punten winnen, maar soms ook halveren of niks krijgen."
        : "Try tapping the wheel above! You can win bonus points, double them, halve them, or get nothing.",
    },
    {
      badge: isNl ? "Speciale vraag 2" : "Special question 2",
      title: isNl ? "Puzzel: in de juiste volgorde zetten" : "Puzzle: put items in the right order",
      summary: isNl
        ? "Zet de kaartjes van boven naar beneden in de goede volgorde (1 is bovenaan). Gebruik de pijltjes ▲ en ▼ — u hoeft niet te slepen!"
        : "Put the cards in the right order from top to bottom (1 is at the top). Just tap the ▲ and ▼ arrows — no dragging needed!",
      tip: isNl
        ? "Staat alles goed? Vergeet niet op de paarse knop 'Volgorde Bevestigen' te drukken."
        : "All set? Remember to tap the purple button 'Confirm Order'.",
    },
    {
      badge: isNl ? "Speciale vraag 3" : "Special question 3",
      title: isNl ? "Schuifbalk: een getal kiezen" : "Slider: pick a number",
      summary: isNl
        ? "Schuif het ronde bolletje naar links of rechts tot het juiste getal in beeld staat. U mag het getal ook rustig aanpassen."
        : "Slide the circle left or right until the right number appears. Take your time adjusting it.",
      tip: isNl
        ? "Klaar? Druk daarna altijd op de knop 'Bevestig Getal' om uw antwoord in te leveren."
        : "Done? Always tap 'Confirm Number' afterwards to submit your answer.",
    },
    {
      badge: isNl ? "Helemaal klaar!" : "All set!",
      title: isNl ? "U bent er helemaal klaar voor" : "You are ready to play",
      summary: isNl
        ? "U weet nu precies hoe alles werkt. Het allerbelangrijkste is: rustig lezen, meedoen en vooral veel plezier hebben!"
        : "You now know exactly how everything works. Most importantly: read calmly, join in, and have fun!",
      tip: isNl
        ? "Tip: u kunt deze uitleg altijd opnieuw openen via de knop 'Hoe werkt het?' op het startscherm."
        : "Tip: you can always reopen this guide via 'How does it work?' on the home screen.",
    },
  ];

  const current = stepMeta[step];
  const progressPct = ((step + 1) / TOTAL_STEPS) * 100;

  const optionItems = [
    { label: isNl ? "Optie 1" : "Option 1", bg: "bg-rose-600", Icon: Triangle },
    { label: isNl ? "Optie 2" : "Option 2", bg: "bg-blue-600", Icon: Diamond },
    { label: isNl ? "Optie 3" : "Option 3", bg: "bg-amber-500 text-slate-950", Icon: Circle },
    { label: isNl ? "Optie 4" : "Option 4", bg: "bg-emerald-600", Icon: Square },
  ];

  const renderVisual = () => {
    // STEP 1: Homepage button mockup with lively tap animation
    if (step === 0) {
      return (
        <div className="bg-slate-100 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col items-center gap-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {isNl ? "Startscherm van Kahoti" : "Kahoti Home Screen"}
          </div>

          <div className="relative w-full max-w-sm">
            <motion.div
              animate={{ scale: [1, 1.03, 1] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              className="flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-4 border-amber-300 shadow-lg"
            >
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <Gamepad2 className="w-7 h-7" />
              </div>
              <div className="text-left">
                <div className="text-xl font-extrabold leading-tight">
                  {isNl ? "Meedoen aan Spel" : "Join Game"}
                </div>
                <div className="text-sm text-indigo-100">
                  {isNl ? "Druk op deze knop" : "Tap this button"}
                </div>
              </div>
            </motion.div>

            <motion.div
              animate={{ y: [0, -6, 0], rotate: [-2, 2, -2] }}
              transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -bottom-4 right-5 flex items-center gap-1.5 bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm px-3 py-1 rounded-full border-2 border-slate-950 shadow-sm"
            >
              <Hand className="w-4 h-4" />
              <span>{isNl ? "Hier tikken!" : "Tap here!"}</span>
            </motion.div>
          </div>

          <div className="w-full max-w-sm p-3.5 rounded-2xl bg-white/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-slate-400 text-sm font-semibold text-center mt-2">
            {isNl ? "Quizzen Beheren (alleen voor de spelleider)" : "Manage Quizzes (host only)"}
          </div>
        </div>
      );
    }

    // STEP 2: 6-digit PIN mockup with bouncy pop-in digits
    if (step === 1) {
      return (
        <div className="bg-slate-100 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 flex flex-col items-center gap-4">
          <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
            {isNl ? "Voorbeeld van een 6-cijferige code:" : "Example of a 6-digit code:"}
          </div>

          <div className="flex items-center justify-center gap-1.5 sm:gap-2">
            {SAMPLE_PIN.map((digit, idx) => {
              const filled = idx < pinCount;
              const isCurrent = idx === pinCount;
              return (
                <React.Fragment key={idx}>
                  {idx === 3 && (
                    <span className="w-3 h-1 rounded-full bg-slate-400 dark:bg-slate-600 mx-0.5" aria-hidden="true" />
                  )}
                  <motion.div
                    animate={
                      filled
                        ? { scale: [1.22, 1], y: [-4, 0] }
                        : isCurrent
                        ? { scale: [1, 1.07, 1] }
                        : { scale: 1 }
                    }
                    transition={
                      isCurrent && !filled
                        ? { duration: 0.9, repeat: Infinity }
                        : { duration: 0.28, ease: "easeOut" }
                    }
                    className={`w-11 h-14 sm:w-13 sm:h-16 rounded-xl flex items-center justify-center border-2 font-mono text-2xl sm:text-3xl font-extrabold tabular-nums transition-colors ${
                      filled
                        ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-200"
                        : isCurrent
                        ? "border-amber-400 bg-white dark:bg-slate-900 text-slate-400 ring-2 ring-amber-300"
                        : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-300"
                    }`}
                  >
                    {filled ? digit : "·"}
                  </motion.div>
                </React.Fragment>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2 w-full max-w-[240px]">
            {["1", "2", "3", "4", "5", "6"].map((num) => {
              const highlight = pinCount > 0 && SAMPLE_PIN[pinCount - 1] === num;
              return (
                <motion.div
                  key={num}
                  animate={highlight ? { scale: 0.9 } : { scale: 1 }}
                  transition={{ duration: 0.16 }}
                  className={`h-11 rounded-xl border-2 flex items-center justify-center text-lg font-extrabold font-mono transition-colors ${
                    highlight
                      ? "bg-indigo-600 border-indigo-700 text-white shadow-md"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                  }`}
                >
                  {num}
                </motion.div>
              );
            })}
          </div>
        </div>
      );
    }

    // STEP 3: Real interactive character maker matching QuizJoin
    if (step === 2) {
      return (
        <div className="space-y-3">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <RealCharacterMakerDemo lang={lang} />
          </motion.div>
          <motion.div
            animate={{ scale: [1, 1.02, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold text-sm sm:text-base text-center border border-emerald-700"
          >
            {isNl ? "Druk daarna op: Spel binnengaan →" : "Then tap: Enter game →"}
          </motion.div>
        </div>
      );
    }

    // STEP 4: Normal multiple choice + True/False mockup with cycling active highlight
    if (step === 3) {
      return (
        <div className="bg-slate-100 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            {optionItems.map((opt, idx) => {
              const Icon = opt.Icon;
              const isActive = idx === activeOptionIdx;
              return (
                <motion.div
                  key={opt.label}
                  animate={isActive ? { scale: 1.05 } : { scale: 1 }}
                  transition={{ type: "spring", stiffness: 360, damping: 22 }}
                  className={`relative rounded-xl ${opt.bg} ${
                    opt.bg.includes("text-slate-950") ? "" : "text-white"
                  } p-3.5 flex items-center gap-2.5 font-extrabold text-base ${
                    isActive ? "ring-4 ring-amber-300 shadow-lg z-10" : "opacity-85"
                  }`}
                >
                  <Icon className="w-5 h-5 fill-current shrink-0" />
                  <span>{opt.label}</span>
                  {isActive && (
                    <motion.span
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="ml-auto w-6 h-6 rounded-full bg-amber-300 text-slate-950 flex items-center justify-center shrink-0"
                    >
                      <Hand className="w-3.5 h-3.5" />
                    </motion.span>
                  )}
                </motion.div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider text-center mb-2">
              {isNl ? "Of bij een Waar / Niet waar vraag:" : "Or on a True / False question:"}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-emerald-600 text-white py-3 text-center font-extrabold text-base">
                ✓ {isNl ? "Waar" : "True"}
              </div>
              <div className="rounded-xl bg-rose-600 text-white py-3 text-center font-extrabold text-base">
                ✕ {isNl ? "Niet waar" : "False"}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // STEP 5: Interactive Lucky Wheel preview with pulsing center & pop result
    if (step === 4) {
      return (
        <div className="bg-slate-950 border-2 border-slate-800 rounded-2xl p-5 flex flex-col items-center gap-3 text-center">
          <button
            type="button"
            onClick={spinDemoWheel}
            className="relative w-40 h-40 sm:w-44 sm:h-44 rounded-full cursor-pointer active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
            aria-label={isNl ? "Tik om het voorbeeldrad te draaien" : "Tap to spin sample wheel"}
          >
            <motion.div
              aria-hidden="true"
              animate={isWheelSpinning ? { y: [0, 3, 0] } : { y: 0 }}
              transition={isWheelSpinning ? { duration: 0.14, repeat: Infinity } : {}}
              className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[16px] border-l-transparent border-r-transparent border-t-amber-300 z-20"
            />
            <div
              className="w-full h-full rounded-full border-4 border-amber-300 shadow-lg will-change-transform"
              style={{
                transform: `rotate(${demoWheelAngle}deg)`,
                transition: "transform 0.9s cubic-bezier(0.16, 1, 0.3, 1)",
                background:
                  "conic-gradient(#6366f1 0deg 60deg, #10b981 60deg 120deg, #f59e0b 120deg 180deg, #e11d48 180deg 240deg, #0ea5e9 240deg 300deg, #475569 300deg 360deg)",
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
              <motion.div
                animate={!isWheelSpinning ? { scale: [1, 1.09, 1] } : { scale: 0.95 }}
                transition={!isWheelSpinning ? { duration: 1.5, repeat: Infinity, ease: "easeInOut" } : {}}
                className="w-16 h-16 rounded-full bg-slate-950 border-4 border-amber-300 flex flex-col items-center justify-center text-amber-200 font-extrabold text-[11px] leading-tight"
              >
                <RotateCw className={`w-4 h-4 mb-0.5 ${isWheelSpinning ? "animate-spin" : ""}`} />
                {isNl ? "TIK!" : "TAP!"}
              </motion.div>
            </div>
          </button>

          <div className="min-h-[2.25rem] flex items-center justify-center">
            <AnimatePresence mode="wait">
              {demoWheelResult ? (
                <motion.span
                  key={demoWheelResult}
                  initial={{ scale: 0.5, opacity: 0, y: 6 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 20 }}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-300 text-slate-950 font-extrabold text-base"
                >
                  <Sparkles className="w-4 h-4" />
                  {isNl ? `Uitslag: ${demoWheelResult}` : `Result: ${demoWheelResult}`}
                </motion.span>
              ) : (
                <motion.span
                  key="prompt"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-sm font-semibold text-sky-200"
                >
                  {isWheelSpinning
                    ? isNl ? "Even draaien..." : "Spinning..."
                    : isNl ? "Tik op het rad om even te oefenen!" : "Tap the wheel to practice!"}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>
      );
    }

    // STEP 6: Interactive Puzzle Order preview with smooth layout glide!
    if (step === 5) {
      return (
        <div className="bg-slate-100 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-2.5">
          <div className="text-xs font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider text-center flex items-center justify-center gap-1.5 mb-1">
            <ListOrdered className="w-4 h-4" />
            <span>
              {puzzleSolved
                ? isNl ? "Super! Goede volgorde!" : "Great! Correct order!"
                : isNl
                ? "Oefen: zet van vroeg naar laat met ▲ / ▼"
                : "Practice: order from earliest to latest with ▲ / ▼"}
            </span>
          </div>

          <div className="space-y-2.5">
            {demoPuzzle.map((item, idx) => (
              <motion.div
                layout
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                key={item}
                className={`flex items-center justify-between gap-2 text-white rounded-xl px-3.5 py-2.5 border ${
                  puzzleSolved
                    ? "bg-gradient-to-r from-emerald-600 to-teal-600 border-emerald-300"
                    : "bg-gradient-to-r from-violet-600 to-purple-600 border-purple-400/40"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-black/25 flex items-center justify-center font-mono font-extrabold text-base shrink-0">
                    {idx + 1}
                  </span>
                  <span className="font-extrabold text-base sm:text-lg truncate">{item}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveDemoPuzzle(idx, idx - 1)}
                    disabled={idx === 0}
                    className="w-10 h-10 rounded-lg bg-white/20 hover:bg-white/30 active:scale-90 disabled:opacity-25 flex items-center justify-center cursor-pointer transition-all"
                    aria-label={isNl ? "Omhoog" : "Move up"}
                  >
                    <ChevronUp className="w-6 h-6" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveDemoPuzzle(idx, idx + 1)}
                    disabled={idx === demoPuzzle.length - 1}
                    className="w-10 h-10 rounded-lg bg-white/20 hover:bg-white/30 active:scale-90 disabled:opacity-25 flex items-center justify-center cursor-pointer transition-all"
                    aria-label={isNl ? "Omlaag" : "Move down"}
                  >
                    <ChevronDown className="w-6 h-6" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="pt-1">
            <motion.div
              animate={puzzleSolved ? { scale: [1, 1.04, 1] } : {}}
              transition={{ duration: 0.45 }}
              className={`w-full py-2.5 rounded-xl text-white text-center font-extrabold text-sm flex items-center justify-center gap-1.5 transition-colors ${
                puzzleSolved ? "bg-emerald-600" : "bg-purple-900 dark:bg-purple-800"
              }`}
            >
              <Check className="w-4 h-4" />
              {puzzleSolved
                ? isNl ? "Helemaal goed!" : "Perfect order!"
                : isNl ? "Volgorde Bevestigen" : "Confirm Order"}
            </motion.div>
          </div>
        </div>
      );
    }

    // STEP 7: Interactive Slider preview with bouncy number pop
    if (step === 6) {
      return (
        <div className="bg-slate-100 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col items-center gap-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-300 uppercase tracking-wider">
            <Sliders className="w-4 h-4" />
            <span>{isNl ? "Probeer de schuifbalk:" : "Try the slider:"}</span>
          </div>

          <motion.div
            key={demoSlider}
            initial={{ scale: 1.32, y: -4 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 450, damping: 20 }}
            className="text-5xl font-extrabold font-mono text-teal-600 dark:text-teal-300 tabular-nums"
          >
            {demoSlider}
          </motion.div>

          <div className="flex items-center gap-3 w-full max-w-sm">
            <button
              type="button"
              onClick={() => {
                sfx.playSelectAnswer();
                setDemoSlider((v) => Math.max(1, v - 1));
              }}
              className="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-900 dark:text-white cursor-pointer active:scale-90 transition-transform shrink-0"
              aria-label={isNl ? "Lager" : "Decrease"}
            >
              <Minus className="w-6 h-6" />
            </button>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={demoSlider}
              onChange={(e) => setDemoSlider(Number(e.target.value))}
              className="flex-1 h-4 accent-teal-600 cursor-pointer"
              aria-label={isNl ? "Voorbeeld schuifbalk" : "Sample slider"}
            />
            <button
              type="button"
              onClick={() => {
                sfx.playSelectAnswer();
                setDemoSlider((v) => Math.min(10, v + 1));
              }}
              className="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-900 dark:text-white cursor-pointer active:scale-90 transition-transform shrink-0"
              aria-label={isNl ? "Hoger" : "Increase"}
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>

          <div className="w-full max-w-sm py-3 rounded-xl bg-teal-600 text-white text-center font-extrabold text-base flex items-center justify-center gap-2">
            <Check className="w-5 h-5" />
            <span>
              {isNl ? `Bevestig Getal (${demoSlider})` : `Confirm Number (${demoSlider})`}
            </span>
          </div>
        </div>
      );
    }

    // STEP 8: Summary checklist with staggered celebratory pop-in
    return (
      <div className="bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-200 dark:border-emerald-800/70 rounded-2xl p-5 space-y-3 text-left">
        {[
          isNl ? "Tik op 'Meedoen aan Spel'" : "Tap 'Join Game'",
          isNl ? "Vul de 6 cijfers van de spelleider in" : "Type the host's 6-digit code",
          isNl ? "Kies een leuk poppetje en typ uw naam" : "Pick a fun character and type your name",
          isNl ? "Speel mee met gewone én speciale vragen!" : "Enjoy normal and special questions!",
        ].map((line, idx) => (
          <motion.div
            key={line}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.08 + idx * 0.1, type: "spring", stiffness: 320, damping: 24 }}
            className="flex items-center gap-3"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.14 + idx * 0.1, type: "spring", stiffness: 420, damping: 18 }}
              className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0"
            >
              <Check className="w-5 h-5" />
            </motion.div>
            <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {line}
            </span>
          </motion.div>
        ))}
      </div>
    );
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={isNl ? "Uitleg: hoe werkt het spel" : "Tutorial: how the game works"}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-[210] h-[100dvh] bg-slate-950/85 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 26 }}
        className="w-full max-w-xl max-h-[94dvh] bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl flex flex-col overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider leading-none">
                {isNl
                  ? `Stap ${step + 1} van ${TOTAL_STEPS} · ${current.badge}`
                  : `Step ${step + 1} of ${TOTAL_STEPS} · ${current.badge}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-sm font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
            <span>{isNl ? "Sluiten" : "Close"}</span>
          </button>
        </div>

        {/* Smooth top progress bar */}
        <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 shrink-0 overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-500"
            animate={{ width: `${progressPct}%` }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
          />
        </div>

        {/* Clickable step dots */}
        <div className="flex items-center justify-center gap-1.5 px-5 pt-3 pb-1 shrink-0">
          {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => goToStep(idx)}
              aria-label={isNl ? `Ga naar stap ${idx + 1}` : `Go to step ${idx + 1}`}
              className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                idx === step
                  ? "w-8 bg-indigo-600 dark:bg-indigo-400"
                  : idx < step
                  ? "w-2.5 bg-emerald-500"
                  : "w-2.5 bg-slate-300 dark:bg-slate-700"
              }`}
            />
          ))}
        </div>

        {/* Scrollable body with directional slide transition */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 sm:px-7 py-4">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={STEP_TRANSITION_VARIANTS}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
              <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 dark:text-white leading-tight text-center">
                {current.title}
              </h2>

              {renderVisual()}

              <p className="text-base sm:text-lg text-slate-800 dark:text-slate-100 leading-relaxed font-medium text-center">
                {current.summary}
              </p>

              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/70 rounded-2xl px-4 py-3 text-sm sm:text-base font-semibold text-amber-950 dark:text-amber-100 text-center">
                {current.tip}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Big clear footer navigation */}
        <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center gap-3 shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => goToStep(step - 1)}
            disabled={step === 0}
            className="flex-1 min-h-[54px] px-4 rounded-2xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-extrabold text-base sm:text-lg inline-flex items-center justify-center gap-2 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap active:scale-95 transition-transform"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>{isNl ? "Vorige" : "Back"}</span>
          </button>

          {step < TOTAL_STEPS - 1 ? (
            <button
              type="button"
              onClick={() => goToStep(step + 1)}
              className="flex-1 min-h-[54px] px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-base sm:text-lg inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap active:scale-95 transition-transform"
            >
              <span>{isNl ? "Volgende" : "Next"}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onStartJoin) onStartJoin();
              }}
              className="flex-1 min-h-[54px] px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-base sm:text-lg inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap active:scale-95 transition-transform"
            >
              <Check className="w-5 h-5" />
              <span>{onStartJoin ? (isNl ? "Nu meedoen!" : "Join now!") : (isNl ? "Klaar!" : "Done!")}</span>
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
}
