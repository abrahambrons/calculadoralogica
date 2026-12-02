import React, { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, Delete, Equal, RotateCcw } from "lucide-react";
import {
  AlgebraMode,
  PRESET_EXAMPLES_LOGIC,
  PRESET_EXAMPLES_SETS,
  SimplificationResult,
  parseExpression
} from "../engine/setAlgebra";
import { AstExpression, MathFormula } from "./AstExpression";

interface CalculatorPanelProps {
  mode: AlgebraMode;
  onModeChange: (mode: AlgebraMode) => void;
  inputValue: string;
  onInputChange: (val: string) => void;
  onSimplify: (exprOverride?: string) => void;
  onClear: () => void;
  onReset: () => void;
  result: SimplificationResult | null;
}

interface KeyDef {
  label: string;
  sub?: string;
  insert?: string;
  action?: "backspace" | "clear";
  tone: "var" | "op" | "util" | "danger";
  ariaLabel: string;
}

const KEYPAD_SETS: KeyDef[][] = [
  [
    { label: "A", insert: "A", tone: "var", ariaLabel: "Conjunto A" },
    { label: "B", insert: "B", tone: "var", ariaLabel: "Conjunto B" },
    { label: "C", insert: "C", tone: "var", ariaLabel: "Conjunto C" },
    { label: "D", insert: "D", tone: "var", ariaLabel: "Conjunto D" },
    { label: "⌫", action: "backspace", tone: "danger", ariaLabel: "Borrar carácter" }
  ],
  [
    { label: "U", sub: "Univ", insert: "U", tone: "util", ariaLabel: "Universo U" },
    { label: "∅", sub: "0", insert: "∅", tone: "util", ariaLabel: "Conjunto vacío" },
    { label: "(", insert: "(", tone: "util", ariaLabel: "Abrir paréntesis" },
    { label: ")", insert: ")", tone: "util", ariaLabel: "Cerrar paréntesis" },
    { label: "AC", action: "clear", tone: "danger", ariaLabel: "Limpiar todo" }
  ],
  [
    { label: "¬", sub: "~", insert: "¬", tone: "op", ariaLabel: "Complemento prefijo" },
    { label: "∪", sub: "u", insert: " ∪ ", tone: "op", ariaLabel: "Unión" },
    { label: "∩", sub: "n", insert: " ∩ ", tone: "op", ariaLabel: "Intersección" },
    { label: "∖", sub: "\\", insert: " ∖ ", tone: "op", ariaLabel: "Diferencia" },
    { label: "△", sub: "^", insert: " △ ", tone: "op", ariaLabel: "Diferencia simétrica" }
  ]
];

const KEYPAD_LOGIC: KeyDef[][] = [
  [
    { label: "P", insert: "P", tone: "var", ariaLabel: "Proposición P" },
    { label: "Q", insert: "Q", tone: "var", ariaLabel: "Proposición Q" },
    { label: "R", insert: "R", tone: "var", ariaLabel: "Proposición R" },
    { label: "S", insert: "S", tone: "var", ariaLabel: "Proposición S" },
    { label: "⌫", action: "backspace", tone: "danger", ariaLabel: "Borrar carácter" }
  ],
  [
    { label: "V", sub: "1", insert: "V", tone: "util", ariaLabel: "Verdadero V" },
    { label: "F", sub: "0", insert: "F", tone: "util", ariaLabel: "Falso F" },
    { label: "(", insert: "(", tone: "util", ariaLabel: "Abrir paréntesis" },
    { label: ")", insert: ")", tone: "util", ariaLabel: "Cerrar paréntesis" },
    { label: "AC", action: "clear", tone: "danger", ariaLabel: "Limpiar todo" }
  ],
  [
    { label: "¬", sub: "~", insert: "¬", tone: "op", ariaLabel: "Negación" },
    { label: "∨", sub: "v", insert: " ∨ ", tone: "op", ariaLabel: "Disyunción" },
    { label: "∧", sub: "&", insert: " ∧ ", tone: "op", ariaLabel: "Conjunción" },
    { label: "→", sub: "->", insert: " → ", tone: "op", ariaLabel: "Implicación" },
    { label: "↔", sub: "<->", insert: " ↔ ", tone: "op", ariaLabel: "Bicondicional" }
  ]
];

