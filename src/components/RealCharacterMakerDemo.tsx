import React, { useState } from "react";
import { Check, Dices, RefreshCw, Shuffle, Sparkles } from "lucide-react";
import {
  DICEBEAR_BACKGROUNDS,
  DICEBEAR_POPULAR_SEEDS,
  DICEBEAR_STYLES,
  getAvatarUrl,
  getDiceBearAvatarUrl,
  getRandomDiceBearConfig,
  getRandomFunNickname,
} from "../avatarUtils";

interface RealCharacterMakerDemoProps {
  lang?: "nl" | "en";
}

const EMOJI_SAMPLES = [
  { id: "lion_king", label: "Leeuw", baseIdx: 5, hatIdx: 1, accIdx: 0, gradIdx: 8 },
  { id: "cat_cool", label: "Kat", baseIdx: 4, hatIdx: 3, accIdx: 0, gradIdx: 2 },
  { id: "robot_pro", label: "Robot", baseIdx: 1, hatIdx: 4, accIdx: 0, gradIdx: 0 },
  { id: "panda_fun", label: "Panda", baseIdx: 11, hatIdx: 0, accIdx: 0, gradIdx: 5 },
  { id: "fox_smart", label: "Vos", baseIdx: 26, hatIdx: 2, accIdx: 0, gradIdx: 3 },
  { id: "owl_wise", label: "Uil", baseIdx: 38, hatIdx: 4, accIdx: 0, gradIdx: 6 },
];

