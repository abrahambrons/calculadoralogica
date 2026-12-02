import React from "react";
import {
  AlgebraMode,
  AstNode,
  PathSegment,
  constSymbol,
  delimiterPairForChild,
  needsParens,
  opSymbol,
  parseExpression
} from "../engine/setAlgebra";

interface AstExpressionProps {
  node: AstNode;
  mode?: AlgebraMode;
  highlightPath?: PathSegment[] | null;
  variant?: "before" | "after";
}

function pathKey(path: PathSegment[]): string {
  return path.join(".");
}

function renderNode(
  node: AstNode,
  mode: AlgebraMode,
  targetKey: string | null,
  variant: "before" | "after",
  curPath: PathSegment[]
): React.ReactNode {
  const isTarget = targetKey !== null && pathKey(curPath) === targetKey;

  let content: React.ReactNode;
  if (node.type === "VAR") {
    content = <i className="italic font-normal">{node.name}</i>;
  } else if (node.type === "CONST") {
    content = <span className="not-italic font-medium">{constSymbol(node.value, mode)}</span>;
  } else if (node.type === "COMP") {
    const childEl = renderNode(node.child, mode, targetKey, variant, [...curPath, "child"]);
    if (needsParens("COMP", node.child, false)) {
      const [open, close] = delimiterPairForChild(node.child);
      content = (
        <>
          <span className="not-italic">¬{open}</span>
          {childEl}
          <span className="not-italic">{close}</span>
        </>
      );
    } else {
      content = (
        <>
          <span className="not-italic">¬</span>
          {childEl}
        </>
      );
    }
  } else {
    const leftEl = renderNode(node.left, mode, targetKey, variant, [...curPath, "left"]);
    const rightEl = renderNode(node.right, mode, targetKey, variant, [...curPath, "right"]);

    const leftWrapped = needsParens(node.type, node.left, false)
      ? (() => {
          const [open, close] = delimiterPairForChild(node.left);
          return (
            <>
              <span className="not-italic">{open}</span>
              {leftEl}
              <span className="not-italic">{close}</span>
            </>
          );
        })()
      : leftEl;

    const rightWrapped = needsParens(node.type, node.right, true)
      ? (() => {
          const [open, close] = delimiterPairForChild(node.right);
          return (
            <>
              <span className="not-italic">{open}</span>
              {rightEl}
              <span className="not-italic">{close}</span>
            </>
          );
        })()
      : rightEl;

    content = (
      <>
        {leftWrapped}
        <span className="not-italic px-[0.14em]">{opSymbol(node.type, mode)}</span>
        {rightWrapped}
      </>
    );
  }

  if (isTarget) {
    const cls =
      variant === "before"
        ? "bg-[var(--danger-bg)] text-[var(--danger-fg)] px-1.5 py-0.5 rounded-md font-semibold"
        : "bg-[var(--positive-bg)] text-[var(--positive-fg)] px-1.5 py-0.5 rounded-md font-semibold";
    return <mark className={cls}>{content}</mark>;
  }

  return content;
}

export const AstExpression: React.FC<AstExpressionProps> = ({
  node,
  mode = "sets",
  highlightPath = null,
  variant = "before"
}) => {
  const targetKey = highlightPath ? pathKey(highlightPath) : null;
  return <span className="math-tex">{renderNode(node, mode, targetKey, variant, [])}</span>;
};

interface MathFormulaProps {
  text: string;
  mode?: AlgebraMode;
}

function renderFormattedChunk(chunk: string, mode: AlgebraMode, keyPrefix: string): React.ReactNode {
  const parsed = parseExpression(chunk, mode);
  if (parsed.ast) {
    return <AstExpression key={keyPrefix} node={parsed.ast} mode={mode} />;
  }

  return chunk.split("").map((ch, idx) => {
    const isConst =
      (mode === "sets" && ch === "U") ||
      (mode === "logic" && (ch === "V" || ch === "F"));
    if (/^[A-Z]$/.test(ch) && !isConst) {
      return (
        <i key={`${keyPrefix}-${idx}`} className="italic font-normal">
          {ch}
        </i>
      );
    }
    return (
      <span key={`${keyPrefix}-${idx}`} className="not-italic">
        {ch}
      </span>
    );
  });
}

export const MathFormula: React.FC<MathFormulaProps> = ({ text, mode = "sets" }) => {
  // Soporta fórmulas compuestas separadas por " · " o ecuaciones " ≡ "
  const parts = text.split(/( · | ≡ )/g);
  return (
    <span className="math-tex">
      {parts.map((part, idx) => {
        if (part === " · " || part === " ≡ ") {
          return (
            <span key={idx} className="not-italic px-[0.15em] opacity-80">
              {part.trim()}
            </span>
          );
        }
        return <React.Fragment key={idx}>{renderFormattedChunk(part, mode, `p-${idx}`)}</React.Fragment>;
      })}
    </span>
  );
};
