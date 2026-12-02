import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  SkipBack,
  Trash2
} from "lucide-react";
import { HistoryItem, LAWS_CATALOG, SimplificationResult } from "../engine/setAlgebra";
import { AstExpression, MathFormula } from "./AstExpression";

interface StepWorkbenchProps {
  result: SimplificationResult;
  history: HistoryItem[];
  onTryExample: (expr: string) => void;
  onLoadHistory: (item: HistoryItem) => void;
  onClearHistory: () => void;
  forcedTab?: WorkbenchTab;
  onTabChange?: (tab: WorkbenchTab) => void;
}

export type WorkbenchTab = "inspector" | "trace" | "laws" | "history";

function describeNatural(result: SimplificationResult): string {
  const activeCount = result.originalVector
    ? result.originalVector.filter((b) => b === 1).length
    : 0;
  const total = result.originalVector ? result.originalVector.length : 0;

  if (result.mode === "logic") {
    if (result.finalStr === "V" || (total > 0 && activeCount === total)) {
      return "Tautología (siempre V)";
    }
    if (result.finalStr === "F" || (total > 0 && activeCount === 0)) {
      return "Contradicción (siempre F)";
    }
    if (result.finalAst.type === "VAR") {
      return `Contingencia · equivale a ${result.finalStr}`;
    }
    if (result.finalAst.type === "COMP" && result.finalAst.child.type === "VAR") {
      return `Contingencia · equivale a ¬${result.finalAst.child.name}`;
    }
    return total > 0
      ? `Contingencia · ${activeCount} de ${total} filas en V`
      : "Expresión lógica simplificada";
  }

  if (result.finalStr === "∅") {
    return "Conjunto vacío (ningún elemento pertenece)";
  }
  if (result.finalStr === "U") {
    return "Conjunto universo (todos los elementos pertenecen)";
  }
  if (result.finalAst.type === "VAR") {
    return `Equivale al conjunto ${result.finalStr}`;
  }
  if (result.finalAst.type === "COMP" && result.finalAst.child.type === "VAR") {
    return `Complemento ¬${result.finalAst.child.name}`;
  }
  return total > 0
    ? `${activeCount} de ${total} regiones activas (${result.vars.join(", ")})`
    : "Expresión simplificada";
}

