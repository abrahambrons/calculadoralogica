import React, { useMemo, useState } from "react";
import { SimplificationResult } from "../engine/setAlgebra";

interface VennAndTruthProps {
  result: SimplificationResult;
}

interface CircleSpec {
  label: string;
  cx: number;
  cy: number;
  r: number;
  lx: number;
  ly: number;
}

const VENN_LAYOUTS: Record<number, Omit<CircleSpec, "label">[]> = {
  1: [{ cx: 160, cy: 102, r: 62, lx: 160, ly: 30 }],
  2: [
    { cx: 124, cy: 104, r: 58, lx: 80, ly: 42 },
    { cx: 196, cy: 104, r: 58, lx: 240, ly: 42 }
  ],
  3: [
    { cx: 134, cy: 82, r: 50, lx: 78, ly: 40 },
    { cx: 186, cy: 82, r: 50, lx: 242, ly: 40 },
    { cx: 160, cy: 126, r: 50, lx: 160, ly: 192 }
  ]
};

function renderMaskedRegion(
  n: number,
  regionIdx: number,
  fill: string
): React.ReactNode {
  let node: React.ReactNode = (
    <rect x="4" y="4" width="312" height="196" fill={fill} className="transition-colors duration-150" />
  );
  for (let b = 0; b < n; b++) {
    const bit = (regionIdx >> (n - 1 - b)) & 1;
    if (bit === 1) {
      node = <g clipPath={`url(#venn-clip-${b})`}>{node}</g>;
    } else {
      node = <g mask={`url(#venn-mask-out-${b})`}>{node}</g>;
    }
  }
  return <React.Fragment key={regionIdx}>{node}</React.Fragment>;
}