export default function RealCharacterMakerDemo({
  lang = "nl",
}: RealCharacterMakerDemoProps) {
  const isNl = lang === "nl";
  const [mode, setMode] = useState<"dicebear" | "emoji">("dicebear");
  const [dbStyle, setDbStyle] = useState("bottts");
  const [dbSeed, setDbSeed] = useState("Sparky");
  const [dbBg, setDbBg] = useState("b6e3f4");
  const [customSeeds, setCustomSeeds] = useState<{ seed: string; name: string }[]>(
    DICEBEAR_POPULAR_SEEDS.bottts
  );
  const [emojiIdx, setEmojiIdx] = useState(0);
  const [nickname, setNickname] = useState(isNl ? "Oma Ria" : "Grandma Mary");

  const activeStyleObj = DICEBEAR_STYLES.find((s) => s.id === dbStyle) || DICEBEAR_STYLES[0];
  const selectedEmoji = EMOJI_SAMPLES[emojiIdx];

  const previewUrl =
    mode === "dicebear"
      ? getDiceBearAvatarUrl(dbStyle, dbSeed, dbBg)
      : getAvatarUrl(
          nickname,
          selectedEmoji.baseIdx,
          selectedEmoji.hatIdx,
          selectedEmoji.accIdx,
          selectedEmoji.gradIdx,
          0,
          0,
          0,
          0,
          0,
          0
        );

  const handleSurprise = () => {
    setMode("dicebear");
    const conf = getRandomDiceBearConfig();
    setDbStyle(conf.style);
    setDbSeed(conf.seed);
    setDbBg(conf.bg);
    setCustomSeeds(DICEBEAR_POPULAR_SEEDS[conf.style] || DICEBEAR_POPULAR_SEEDS.bottts);
    setNickname(conf.suggestedName);
  };

  const handleSelectStyle = (styleId: string) => {
    setDbStyle(styleId);
    const st = DICEBEAR_STYLES.find((s) => s.id === styleId);
    if (st?.defaultBg) setDbBg(st.defaultBg);
    const seeds = DICEBEAR_POPULAR_SEEDS[styleId] || DICEBEAR_POPULAR_SEEDS.bottts;
    setCustomSeeds(seeds);
    if (seeds.length > 0) setDbSeed(seeds[0].seed);
  };

  const handleShuffleSeeds = () => {
    const prefixes = ["Spark", "Nova", "Leo", "Max", "Zoe", "Sam", "Kai", "Luna", "Ace", "Pixel", "Rex", "Bolt"];
    const next = Array.from({ length: 8 }, () => {
      const p = prefixes[Math.floor(Math.random() * prefixes.length)];
      const num = Math.floor(Math.random() * 900 + 100);
      return { seed: `${p}_${num}`, name: `${p}${num}` };
    });
    setCustomSeeds(next);
    setDbSeed(next[0].seed);
  };

  const handleRollSeedWord = () => {
    const words = ["Baas", "Held", "Turbo", "Flits", "Koning", "Brein", "Spook", "Ninja", "Dino", "Pixel", "Raket"];
    setDbSeed(`${words[Math.floor(Math.random() * words.length)]}_${Math.floor(Math.random() * 900 + 100)}`);
  };

  return (
    <div className="w-full space-y-3 text-left">
      {/* Real Spotlight Card: round avatar inside gradient ring + Verras Me! + nickname */}
      <div className="relative overflow-hidden p-4 rounded-3xl bg-gradient-to-b from-indigo-50/80 via-white to-white dark:from-indigo-950/50 dark:via-slate-900 dark:to-slate-900 border border-indigo-200/80 dark:border-indigo-500/30 shadow-sm flex flex-col gap-3">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400" />

        <div className="flex items-center gap-3.5 pt-0.5">
          <button
            type="button"
            onClick={handleSurprise}
            className="relative shrink-0 cursor-pointer group"
            title={isNl ? "Klik voor een verrassing!" : "Click for a surprise!"}
          >
            <div className="p-1 rounded-full bg-gradient-to-tr from-indigo-500 via-violet-400 to-sky-400 shadow-lg shadow-indigo-500/20">
              <img
                src={previewUrl}
                alt={isNl ? "Voorbeeld karakter" : "Sample character"}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-white dark:border-slate-900 bg-slate-900 object-cover group-hover:scale-105 transition-transform"
              />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 p-1.5 bg-indigo-600 text-white rounded-full shadow-md border-2 border-white dark:border-slate-900">
              <Sparkles className="w-3 h-3" />
            </span>
          </button>

          <div className="flex flex-col items-start gap-1.5 flex-1 min-w-0">
            <button
              type="button"
              onClick={handleSurprise}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs sm:text-sm font-extrabold rounded-xl shadow-md shadow-indigo-600/20 active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap"
            >
              <Dices className="w-4 h-4 shrink-0" />
              <span>{isNl ? "Verras Me!" : "Surprise Me!"}</span>
            </button>
            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 font-medium leading-snug line-clamp-2">
              {mode === "dicebear"
                ? `${activeStyleObj.emoji} ${activeStyleObj.name} · ${activeStyleObj.description}`
                : `🎨 Emoji · ${selectedEmoji.label}`}
            </p>
          </div>
        </div>

        {/* Nickname input + Verzin Naam */}
        <div className="w-full space-y-1 pt-2.5 border-t border-slate-200/80 dark:border-white/10">
          <label className="text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400 block px-0.5">
            {isNl ? "Je Bijnaam" : "Your Nickname"}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={18}
              value={nickname}
              onChange={(e) => setNickname(e.target.value.replace(/[:|~]/g, ""))}
              placeholder={isNl ? "Bijv. Oma Ria" : "e.g. Grandma Mary"}
              className="flex-1 min-w-0 text-sm sm:text-base font-bold px-3.5 py-2 border border-slate-200 dark:border-slate-700/80 rounded-xl bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-indigo-500"
            />
            <button
              type="button"
              onClick={() => setNickname(getRandomFunNickname())}
              className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/70 text-indigo-700 dark:text-indigo-300 font-bold text-xs inline-flex items-center gap-1.5 border border-indigo-200/80 dark:border-indigo-700/50 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>{isNl ? "Verzin Naam" : "Random Name"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Real 2 Tabs: DiceBear Karakters vs Emoji Stijl */}
      <div className="flex rounded-2xl bg-slate-100 dark:bg-slate-950 p-1 border border-slate-200/80 dark:border-white/10 gap-1">
        <button
          type="button"
          onClick={() => setMode("dicebear")}
          className={`flex-1 py-2 text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
            mode === "dicebear"
              ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 shadow-sm border border-slate-200/70 dark:border-white/10"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <span>🐻</span>
          <span>{isNl ? "DiceBear Karakters" : "DiceBear Characters"}</span>
          <span className="text-[9px] bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-bold px-1.5 py-0.5 rounded-full">
            Top
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMode("emoji")}
          className={`flex-1 py-2 text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
            mode === "emoji"
              ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 shadow-sm border border-slate-200/70 dark:border-white/10"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <span>🎨</span>
          <span>{isNl ? "Emoji Stijl" : "Emoji Style"}</span>
        </button>
      </div>

      {mode === "dicebear" ? (
        <div className="space-y-2.5">
          {/* 1. Style Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isNl ? "1. Kies Karaktertype" : "1. Choose Style"}
              </span>
              <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded-full border border-purple-200/60 dark:border-purple-800/60">
                {DICEBEAR_STYLES.length} {isNl ? "stijlen" : "styles"}
              </span>
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {DICEBEAR_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleSelectStyle(st.id)}
                  className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                    dbStyle === st.id
                      ? "bg-purple-600 text-white shadow-xs"
                      : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-purple-300"
                  }`}
                >
                  <span>{st.emoji}</span>
                  <span>{st.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Quick Pick Gallery */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isNl ? "2. Kies je Karakter" : "2. Pick your Character"}
              </span>
              <button
                type="button"
                onClick={handleShuffleSeeds}
                className="text-[10px] font-bold text-purple-600 dark:text-purple-400 hover:text-purple-700 inline-flex items-center gap-1 cursor-pointer bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded-lg border border-purple-200/60 dark:border-purple-800/60 whitespace-nowrap"
              >
                <RefreshCw className="w-3 h-3" />
                <span>{isNl ? "Nieuwe Figuren" : "Shuffle"}</span>
              </button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 p-2 bg-slate-50/80 dark:bg-slate-950/40 rounded-2xl border border-slate-200/80 dark:border-slate-800">
              {customSeeds.slice(0, 6).map((item) => {
                const isSelected = dbSeed === item.seed;
                return (
                  <button
                    key={item.seed}
                    type="button"
                    onClick={() => setDbSeed(item.seed)}
                    className={`relative p-1.5 rounded-xl flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-purple-100 dark:bg-purple-900/60 border-2 border-purple-600 shadow-xs"
                        : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-purple-300"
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
                      <span className="absolute top-1 right-1 p-0.5 bg-purple-600 text-white rounded-full">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Character Seed Input */}
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block px-0.5">
              {isNl ? "3. Karakter Zaadje / Eigen Tekst" : "3. Character Seed / Text"}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={dbSeed}
                maxLength={25}
                onChange={(e) => setDbSeed(e.target.value.replace(/[:|~]/g, ""))}
                placeholder={isNl ? "Typ een woord..." : "Type a word..."}
                className="flex-1 min-w-0 text-xs font-bold px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-purple-500"
              />
              <button
                type="button"
                onClick={handleRollSeedWord}
                className="px-2.5 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 dark:bg-purple-950 dark:hover:bg-purple-900 text-purple-700 dark:text-purple-300 font-bold text-xs inline-flex items-center gap-1 cursor-pointer shrink-0 border border-purple-200 dark:border-purple-800"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>{isNl ? "Rol" : "Roll"}</span>
              </button>
            </div>
          </div>

          {/* 4. Background Color Palette */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block px-0.5">
              {isNl ? "4. Achtergrondkleur" : "4. Background Color"}
            </span>
            <div className="flex flex-wrap gap-2 pb-0.5">
              {DICEBEAR_BACKGROUNDS.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setDbBg(bg.hex)}
                  aria-label={bg.name}
                  title={bg.name}
                  className={`w-7 h-7 rounded-full shrink-0 cursor-pointer border border-white/50 dark:border-slate-700 flex items-center justify-center transition-transform ${bg.colorClass} ${
                    dbBg === bg.hex ? "ring-2 ring-purple-600 scale-110" : "opacity-90 hover:scale-105"
                  }`}
                >
                  {dbBg === bg.hex && <Check className="w-3 h-3 text-slate-900 dark:text-white stroke-[3]" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 p-2 bg-slate-50/80 dark:bg-slate-950/40 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          {EMOJI_SAMPLES.map((item, idx) => {
            const isSelected = idx === emojiIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setEmojiIdx(idx)}
                className={`relative p-1.5 rounded-xl flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                  isSelected
                    ? "bg-purple-100 dark:bg-purple-900/60 border-2 border-purple-600"
                    : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-purple-300"
                }`}
              >
                <img
                  src={getAvatarUrl(item.label, item.baseIdx, item.hatIdx, item.accIdx, item.gradIdx, 0, 0, 0, 0, 0, 0)}
                  alt={item.label}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 truncate max-w-full">
                  {item.label}
                </span>
                {isSelected && (
                  <span className="absolute top-1 right-1 p-0.5 bg-purple-600 text-white rounded-full">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