export const StepWorkbench: React.FC<StepWorkbenchProps> = ({
  result,
  history,
  onTryExample,
  onLoadHistory,
  onClearHistory,
  forcedTab,
  onTabChange
}) => {
  const [internalTab, setInternalTab] = useState<WorkbenchTab>("inspector");
  const activeTab = forcedTab ?? internalTab;
  const setActiveTab = (tab: WorkbenchTab) => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };

  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const steps = result.steps;
  const mode = result.mode;

  useEffect(() => {
    setActiveStepIdx(0);
    setIsPlaying(false);
  }, [result.initialStr, result.finalStr, result.mode, steps.length]);

  useEffect(() => {
    if (!isPlaying || steps.length === 0) return;
    const timer = window.setInterval(() => {
      setActiveStepIdx((prev) => {
        if (prev >= steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1500);
    return () => window.clearInterval(timer);
  }, [isPlaying, steps.length]);

  const currentStep = steps[Math.min(activeStepIdx, Math.max(0, steps.length - 1))];

  const lawCounts: Record<string, number> = {};
  for (const s of steps) {
    lawCounts[s.lawId] = (lawCounts[s.lawId] || 0) + 1;
  }

  const tabs = [
    { id: "inspector" as const, label: "Pasos" },
    { id: "trace" as const, label: `Libro (${steps.length})` },
    { id: "laws" as const, label: "Leyes" },
    { id: "history" as const, label: "Historial" }
  ];

  return (
    <section
      id="pasos"
      aria-labelledby="heading-pasos"
      className="card flex flex-col gap-3 lg:h-full lg:min-h-0 overflow-hidden"
    >
      {/* Cabecera simple */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 id="heading-pasos" className="text-base font-semibold text-[var(--text-primary)] m-0">
            Derivación
          </h2>
          <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">{describeNatural(result)}</p>
        </div>

        {result.alternative && (
          <span className="px-2 py-0.5 bg-[var(--accent-soft)] text-[var(--accent)] rounded-md text-xs font-semibold whitespace-nowrap">
            Alt: <MathFormula text={result.alternative.expr} mode={mode} />
          </span>
        )}
      </div>

      {/* Pestañas planas */}
      <div className="grid grid-cols-4 gap-1 bg-[var(--bg-surface-soft)] p-1 rounded-[var(--radius-btn)] shrink-0" role="tablist">
        {tabs.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`relative min-h-[36px] px-2 rounded-[9px] text-xs font-semibold whitespace-nowrap truncate transition-colors ${
                selected ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)]"
              }`}
            >
              {selected && (
                <motion.span
                  layoutId="workbenchCleanTab"
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 bg-[var(--bg-surface)] rounded-[9px]"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Contenido con scroll interno limpio */}
      <div className="flex-1 lg:overflow-y-auto lg:min-h-0">
        {activeTab === "inspector" && (
          steps.length === 0 ? (
            <div className="py-2 space-y-2">
              <div className="bg-[var(--bg-surface-soft)] rounded-[var(--radius-btn)] p-3 text-lg text-[var(--text-primary)]">
                <AstExpression node={result.finalAst} mode={mode} />
              </div>
              <p className="text-sm text-[var(--text-secondary)] m-0">
                La expresión ya se encuentra en su forma más simple.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                  Paso {activeStepIdx + 1} de {steps.length}
                </span>
                <span className="text-xs font-semibold text-[var(--accent)] truncate">
                  {currentStep?.lawName}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Controles de navegación paso a paso">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  disabled={activeStepIdx === 0}
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveStepIdx(0);
                  }}
                  className="min-h-[40px] px-2 bg-[var(--bg-surface-soft)] disabled:opacity-40 disabled:cursor-not-allowed rounded-[var(--radius-btn)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center justify-center gap-1"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Inicio</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  disabled={activeStepIdx === 0}
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveStepIdx((i) => Math.max(0, i - 1));
                  }}
                  className="min-h-[40px] px-2 bg-[var(--bg-surface-soft)] disabled:opacity-40 disabled:cursor-not-allowed rounded-[var(--radius-btn)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center justify-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Ant</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  disabled={activeStepIdx >= steps.length - 1}
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveStepIdx((i) => Math.min(steps.length - 1, i + 1));
                  }}
                  className="min-h-[40px] px-2 bg-[var(--bg-surface-soft)] disabled:opacity-40 disabled:cursor-not-allowed rounded-[var(--radius-btn)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center justify-center gap-1"
                >
                  <span>Sig</span>
                  <ChevronRight className="w-4 h-4" />
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    if (isPlaying) {
                      setIsPlaying(false);
                    } else {
                      if (activeStepIdx >= steps.length - 1) setActiveStepIdx(0);
                      setIsPlaying(true);
                    }
                  }}
                  className="min-h-[40px] px-2 bg-[var(--accent)] text-white rounded-[var(--radius-btn)] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? "Pausa" : "Play"}</span>
                </motion.button>
              </div>

              {/* Barra de progreso */}
              <div className="flex gap-1 items-center" aria-label="Progreso de pasos">
                {steps.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveStepIdx(i);
                    }}
                    aria-label={`Ir al paso ${i + 1}`}
                    className={`flex-1 h-1.5 rounded-full transition-colors duration-150 ${
                      i === activeStepIdx
                        ? "bg-[var(--accent)]"
                        : i < activeStepIdx
                        ? "bg-[var(--accent-soft)]"
                        : "bg-[var(--bg-surface-alt)]"
                    }`}
                  />
                ))}
              </div>

              <AnimatePresence mode="wait">
                {currentStep && (
                  <motion.div
                    key={`${result.initialStr}-${currentStep.index}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-2.5 pt-1"
                  >
                    <div className="bg-[var(--bg-surface-soft)] rounded-[var(--radius-btn)] p-3 space-y-2.5">
                      <div>
                        <span className="block text-[11px] font-medium text-[var(--text-secondary)] mb-0.5">
                          Expresión actual
                        </span>
                        <div className="text-base sm:text-[17px] leading-relaxed break-words text-[var(--text-primary)]">
                          <AstExpression
                            node={currentStep.beforeAst}
                            mode={mode}
                            highlightPath={currentStep.path}
                            variant="before"
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[var(--border)]">
                        <span className="block text-[11px] font-medium text-[var(--text-secondary)] mb-0.5">
                          Equivalente (≡)
                        </span>
                        <div className="text-base sm:text-[17px] leading-relaxed break-words text-[var(--text-primary)] flex items-baseline gap-1.5">
                          <span className="math-tex text-[var(--accent)] font-semibold shrink-0">≡</span>
                          <span>
                            <AstExpression
                              node={currentStep.afterAst}
                              mode={mode}
                              highlightPath={currentStep.path}
                              variant="after"
                            />
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed m-0">
                      <MathFormula text={currentStep.explanation} mode={mode} />
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        )}

        {activeTab === "trace" && (
          steps.length === 0 ? (
            <div className="py-2 space-y-2">
              <div className="text-base text-[var(--text-primary)]">
                <AstExpression node={result.finalAst} mode={mode} />
              </div>
              <p className="text-sm text-[var(--text-secondary)] m-0">
                No hubo pasos intermedios; la expresión ya estaba simplificada.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {/* Expresión inicial al estilo libro de estudio */}
              <div className="py-2 px-2 text-[15px] sm:text-base text-[var(--text-primary)] leading-relaxed break-words">
                <AstExpression node={result.initialAst} mode={mode} />
              </div>

              {steps.map((step, idx) => {
                const selected = idx === activeStepIdx;
                return (
                  <button
                    key={step.index}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveStepIdx(idx);
                      setActiveTab("inspector");
                    }}
                    className={`w-full text-left py-2 px-2 rounded-lg transition-colors flex flex-col gap-0.5 ${
                      selected ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--bg-surface-soft)]"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="text-[15px] sm:text-base leading-relaxed break-words text-[var(--text-primary)] flex items-baseline gap-1.5 min-w-0">
                        <span className="math-tex text-[var(--accent)] font-semibold shrink-0">≡</span>
                        <span className="min-w-0">
                          <AstExpression node={step.afterAst} mode={mode} highlightPath={step.path} variant="after" />
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--text-secondary)] italic shrink-0 text-right">
                        ({step.lawName})
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )
        )}

        {activeTab === "laws" && (
          <div className="divide-y divide-[var(--border)]">
            {LAWS_CATALOG.map((law) => {
              const used = lawCounts[law.id] || 0;
              const formula = mode === "logic" ? law.formulaLogic : law.formulaSets;
              const example = mode === "logic" ? law.exampleLogic : law.exampleSets;
              return (
                <div key={law.id} className="py-2.5 flex items-center justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                        {law.name}
                      </span>
                      {used > 0 && (
                        <span className="px-1.5 py-0.5 bg-[var(--positive-bg)] text-[var(--positive-fg)] rounded-md text-[11px] font-semibold tabular-nums">
                          ✓ {used}×
                        </span>
                      )}
                    </div>
                    <div className="text-xs sm:text-[13px] text-[var(--text-secondary)] truncate mt-0.5">
                      <MathFormula text={formula} mode={mode} />
                    </div>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => {
                      onTryExample(example);
                      setActiveTab("inspector");
                    }}
                    className="min-h-[34px] px-3 bg-[var(--accent-soft)] text-[var(--accent)] rounded-[var(--radius-btn)] text-xs font-semibold shrink-0"
                  >
                    Probar
                  </motion.button>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === "history" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                {history.length} {history.length === 1 ? "expresión" : "expresiones"}
              </span>
              <button
                type="button"
                onClick={onClearHistory}
                disabled={history.length === 0}
                className="min-h-[32px] px-2 text-xs font-semibold text-[var(--danger-fg)] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpiar</span>
              </button>
            </div>

            {history.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)] py-2">
                Aún no hay expresiones guardadas.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {history.map((item) => (
                  <div key={`${item.mode}-${item.initial}`} className="py-2.5 flex items-center justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm text-[var(--text-primary)] truncate">
                        <MathFormula text={item.initial} mode={item.mode} />{" "}
                        <span className="math-tex text-[var(--accent)] px-1">≡</span>{" "}
                        <strong className="font-semibold">
                          <MathFormula text={item.final} mode={item.mode} />
                        </strong>
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] tabular-nums mt-0.5">
                        {item.mode === "logic" ? "Lógica" : "Conjuntos"} · {item.steps}{" "}
                        {item.steps === 1 ? "paso" : "pasos"}
                      </div>
                    </div>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => {
                        onLoadHistory(item);
                        setActiveTab("inspector");
                      }}
                      className="min-h-[34px] px-3 bg-[var(--accent-soft)] text-[var(--accent)] rounded-[var(--radius-btn)] text-xs font-semibold shrink-0"
                    >
                      Cargar
                    </motion.button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