export const VennAndTruth: React.FC<VennAndTruthProps> = ({ result }) => {
  const [hoverBits, setHoverBits] = useState<number[] | null>(null);
  const vars = result.vars;
  const isLogic = result.mode === "logic";

  const circles: CircleSpec[] = useMemo(() => {
    if (isLogic || vars.length < 1 || vars.length > 3) return [];
    return VENN_LAYOUTS[vars.length].map((c, idx) => ({ ...c, label: vars[idx] }));
  }, [isLogic, vars]);

  const handlePointer = (ev: React.PointerEvent<SVGSVGElement>) => {
    if (circles.length === 0) return;
    const rect = ev.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((ev.clientX - rect.left) / rect.width) * 320;
    const y = ((ev.clientY - rect.top) / rect.height) * 204;

    if (x < 4 || x > 316 || y < 4 || y > 200) {
      setHoverBits(null);
      return;
    }

    const bits = circles.map((c) => {
      const dx = x - c.cx;
      const dy = y - c.cy;
      return dx * dx + dy * dy <= c.r * c.r ? 1 : 0;
    });

    setHoverBits((prev) => (prev && prev.join("") === bits.join("") ? prev : bits));
  };

  const hoverRegionIdx = hoverBits ? parseInt(hoverBits.join(""), 2) : null;
  const hoverInside =
    hoverRegionIdx !== null && result.originalVector
      ? result.originalVector[hoverRegionIdx] === 1
      : false;
  const hoverExpr =
    hoverBits && vars.length > 0
      ? vars.map((v, idx) => (hoverBits[idx] === 1 ? v : `¬${v}`)).join(" ∩ ")
      : null;

  const trueCount = result.originalVector
    ? result.originalVector.filter((b) => b === 1).length
    : 0;
  const totalRows = result.originalVector ? result.originalVector.length : 0;
  const logicClass =
    totalRows > 0 && trueCount === totalRows
      ? { label: "Tautología", tone: "bg-[var(--positive-bg)] text-[var(--positive-fg)]" }
      : totalRows > 0 && trueCount === 0
      ? { label: "Contradicción", tone: "bg-[var(--danger-bg)] text-[var(--danger-fg)]" }
      : { label: `Contingencia (${trueCount}/${totalRows} V)`, tone: "bg-[var(--accent-soft)] text-[var(--accent)]" };

  return (
    <section
      id="verificacion"
      aria-labelledby="heading-verificacion"
      className="card flex flex-col gap-3 lg:h-full lg:min-h-0 overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 shrink-0">
        <h2 id="heading-verificacion" className="text-base font-semibold text-[var(--text-primary)] m-0">
          {isLogic ? "Tabla de verdad" : "Venn y tabla"}
        </h2>

        <span
          className={`text-xs font-semibold ${
            result.canVerifyTruth && result.verified
              ? "text-[var(--positive-fg)]"
              : "text-[var(--warning-fg)]"
          }`}
        >
          {result.canVerifyTruth && result.verified
            ? "100% equivalente"
            : result.canVerifyTruth
            ? "Discrepancia"
            : "Límite > 8 vars"}
        </span>
      </div>

      {/* En modo Lógica se muestra clasificación (Tautología/Contradicción/Contingencia) y tabla V/F estilo libro */}
      {isLogic ? (
        result.canVerifyTruth && (
          <div className="flex items-center justify-between gap-2 bg-[var(--bg-surface-soft)] px-3 py-2 rounded-[var(--radius-btn)] shrink-0">
            <span className="text-xs text-[var(--text-secondary)]">Clasificación</span>
            <span className={`px-2 py-0.5 rounded-md text-xs font-semibold ${logicClass.tone}`}>
              {logicClass.label}
            </span>
          </div>
        )
      ) : (
        <div className="space-y-1.5 shrink-0">
          {vars.length === 0 ? (
            <svg
              className="w-full max-w-[300px] max-h-[175px] mx-auto block"
              viewBox="0 0 320 204"
              role="img"
              aria-label="Diagrama de universo constante"
            >
              <rect
                x="4"
                y="4"
                width="312"
                height="196"
                rx="12"
                fill={result.originalVector && result.originalVector[0] === 1 ? "var(--accent-soft)" : "var(--bg-surface-soft)"}
                stroke="var(--text-secondary)"
                strokeWidth="1.25"
              />
              <text x="18" y="24" fontFamily="STIX Two Text, Georgia, serif" fontSize="14" fontWeight="600" fill="var(--text-primary)">
                U
              </text>
              <text
                x="160"
                y="108"
                textAnchor="middle"
                fontFamily="STIX Two Text, Georgia, serif"
                fontSize="15"
                fontWeight="600"
                fill="var(--text-primary)"
              >
                {result.originalVector && result.originalVector[0] === 1 ? "U (Todo el universo)" : "∅ (Vacío)"}
              </text>
            </svg>
          ) : vars.length >= 4 ? (
            <div className="p-3 bg-[var(--warning-bg)] text-[var(--warning-fg)] rounded-[var(--radius-btn)] text-xs">
              <strong>Diagrama no disponible para {vars.length} conjuntos ({vars.join(", ")}).</strong> Utiliza la
              tabla inferior para verificar las {1 << vars.length} combinaciones.
            </div>
          ) : (
            <svg
              className="w-full max-w-[300px] max-h-[175px] mx-auto block touch-manipulation select-none"
              viewBox="0 0 320 204"
              role="img"
              aria-label={`Diagrama de Venn interactivo para ${vars.join(", ")}`}
              onPointerMove={handlePointer}
              onPointerDown={handlePointer}
              onPointerLeave={() => setHoverBits(null)}
            >
              <defs>
                {circles.map((c, i) => (
                  <React.Fragment key={i}>
                    <clipPath id={`venn-clip-${i}`}>
                      <circle cx={c.cx} cy={c.cy} r={c.r} />
                    </clipPath>
                    <mask id={`venn-mask-out-${i}`}>
                      <rect x="0" y="0" width="320" height="204" fill="white" />
                      <circle cx={c.cx} cy={c.cy} r={c.r} fill="black" />
                    </mask>
                  </React.Fragment>
                ))}
              </defs>

              <rect
                x="4"
                y="4"
                width="312"
                height="196"
                rx="12"
                fill="var(--bg-surface-soft)"
              />

              {Array.from({ length: 1 << vars.length }, (_, rIdx) => {
                const active = result.originalVector ? result.originalVector[rIdx] === 1 : false;
                const hovered = hoverRegionIdx === rIdx;
                if (!active && !hovered) return null;

                let fill = "transparent";
                if (active && hovered) fill = "rgba(0, 122, 255, 0.45)";
                else if (active) fill = "rgba(0, 122, 255, 0.25)";
                else if (hovered) fill = "rgba(142, 142, 147, 0.22)";

                return renderMaskedRegion(vars.length, rIdx, fill);
              })}

              {circles.map((c, i) => (
                <React.Fragment key={i}>
                  <circle cx={c.cx} cy={c.cy} r={c.r} fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />
                  <text
                    x={c.lx}
                    y={c.ly}
                    textAnchor="middle"
                    fontFamily="STIX Two Text, Georgia, serif"
                    fontStyle="italic"
                    fontSize="15"
                    fontWeight="600"
                    fill="var(--text-primary)"
                  >
                    {c.label}
                  </text>
                </React.Fragment>
              ))}

              <text x="16" y="22" fontFamily="STIX Two Text, Georgia, serif" fontSize="12" fontWeight="600" fill="var(--text-secondary)">
                U
              </text>
            </svg>
          )}

          <div
            aria-live="polite"
            className="px-1 min-h-[24px] flex flex-wrap items-center justify-between gap-2 text-xs"
          >
            {vars.length === 0 ? (
              <span className="text-[var(--text-secondary)]">
                Región:{" "}
                <strong className="math-tex text-[var(--text-primary)]">
                  {result.originalVector && result.originalVector[0] === 1 ? "U" : "∅"}
                </strong>
              </span>
            ) : vars.length >= 4 ? (
              <span className="text-[var(--text-secondary)]">Venn disponible hasta 3 conjuntos.</span>
            ) : hoverExpr ? (
              <>
                <span className="text-[var(--text-secondary)]">
                  Región: <strong className="math-tex text-[var(--text-primary)]">{hoverExpr}</strong>
                </span>
                <span
                  className={`font-semibold ${
                    hoverInside ? "text-[var(--positive-fg)]" : "text-[var(--text-secondary)]"
                  }`}
                >
                  {hoverInside ? "Pertenece (1)" : "Fuera (0)"}
                </span>
              </>
            ) : (
              <span className="text-[var(--text-secondary)]">Toca o señala una región para inspeccionar.</span>
            )}
          </div>
        </div>
      )}

      {/* Tabla de verdad (V/F en lógica, 1/0 en conjuntos) */}
      <div className="flex-1 flex flex-col lg:min-h-0 space-y-1.5">
        <div className="flex items-center justify-between gap-2 shrink-0">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {isLogic ? "Valores de verdad (V / F)" : "Tabla de pertenencia"}
          </span>
          {result.qm && (
            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
              QM: {result.qm.nodes} nodos
            </span>
          )}
        </div>

        {!result.canVerifyTruth ? (
          <p className="text-xs text-[var(--text-secondary)]">
            La tabla supera 256 filas ({vars.length} variables).
          </p>
        ) : (
          <div className="overflow-auto rounded-[var(--radius-btn)] flex-1 max-h-[300px] lg:max-h-none">
            <table className="w-full border-collapse text-xs math-tex tabular-nums text-center">
              <thead className="sticky top-0 bg-[var(--bg-surface-soft)] z-10">
                <tr>
                  {vars.map((v) => (
                    <th key={v} className="px-2 py-2 italic font-semibold text-[var(--text-primary)]">
                      {v}
                    </th>
                  ))}
                  <th className="px-2 py-2 font-sans font-semibold text-[var(--text-primary)]">Orig</th>
                  <th className="px-2 py-2 font-sans font-semibold text-[var(--text-primary)]">Simp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {Array.from({ length: 1 << vars.length }, (_, i) => {
                  // En Lógica Proposicional del libro, la tabla empieza con V, V, ..., V (invertimos orden si es lógica)
                  const rowIdx = isLogic ? (1 << vars.length) - 1 - i : i;
                  const origBit = result.originalVector ? result.originalVector[rowIdx] : 0;
                  const finalBit = result.finalVector ? result.finalVector[rowIdx] : 0;
                  const fmt = (bit: number) => (isLogic ? (bit ? "V" : "F") : String(bit));

                  return (
                    <tr key={rowIdx}>
                      {vars.map((v, b) => {
                        const bit = (rowIdx >> (vars.length - 1 - b)) & 1;
                        return (
                          <td
                            key={v}
                            className={`px-2 py-1.5 ${
                              bit
                                ? "bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                                : "text-[var(--text-secondary)]"
                            }`}
                          >
                            {fmt(bit)}
                          </td>
                        );
                      })}
                      <td
                        className={`px-2 py-1.5 ${
                          origBit
                            ? "bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {fmt(origBit)}
                      </td>
                      <td
                        className={`px-2 py-1.5 ${
                          finalBit
                            ? "bg-[var(--positive-bg)] text-[var(--positive-fg)] font-semibold"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {fmt(finalBit)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
