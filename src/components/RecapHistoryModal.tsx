import React, { useState } from "react";
import { createPortal } from "react-dom";
import { History, Play, Trash2, X } from "lucide-react";
import {
  QuizRecapData,
  computeRecapSummary,
  deleteSavedRecap,
  formatReactionSeconds,
  listSavedRecaps,
} from "../recapStorage";
import QuizRecapCinematic from "./QuizRecapCinematic";

interface RecapHistoryModalProps {
  lang?: "nl" | "en";
  onClose: () => void;
  onChanged?: () => void;
}

export default function RecapHistoryModal({
  lang = "nl",
  onClose,
  onChanged,
}: RecapHistoryModalProps) {
  const isNl = lang === "nl";
  const [items, setItems] = useState<QuizRecapData[]>(() => listSavedRecaps());
  const [selected, setSelected] = useState<QuizRecapData | null>(null);

  if (typeof document === "undefined") return null;

  const handleDelete = (e: React.MouseEvent, item: QuizRecapData) => {
    e.stopPropagation();
    deleteSavedRecap(item.sessionId, item.playerUid);
    const next = listSavedRecaps();
    setItems(next);
    onChanged?.();
  };

  if (selected) {
    const fallbackTotal = selected.totalQuestions || selected.entries.length;
    const fallbackScore =
      selected.finalScore ??
      selected.entries.reduce((sum, e) => sum + (e.pointsDelta || 0), 0);
    return (
      <QuizRecapCinematic
        recap={selected}
        quizTitle={selected.quizTitle || "Quiz"}
        playerName={selected.playerName || (isNl ? "Speler" : "Player")}
        playerAvatarUrl={selected.playerAvatarUrl}
        isVerified={selected.isVerified}
        totalQuestions={fallbackTotal}
        finalScore={fallbackScore}
        finalRank={selected.finalRank ?? null}
        totalPlayers={selected.totalPlayers ?? 0}
        lang={lang}
        onClose={() => setSelected(null)}
      />
    );
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isNl ? "Eerdere Recaps" : "Past Recaps"}
      className="fixed inset-0 h-[100dvh] z-[230] bg-slate-950/92 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[85dvh] flex flex-col bg-[#090d20] border-[3px] border-amber-300 text-white pixel-box-gold overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-black/90 border-b-2 border-white/15">
          <div className="flex items-center gap-2.5 min-w-0">
            <History className="w-5 h-5 text-amber-300 shrink-0" />
            <h2
              style={{ fontFamily: "var(--font-pixel)" }}
              className="text-xs sm:text-sm text-amber-300 uppercase tracking-wider truncate"
            >
              {isNl ? "Eerdere Recaps" : "Past Recaps"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isNl ? "Sluiten" : "Close"}
            className="w-9 h-9 bg-slate-900 hover:bg-slate-800 border-2 border-white/40 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p
                style={{ fontFamily: "var(--font-pixel)" }}
                className="text-[10px] text-white/70"
              >
                {isNl ? "Nog geen recaps" : "No recaps yet"}
              </p>
              <p className="text-xs font-mono text-white/50">
                {isNl
                  ? "Speel een quiz om je eerste recap op te slaan."
                  : "Play a quiz to save your first recap."}
              </p>
            </div>
          ) : (
            items.map((item) => {
              const score =
                item.finalScore ??
                item.entries.reduce((sum, e) => sum + (e.pointsDelta || 0), 0);
              const summary = computeRecapSummary(item, {
                totalQuestions: item.totalQuestions || item.entries.length,
                finalScore: score,
                finalRank: item.finalRank ?? null,
                totalPlayers: item.totalPlayers ?? 0,
              });
              const dateLabel = item.updatedAt
                ? new Date(item.updatedAt).toLocaleDateString(isNl ? "nl-NL" : "en-US", {
                    day: "numeric",
                    month: "short",
                  })
                : "";

              return (
                <button
                  key={`${item.sessionId}_${item.playerUid}`}
                  type="button"
                  onClick={() => setSelected(item)}
                  className="w-full text-left bg-slate-950 hover:bg-slate-900 border-2 border-white/25 hover:border-cyan-300 p-3.5 flex items-center gap-3 transition-colors cursor-pointer"
                >
                  {item.playerAvatarUrl ? (
                    <img
                      src={item.playerAvatarUrl}
                      alt={item.playerName}
                      className="w-12 h-12 border-2 border-amber-300 object-cover bg-slate-900 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 border-2 border-amber-300 bg-slate-900 shrink-0" />
                  )}

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        style={{ fontFamily: "var(--font-pixel)" }}
                        className="text-[9px] text-white truncate"
                      >
                        {item.quizTitle || "Quiz"}
                      </p>
                      <span className="text-[10px] font-mono text-white/50 shrink-0">
                        {dateLabel}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono font-bold">
                      {item.finalRank != null && (
                        <span className="text-amber-300">#{item.finalRank}</span>
                      )}
                      <span className="text-emerald-300">
                        {summary.accuracyPct}%
                      </span>
                      <span className="text-cyan-300">
                        {formatReactionSeconds(summary.avgReactionMs, lang)}
                      </span>
                      <span className="text-white/75 tabular-nums">
                        {score.toLocaleString("nl-NL")} pt
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="w-8 h-8 bg-cyan-300 text-slate-950 border-2 border-white flex items-center justify-center">
                      <Play className="w-3.5 h-3.5 fill-current" />
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, item)}
                      aria-label={isNl ? "Verwijderen" : "Delete"}
                      className="w-8 h-8 bg-slate-900 hover:bg-rose-950 border-2 border-white/25 hover:border-rose-400 text-white/60 hover:text-rose-300 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