export const CalculatorPanel: React.FC<CalculatorPanelProps> = ({
  mode,
  onModeChange,
  inputValue,
  onInputChange,
  onSimplify,
  onClear,
  onReset,
  result
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [copiedMode, setCopiedMode] = useState<"text" | "latex" | null>(null);

  const parsed = parseExpression(inputValue, mode);
  const isError = Boolean(parsed.error);

  const keypadRows = mode === "logic" ? KEYPAD_LOGIC : KEYPAD_SETS;
  const presets = mode === "logic" ? PRESET_EXAMPLES_LOGIC : PRESET_EXAMPLES_SETS;

  const reductionPct =
    result && result.initialNodes > 0
      ? Math.max(0, Math.round(((result.initialNodes - result.finalNodes) / result.initialNodes) * 100))
      : 0;

  const handleKeyPress = (key: KeyDef) => {
    if (key.action === "clear") {
      onClear();
      inputRef.current?.focus();
      return;
    }

    const inputEl = inputRef.current;
    const start = inputEl?.selectionStart ?? inputValue.length;
    const end = inputEl?.selectionEnd ?? inputValue.length;

    let nextValue = inputValue;
    let nextCursor = start;

    if (key.action === "backspace") {
      if (start !== end) {
        nextValue = inputValue.slice(0, start) + inputValue.slice(end);
        nextCursor = start;
      } else if (start > 0) {
        nextValue = inputValue.slice(0, start - 1) + inputValue.slice(start);
        nextCursor = start - 1;
      }
    } else if (key.insert !== undefined) {
      nextValue = inputValue.slice(0, start) + key.insert + inputValue.slice(end);
      nextCursor = start + key.insert.length;
    }

    onInputChange(nextValue);
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  const handleCopy = async (format: "text" | "latex") => {
    if (!result) return;
    const payload = format === "latex" ? result.finalLatex : result.finalStr;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedMode(format);
      setTimeout(() => setCopiedMode(null), 1400);
    } catch {
      // Silenciar
    }
  };

  const getKeyClasses = (tone: KeyDef["tone"]) => {
    const base =
      "min-h-[46px] rounded-[var(--radius-btn)] flex flex-col items-center justify-center leading-none select-none transition-opacity duration-150";
    switch (tone) {
      case "op":
        return `${base} math-tex bg-[var(--accent-soft)] text-[var(--accent)] text-xl font-semibold`;
      case "danger":
        return `${base} font-sans bg-[var(--danger-bg)] text-[var(--danger-fg)] text-xs font-semibold`;
      case "util":
        return `${base} math-tex bg-[var(--bg-surface-alt)] text-[var(--text-primary)] text-base font-medium`;
      default:
        return `${base} math-tex italic bg-[var(--bg-surface-soft)] text-[var(--text-primary)] text-xl font-medium`;
    }
  };

  return (
    <section
      id="entrada"
      aria-labelledby="heading-entrada"
      className="card flex flex-col gap-2.5 lg:h-full lg:min-h-0"
    >
      {/* Selector de modo minimalista + Reiniciar */}
      <div className="flex items-center justify-between gap-2">
        <div
          id="heading-entrada"
          role="group"
          aria-label="Modo simbólico"
          className="inline-grid grid-cols-2 bg-[var(--bg-surface-soft)] p-0.5 rounded-[10px]"
        >
          {(["sets", "logic"] as const).map((m) => {
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => onModeChange(m)}
                aria-pressed={active}
                className={`relative px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors ${
                  active ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="modeSwitchPill"
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 bg-[var(--bg-surface)] rounded-[8px]"
                  />
                )}
                <span className="relative z-10">{m === "sets" ? "Conjuntos" : "Lógica"}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onReset}
          aria-label="Reiniciar ejemplo"
          className="min-h-[32px] px-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] inline-flex items-center gap-1 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reiniciar</span>
        </button>
      </div>

      {/* Área de expresión */}
      <div className="space-y-1.5">
        <input
          ref={inputRef}
          id="exprInput"
          type="text"
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSimplify();
            }
          }}
          placeholder={mode === "logic" ? "Ej. P ∨ ¬(¬R ∨ P) ∨ R" : "Ej. ¬(A ∪ B) ∩ A"}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label={mode === "logic" ? "Expresión lógica" : "Expresión de teoría de conjuntos"}
          aria-describedby="statusStrip"
          className="w-full bg-[var(--bg-surface-soft)] text-[var(--text-primary)] placeholder-[var(--text-secondary)] font-mono text-base sm:text-lg font-medium px-3.5 py-2.5 rounded-[var(--radius-btn)] border-0 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors"
        />

        {/* Vista previa tipo LaTeX o mensaje de error */}
        <div
          id="statusStrip"
          aria-live="polite"
          className={`px-1 min-h-[22px] flex items-center text-sm overflow-x-auto no-scrollbar whitespace-nowrap ${
            isError ? "text-[var(--danger-fg)] text-xs" : "text-[var(--text-secondary)]"
          }`}
        >
          {isError ? (
            parsed.error
          ) : parsed.ast ? (
            <span className="inline-flex items-baseline gap-1.5 text-[var(--text-primary)]">
              <AstExpression node={parsed.ast} mode={mode} />
            </span>
          ) : null}
        </div>

        {/* Resultado directo en formato libro / LaTeX */}
        <div className="pt-0.5 flex items-center justify-between gap-2 min-h-[38px]">
          <AnimatePresence mode="wait">
            {result ? (
              <motion.div
                key={result.finalStr + result.initialStr + result.mode}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-baseline gap-2 min-w-0 flex-1 overflow-x-auto no-scrollbar"
              >
                <span className="math-tex text-xl text-[var(--positive-fg)] font-semibold shrink-0">≡</span>
                <span className="text-2xl text-[var(--positive-fg)] whitespace-nowrap leading-tight">
                  <AstExpression node={result.finalAst} mode={result.mode} />
                </span>
              </motion.div>
            ) : (
              <span className="text-xs text-[var(--text-secondary)]">Toca = para simplificar</span>
            )}
          </AnimatePresence>

          {result && (
            <div className="flex items-center gap-1 shrink-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => handleCopy("text")}
                aria-label="Copiar resultado"
                className="min-h-[30px] px-2.5 rounded-lg bg-[var(--bg-surface-soft)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1"
              >
                {copiedMode === "text" ? (
                  <Check className="w-3.5 h-3.5 text-[var(--positive-fg)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[var(--accent)]" />
                )}
                <span>{copiedMode === "text" ? "Copiado" : "Copiar"}</span>
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => handleCopy("latex")}
                aria-label="Copiar código LaTeX"
                className="min-h-[30px] px-2 rounded-lg bg-[var(--bg-surface-soft)] text-xs font-mono font-medium text-[var(--text-secondary)] hover:text-[var(--accent)]"
              >
                {copiedMode === "latex" ? "✓ TeX" : "TeX"}
              </motion.button>
            </div>
          )}
        </div>
      </div>

      {/* Ejemplos horizontales en tipografía LaTeX */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar" aria-label="Ejemplos rápidos">
        {presets.map((ex) => {
          const isActive = inputValue.trim() === ex;
          return (
            <motion.button
              key={ex}
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => onSimplify(ex)}
              className={`min-h-[34px] px-3 rounded-[var(--radius-btn)] text-[13px] whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--bg-surface-soft)] text-[var(--text-primary)]"
              }`}
            >
              <MathFormula text={ex} mode={mode} />
            </motion.button>
          );
        })}
      </div>

      {/* Teclado táctil */}
      <div className="space-y-1.5 mt-auto" role="group" aria-label="Teclado simbólico">
        {keypadRows.map((row, rIdx) => (
          <div key={rIdx} className="grid grid-cols-5 gap-1.5">
            {row.map((key) => (
              <motion.button
                key={key.label}
                type="button"
                whileTap={{ scale: 0.94 }}
                transition={{ duration: 0.08 }}
                onClick={() => handleKeyPress(key)}
                aria-label={key.ariaLabel}
                className={getKeyClasses(key.tone)}
              >
                {key.action === "backspace" ? (
                  <Delete className="w-4 h-4" strokeWidth={2.2} />
                ) : key.action === "clear" ? (
                  <span className="inline-flex items-center gap-1">
                    <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.2} />
                    <span>AC</span>
                  </span>
                ) : (
                  <>
                    <span>{key.label}</span>
                    {key.sub && (
                      <span className="text-[10px] font-sans not-italic font-medium opacity-65 mt-0.5">
                        {key.sub}
                      </span>
                    )}
                  </>
                )}
              </motion.button>
            ))}
          </div>
        ))}

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.08 }}
          onClick={() => onSimplify()}
          disabled={isError}
          className="btn-primary gap-2"
        >
          <Equal className="w-4 h-4" strokeWidth={2.5} />
          <span>Simplificar</span>
        </motion.button>
      </div>

      {/* Metadatos en una línea */}
      {result && (
        <div className="flex items-center justify-center gap-2 text-xs text-[var(--text-secondary)] tabular-nums">
          <span>{result.steps.length} pasos</span>
          <span aria-hidden="true">·</span>
          <span>{reductionPct}% reducción</span>
          <span aria-hidden="true">·</span>
          <span className={result.verified ? "text-[var(--positive-fg)] font-medium" : ""}>
            {result.verified ? "Equivalencia verificada" : "Sin tabla"}
          </span>
        </div>
      )}
    </section>
  );
};
