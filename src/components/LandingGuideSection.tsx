import React, { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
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
} from "lucide-react";
import RealCharacterMakerDemo from "./RealCharacterMakerDemo";
import confetti from "../lib/pixelConfetti";
import { sfx } from "../soundManager";

interface LandingGuideSectionProps {
  lang?: "nl" | "en";
  onOpenModalTutorial: () => void;
  onStartJoin: () => void;
}

export default function LandingGuideSection({
  lang = "nl",
  onOpenModalTutorial,
  onStartJoin,
}: LandingGuideSectionProps) {
  const isNl = lang === "nl";

  const [isOpen, setIsOpen] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [wheelResult, setWheelResult] = useState<string | null>(null);
  const [demoPuzzle, setDemoPuzzle] = useState<string[]>([
    isNl ? "Ontbijt" : "Breakfast",
    isNl ? "Diner" : "Dinner",
    isNl ? "Lunch" : "Lunch",
  ]);
  const [demoSlider, setDemoSlider] = useState(5);
  const wheelTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setDemoPuzzle([
      isNl ? "Ontbijt" : "Breakfast",
      isNl ? "Diner" : "Dinner",
      isNl ? "Lunch" : "Lunch",
    ]);
  }, [isNl]);

  useEffect(() => {
    return () => {
      if (wheelTimerRef.current !== null) {
        clearTimeout(wheelTimerRef.current);
      }
    };
  }, []);

  const wheelPrizes = isNl
    ? ["+500 pt", "Verdubbel!", "+200 pt", "Halveer", "+1.000 pt", "Niks"]
    : ["+500 pt", "Double!", "+200 pt", "Half", "+1,000 pt", "Nothing"];

  const spinWheel = () => {
    if (wheelTimerRef.current !== null) {
      clearTimeout(wheelTimerRef.current);
    }
    sfx.playWheelTick(0.6);
    const slice = Math.floor(Math.random() * wheelPrizes.length);
    setWheelAngle((prev) => prev + 360 * 3 + slice * 60 + 25);
    setWheelResult(null);
    wheelTimerRef.current = window.setTimeout(() => {
      const won = wheelPrizes[wheelPrizes.length - 1 - (slice % wheelPrizes.length)];
      setWheelResult(won);
      const isGood = won.includes("+") || won.toLowerCase().includes("verdubbel") || won.toLowerCase().includes("double");
      if (isGood) {
        sfx.playCorrect();
        confetti({
          particleCount: 20,
          spread: 65,
          origin: { x: 0.5, y: 0.55 },
          colors: ["#fbbf24", "#34d399", "#38bdf8", "#ffffff"],
          zIndex: 120,
        });
      }
      wheelTimerRef.current = null;
    }, 900);
  };

  const correctPuzzleOrder = isNl
    ? ["Ontbijt", "Lunch", "Diner"]
    : ["Breakfast", "Lunch", "Dinner"];

  const movePuzzle = (from: number, to: number) => {
    if (to < 0 || to >= demoPuzzle.length) return;
    sfx.playSelectAnswer();
    setDemoPuzzle((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      if (next.every((val, idx) => val === correctPuzzleOrder[idx])) {
        sfx.playCorrect();
        confetti({
          particleCount: 16,
          spread: 58,
          origin: { x: 0.5, y: 0.6 },
          colors: ["#34d399", "#a78bfa", "#fde047"],
          zIndex: 120,
        });
      }
      return next;
    });
  };

  return (
    <section
      id="uitleg"
      className="w-full max-w-6xl mx-auto px-6 md:px-12 pt-8 pb-4 md:pt-12 md:pb-6 relative z-10"
    >
      {/* Closed-by-default accessible dropdown toggle */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="uitleg-content"
        className="w-full bg-white dark:bg-slate-900 hover:bg-emerald-50/60 dark:hover:bg-slate-800/90 border-2 border-emerald-300 dark:border-emerald-700/70 rounded-3xl p-5 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm hover:shadow-md transition-colors cursor-pointer text-center sm:text-left"
      >
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700/70 flex items-center justify-center shrink-0">
            <HelpCircle className="w-7 h-7 text-emerald-700 dark:text-emerald-300" />
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              {isNl ? "Stap-voor-stap uitleg" : "Step-by-step guide"}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-slate-900 dark:text-white leading-tight">
              {isNl ? "Zo doet u heel makkelijk mee" : "How to join in 3 easy steps"}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 font-medium">
              {isNl
                ? "Tik hier om de volledige uitleg te openen (PIN, karakter & speciale vragen)."
                : "Tap here to open the full guide (PIN, character & special questions)."}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[46px] rounded-full bg-emerald-600 text-white font-extrabold text-sm shrink-0">
          <span>
            {isOpen
              ? isNl
                ? "Sluit uitleg"
                : "Hide guide"
              : isNl
              ? "Open uitleg"
              : "Open guide"}
          </span>
          <ChevronDown
            className={`w-5 h-5 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {/* Expandable Guide Content with smooth accordion animation */}
      <AnimatePresence initial={false}>
      {isOpen && (
      <motion.div
        id="uitleg-content"
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: "auto" }}
        exit={{ opacity: 0, height: 0 }}
        transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
        className="overflow-hidden"
      >
      <div className="pt-8 space-y-12">
      {/* Part 1: 3 Big Visual Steps to Join */}
      <div className="space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
          {/* Step 1 */}
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06, duration: 0.35 }}
            className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col gap-4 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-indigo-600 text-white font-mono font-extrabold text-lg flex items-center justify-center shrink-0">
                1
              </span>
              <h3 className="text-xl font-extrabold font-display text-slate-900 dark:text-white leading-tight">
                {isNl ? "Meedoen aan een spel" : "Join a game"}
              </h3>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center gap-3 min-h-[156px]">
              <motion.div
                animate={{ scale: [1, 1.03, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className="w-full max-w-xs flex items-center gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-2 border-amber-300 shadow-sm"
              >
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-5 h-5" />
                </div>
                <span className="font-extrabold text-base leading-tight">
                  {isNl ? "Meedoen aan Spel" : "Join Game"}
                </span>
              </motion.div>
              <motion.span
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-200 text-slate-950 text-xs font-extrabold border border-amber-400"
              >
                <Hand className="w-3.5 h-3.5" />
                {isNl ? "Tik bovenaan op deze knop" : "Tap this button above"}
              </motion.span>
            </div>

            <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              {isNl
                ? "Druk op de paarse knop 'Meedoen aan Spel'. Vraag aan de spelleider om de 6 cijfers van de quiz."
                : "Tap the purple 'Join Game' button. Ask the host for the 6-digit game code."}
            </p>
          </motion.article>

          {/* Step 2 */}
          <article className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-indigo-600 text-white font-mono font-extrabold text-lg flex items-center justify-center shrink-0">
                2
              </span>
              <h3 className="text-xl font-extrabold font-display text-slate-900 dark:text-white leading-tight">
                {isNl ? "De 6 cijfers invoeren" : "Enter the 6 digits"}
              </h3>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center gap-3 min-h-[156px]">
              <div className="flex items-center gap-1.5">
                {["4", "8", "2", "9", "1", "5"].map((d, i) => (
                  <React.Fragment key={i}>
                    {i === 3 && (
                      <span className="w-2.5 h-0.5 bg-slate-400 mx-0.5 rounded-full" aria-hidden="true" />
                    )}
                    <span className="w-10 h-13 rounded-xl border-2 border-indigo-500 bg-indigo-50 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200 font-mono text-xl font-extrabold flex items-center justify-center tabular-nums">
                      {d}
                    </span>
                  </React.Fragment>
                ))}
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  {isNl ? "Plak code" : "Paste code"}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  {isNl ? "Wis" : "Clear"}
                </span>
              </div>
            </div>

            <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              {isNl
                ? "Tik één voor één op de grote cijfers op uw scherm. Na het 6e cijfer gaat u vanzelf door naar de volgende stap."
                : "Tap the big numbers on your screen one by one. After the 6th digit it continues automatically."}
            </p>
          </article>
        </div>

        {/* Step 3 - Spacious Full-Width Matching the Real Character Maker */}
        <article className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center gap-6 lg:gap-10 shadow-sm">
          <div className="lg:w-2/5 space-y-3 text-left">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-indigo-600 text-white font-mono font-extrabold text-lg flex items-center justify-center shrink-0">
                3
              </span>
              <h3 className="text-2xl font-extrabold font-display text-slate-900 dark:text-white leading-tight">
                {isNl ? "Uw poppetje & naam maken" : "Create your character & name"}
              </h3>
            </div>
            <p className="text-base sm:text-lg text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              {isNl
                ? "Dit is precies hetzelfde scherm als in het echte spel! Probeer het hiernaast rustig uit:"
                : "This is the exact same screen as in the real game! Try it out here:"}
            </p>
            <ul className="space-y-2 text-base text-slate-700 dark:text-slate-300 font-medium">
              <li className="flex items-center gap-2">
                <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{isNl ? "Kies een stijl, figuur of klik op 'Verras Me!'" : "Pick a style, figure, or tap 'Surprise Me!'"}</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{isNl ? "Typ uw naam of klik op 'Verzin Naam'" : "Type your name or tap 'Random Name'"}</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{isNl ? "Druk daarna op 'Spel binnengaan'" : "Then tap 'Enter game'"}</span>
              </li>
            </ul>
          </div>

          <div className="w-full lg:w-3/5 max-w-xl mx-auto">
            <RealCharacterMakerDemo lang={lang} />
          </div>
        </article>
      </div>

      {/* Part 2: Normal + Special Question Types */}
      <div className="space-y-6 pt-2">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h3 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 dark:text-white">
            {isNl ? "Zo werken alle vragen (ook de speciale)" : "How every question works"}
          </h3>
          <p className="text-base text-slate-700 dark:text-slate-300 font-medium">
            {isNl
              ? "U kunt het rad, de pijltjes en de schuifbalk hieronder meteen veilig uitproberen."
              : "You can safely try out the wheel, arrows, and slider right below."}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Card 1: Multiple choice & True/False */}
          <article className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col gap-4 shadow-sm">
            <h4 className="text-xl font-extrabold font-display text-slate-900 dark:text-white">
              {isNl ? "Gewone vraag & Waar / Niet waar" : "Normal question & True / False"}
            </h4>

            <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-rose-600 text-white p-3 flex items-center gap-2 font-extrabold text-sm sm:text-base">
                  <Triangle className="w-4 h-4 fill-current shrink-0" />
                  <span>{isNl ? "Optie 1" : "Option 1"}</span>
                </div>
                <div className="rounded-xl bg-blue-600 text-white p-3 flex items-center gap-2 font-extrabold text-sm sm:text-base ring-2 ring-amber-400">
                  <Diamond className="w-4 h-4 fill-current shrink-0" />
                  <span>{isNl ? "Optie 2" : "Option 2"}</span>
                </div>
                <div className="rounded-xl bg-amber-500 text-slate-950 p-3 flex items-center gap-2 font-extrabold text-sm sm:text-base">
                  <Circle className="w-4 h-4 fill-current shrink-0" />
                  <span>{isNl ? "Optie 3" : "Option 3"}</span>
                </div>
                <div className="rounded-xl bg-emerald-600 text-white p-3 flex items-center gap-2 font-extrabold text-sm sm:text-base">
                  <Square className="w-4 h-4 fill-current shrink-0" />
                  <span>{isNl ? "Optie 4" : "Option 4"}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="rounded-xl bg-emerald-600 text-white py-2 text-center font-extrabold text-sm">
                  ✓ {isNl ? "Waar" : "True"}
                </div>
                <div className="rounded-xl bg-rose-600 text-white py-2 text-center font-extrabold text-sm">
                  ✕ {isNl ? "Niet waar" : "False"}
                </div>
              </div>
            </div>

            <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              {isNl
                ? "Lees rustig de vraag en tik op één gekleurd vak dat klopt. Bij 'Waar / Niet waar' kiest u gewoon uit twee grote knoppen."
                : "Read the question and tap one colored button that matches. On 'True / False' there are just two big buttons."}
            </p>
          </article>

          {/* Card 2: Lucky Wheel (Interactive) */}
          <article className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col gap-4 shadow-sm">
            <h4 className="text-xl font-extrabold font-display text-slate-900 dark:text-white">
              {isNl ? "Speciaal: Het Rad (tik om te draaien)" : "Special: The Wheel (tap to spin)"}
            </h4>

            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center gap-3 min-h-[192px]">
              <button
                type="button"
                onClick={spinWheel}
                className="relative w-28 h-28 rounded-full cursor-pointer active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                aria-label={isNl ? "Tik om het voorbeeldrad te draaien" : "Tap to spin sample wheel"}
              >
                <div
                  aria-hidden="true"
                  className="absolute -top-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[8px] border-r-[8px] border-t-[13px] border-l-transparent border-r-transparent border-t-amber-300 z-20"
                />
                <div
                  className="w-full h-full rounded-full border-4 border-amber-300"
                  style={{
                    transform: `rotate(${wheelAngle}deg)`,
                    transition: "transform 0.9s cubic-bezier(0.16, 1, 0.3, 1)",
                    background:
                      "conic-gradient(#6366f1 0deg 60deg, #10b981 60deg 120deg, #f59e0b 120deg 180deg, #e11d48 180deg 240deg, #0ea5e9 240deg 300deg, #475569 300deg 360deg)",
                  }}
                />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                  <div className="w-12 h-12 rounded-full bg-slate-950 border-2 border-amber-300 flex flex-col items-center justify-center text-amber-200 font-extrabold text-[10px] leading-none">
                    <RotateCw className="w-3.5 h-3.5 mb-0.5" />
                    {isNl ? "TIK" : "TAP"}
                  </div>
                </div>
              </button>

              {wheelResult ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-300 text-slate-950 text-sm font-extrabold">
                  <Sparkles className="w-4 h-4" />
                  {wheelResult}
                </span>
              ) : (
                <span className="text-sm font-semibold text-sky-200">
                  {isNl ? "Tik op het rad om te proberen!" : "Tap the wheel to try!"}
                </span>
              )}
            </div>

            <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              {isNl
                ? "Ziet u een rad in beeld? Tik één keer midden op het rad. U kunt bonuspunten winnen, verdubbelen, halveren of soms niks krijgen."
                : "See a wheel on screen? Tap once on the wheel. You can win bonus points, double, halve, or sometimes get nothing."}
            </p>
          </article>

          {/* Card 3: Puzzle Order (Interactive Arrows) */}
          <article className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col gap-4 shadow-sm">
            <h4 className="text-xl font-extrabold font-display text-slate-900 dark:text-white flex items-center gap-2">
              <ListOrdered className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0" />
              <span>{isNl ? "Speciaal: Volgorde Puzzel" : "Special: Order Puzzle"}</span>
            </h4>

            <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
              {demoPuzzle.map((item, idx) => (
                <motion.div
                  layout
                  transition={{ type: "spring", stiffness: 380, damping: 28 }}
                  key={item}
                  className="flex items-center justify-between gap-2 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl px-3 py-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-black/25 flex items-center justify-center font-mono font-extrabold text-sm shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-extrabold text-base truncate">{item}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => movePuzzle(idx, idx - 1)}
                      disabled={idx === 0}
                      aria-label={isNl ? "Omhoog" : "Move up"}
                      className="w-9 h-9 rounded-lg bg-white/20 hover:bg-white/30 disabled:opacity-25 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronUp className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePuzzle(idx, idx + 1)}
                      disabled={idx === demoPuzzle.length - 1}
                      aria-label={isNl ? "Omlaag" : "Move down"}
                      className="w-9 h-9 rounded-lg bg-white/20 hover:bg-white/30 disabled:opacity-25 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronDown className="w-5 h-5" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>

            <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              {isNl
                ? "U hoeft niet te slepen! Gebruik gewoon de pijltjes ▲ en ▼ om alles op volgorde te zetten en druk daarna op 'Volgorde Bevestigen'."
                : "No dragging needed! Just tap the ▲ and ▼ arrows to order items, then tap 'Confirm Order'."}
            </p>
          </article>

          {/* Card 4: Slider (Interactive) */}
          <article className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col gap-4 shadow-sm">
            <h4 className="text-xl font-extrabold font-display text-slate-900 dark:text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>{isNl ? "Speciaal: Schuifbalk" : "Special: Slider"}</span>
            </h4>

            <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center gap-3 min-h-[168px]">
              <motion.div
                key={demoSlider}
                initial={{ scale: 1.28, y: -3 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 440, damping: 20 }}
                className="text-4xl font-extrabold font-mono text-teal-600 dark:text-teal-300 tabular-nums"
              >
                {demoSlider}
              </motion.div>
              <div className="flex items-center gap-2.5 w-full">
                <button
                  type="button"
                  onClick={() => setDemoSlider((v) => Math.max(1, v - 1))}
                  aria-label={isNl ? "Lager" : "Decrease"}
                  className="w-11 h-11 rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-900 dark:text-white cursor-pointer shrink-0"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={demoSlider}
                  onChange={(e) => setDemoSlider(Number(e.target.value))}
                  aria-label={isNl ? "Voorbeeld schuifbalk" : "Sample slider"}
                  className="flex-1 h-4 accent-teal-600 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setDemoSlider((v) => Math.min(10, v + 1))}
                  aria-label={isNl ? "Hoger" : "Increase"}
                  className="w-11 h-11 rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-900 dark:text-white cursor-pointer shrink-0"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              <div className="w-full py-2 rounded-xl bg-teal-600 text-white font-extrabold text-sm text-center inline-flex items-center justify-center gap-1.5">
                <Check className="w-4 h-4" />
                <span>{isNl ? `Bevestig Getal (${demoSlider})` : `Confirm Number (${demoSlider})`}</span>
              </div>
            </div>

            <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              {isNl
                ? "Schuif het bolletje naar links of rechts (of gebruik de - en + knoppen). Druk daarna altijd op 'Bevestig Getal'."
                : "Slide the handle left or right (or use - and +). Always tap 'Confirm Number' afterwards."}
            </p>
          </article>
        </div>
      </div>

      {/* Clear Action Strip */}
      <div className="bg-indigo-50 dark:bg-indigo-950/50 border-2 border-indigo-200 dark:border-indigo-800/70 rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-center sm:text-left">
          <h4 className="text-xl font-extrabold font-display text-slate-900 dark:text-white">
            {isNl ? "Liever stap voor stap op één scherm?" : "Prefer one step at a time?"}
          </h4>
          <p className="text-base text-slate-700 dark:text-slate-300 font-medium">
            {isNl
              ? "Open de grote scherm-voor-scherm uitleg of doe meteen mee aan een spel."
              : "Open the large screen-by-screen guide or jump straight into a game."}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenModalTutorial}
            className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-2 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-200 font-extrabold text-sm sm:text-base inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
          >
            <HelpCircle className="w-5 h-5" />
            <span>{isNl ? "Grote uitleg openen" : "Open full guide"}</span>
          </button>
          <button
            type="button"
            onClick={onStartJoin}
            className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm sm:text-base inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
          >
            <span>{isNl ? "Nu meedoen" : "Join now"}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
      </div>
      </motion.div>
      )}
      </AnimatePresence>
    </section>
  );
}
