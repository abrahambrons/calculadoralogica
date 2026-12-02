/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import { BookOpen, Calculator, CircleDot, GitCommitHorizontal } from "lucide-react";
import {
  AlgebraMode,
  HistoryItem,
  SimplificationResult,
  parseExpression,
  simplifyExpression
} from "./engine/setAlgebra";
import { CalculatorPanel } from "./components/CalculatorPanel";
import { StepWorkbench, WorkbenchTab } from "./components/StepWorkbench";
import { VennAndTruth } from "./components/VennAndTruth";

const STORAGE_KEY = "set_logic_simplifier_history_v3";

const DEFAULT_EXPR: Record<AlgebraMode, string> = {
  sets: "¬(A ∪ B) ∩ A",
  logic: "P ∨ ¬(¬R ∨ P) ∨ R"
};

type MobileNavTab = "calc" | "steps" | "venn" | "laws";

function computeInitialResult(mode: AlgebraMode): SimplificationResult | null {
  const parsed = parseExpression(DEFAULT_EXPR[mode], mode);
  return parsed.ast ? simplifyExpression(parsed.ast, mode) : null;
}

export default function App() {
  const [mode, setMode] = useState<AlgebraMode>("sets");
  const [inputValue, setInputValue] = useState(DEFAULT_EXPR.sets);
  const [result, setResult] = useState<SimplificationResult | null>(() => computeInitialResult("sets"));
  const [mobileTab, setMobileTab] = useState<MobileNavTab>("calc");
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchTab>("inspector");
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved) as Partial<HistoryItem>[];
      return parsed
        .filter((h) => typeof h.initial === "string" && typeof h.final === "string")
        .map((h) => ({
          mode: h.mode === "logic" ? "logic" : "sets",
          initial: h.initial as string,
          final: h.final as string,
          steps: typeof h.steps === "number" ? h.steps : 0
        }));
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [history]);

  const handleSimplify = useCallback(
    (exprOverride?: string, recordHistory = true, modeOverride?: AlgebraMode) => {
      const activeMode = modeOverride ?? mode;
      const targetExpr = exprOverride !== undefined ? exprOverride : inputValue;
      if (exprOverride !== undefined) {
        setInputValue(exprOverride);
      }

      const parsed = parseExpression(targetExpr, activeMode);
      if (!parsed.ast) return;

      const nextResult = simplifyExpression(parsed.ast, activeMode);
      setResult(nextResult);

      if (recordHistory) {
        setHistory((prev) => {
          const filtered = prev.filter(
            (h) => !(h.mode === activeMode && h.initial === nextResult.initialStr)
          );
          return [
            {
              mode: activeMode,
              initial: nextResult.initialStr,
              final: nextResult.finalStr,
              steps: nextResult.steps.length
            },
            ...filtered
          ].slice(0, 10);
        });
      }
    },
    [inputValue, mode]
  );

  const handleModeChange = useCallback(
    (nextMode: AlgebraMode) => {
      if (nextMode === mode) return;
      setMode(nextMode);
      handleSimplify(DEFAULT_EXPR[nextMode], false, nextMode);
    },
    [mode, handleSimplify]
  );

  const handleClear = useCallback(() => {
    setInputValue("");
  }, []);

  const handleResetExample = useCallback(() => {
    handleSimplify(DEFAULT_EXPR[mode], false, mode);
  }, [handleSimplify, mode]);

  const handleLoadHistory = useCallback(
    (item: HistoryItem) => {
      setMode(item.mode);
      handleSimplify(item.initial, true, item.mode);
      setWorkbenchTab("inspector");
      setMobileTab("steps");
    },
    [handleSimplify]
  );

  const handleMobileNav = (tab: MobileNavTab) => {
    setMobileTab(tab);
    if (tab === "steps") setWorkbenchTab("inspector");
    if (tab === "laws") setWorkbenchTab("laws");
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className="container flex flex-col lg:grid lg:grid-cols-12 gap-3.5">
        <div
          className={`lg:col-span-4 lg:min-h-0 ${
            mobileTab === "calc" ? "block" : "hidden lg:block"
          }`}
        >
          <CalculatorPanel
            mode={mode}
            onModeChange={handleModeChange}
            inputValue={inputValue}
            onInputChange={setInputValue}
            onSimplify={(ex) => handleSimplify(ex, true)}
            onClear={handleClear}
            onReset={handleResetExample}
            result={result}
          />
        </div>

        {result && (
          <div
            className={`lg:col-span-4 lg:min-h-0 ${
              mobileTab === "steps" || mobileTab === "laws" ? "block" : "hidden lg:block"
            }`}
          >
            <StepWorkbench
              result={result}
              history={history}
              forcedTab={workbenchTab}
              onTabChange={setWorkbenchTab}
              onTryExample={(expr) => {
                handleSimplify(expr, true);
                setWorkbenchTab("inspector");
                setMobileTab("steps");
              }}
              onLoadHistory={handleLoadHistory}
              onClearHistory={() => setHistory([])}
            />
          </div>
        )}

        {result && (
          <div
            className={`lg:col-span-4 lg:min-h-0 ${
              mobileTab === "venn" ? "block" : "hidden lg:block"
            }`}
          >
            <VennAndTruth result={result} />
          </div>
        )}
      </main>

      <nav className="bottom-nav" aria-label="Navegación">
        <button
          type="button"
          onClick={() => handleMobileNav("calc")}
          className={`nav-item ${mobileTab === "calc" ? "active" : ""}`}
        >
          <Calculator className="w-5 h-5" strokeWidth={mobileTab === "calc" ? 2.2 : 1.75} />
          <span>Calculadora</span>
        </button>

        <button
          type="button"
          onClick={() => handleMobileNav("steps")}
          className={`nav-item ${mobileTab === "steps" ? "active" : ""}`}
        >
          <GitCommitHorizontal className="w-5 h-5" strokeWidth={mobileTab === "steps" ? 2.2 : 1.75} />
          <span>Pasos</span>
        </button>

        <button
          type="button"
          onClick={() => handleMobileNav("venn")}
          className={`nav-item ${mobileTab === "venn" ? "active" : ""}`}
        >
          <CircleDot className="w-5 h-5" strokeWidth={mobileTab === "venn" ? 2.2 : 1.75} />
          <span>{mode === "logic" ? "Tabla" : "Venn"}</span>
        </button>

        <button
          type="button"
          onClick={() => handleMobileNav("laws")}
          className={`nav-item ${mobileTab === "laws" ? "active" : ""}`}
        >
          <BookOpen className="w-5 h-5" strokeWidth={mobileTab === "laws" ? 2.2 : 1.75} />
          <span>Leyes</span>
        </button>
      </nav>
    </MotionConfig>
  );
}
