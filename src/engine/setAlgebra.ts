export type AlgebraMode = "sets" | "logic";

export type BinaryOpType = "UNION" | "INTER" | "DIFF" | "SYMDIFF" | "IMPL" | "BICOND";

export type AstNode =
  | { type: "VAR"; name: string }
  | { type: "CONST"; value: "U" | "∅" }
  | { type: "COMP"; child: AstNode }
  | { type: BinaryOpType; left: AstNode; right: AstNode };

export type PathSegment = "child" | "left" | "right";

export interface LawEntry {
  id: string;
  name: string;
  formulaSets: string;
  formulaLogic: string;
  exampleSets: string;
  exampleLogic: string;
  description: string;
}

export interface SimplificationStep {
  index: number;
  beforeAst: AstNode;
  afterAst: AstNode;
  beforeStr: string;
  afterStr: string;
  path: PathSegment[];
  lawId: string;
  lawName: string;
  explanation: string;
}

export interface QmEstimate {
  ast: AstNode;
  nodes: number;
  expr: string;
}

export interface AlternativeNotation {
  expr: string;
  label: string;
}

export interface SimplificationResult {
  mode: AlgebraMode;
  initialAst: AstNode;
  finalAst: AstNode;
  initialStr: string;
  finalStr: string;
  initialLatex: string;
  finalLatex: string;
  initialNodes: number;
  finalNodes: number;
  vars: string[];
  finalVars: string[];
  originalVector: number[] | null;
  finalVector: number[] | null;
  verified: boolean;
  canVerifyTruth: boolean;
  qm: QmEstimate | null;
  alternative: AlternativeNotation | null;
  steps: SimplificationStep[];
}

export interface HistoryItem {
  mode: AlgebraMode;
  initial: string;
  final: string;
  steps: number;
}

interface Token {
  type:
    | "LPAREN"
    | "RPAREN"
    | "UNION"
    | "INTER"
    | "DIFF"
    | "SYMDIFF"
    | "IMPL"
    | "BICOND"
    | "NEG_PREFIX"
    | "COMP_POST"
    | "CONST"
    | "VAR";
  value: string;
  pos: number;
}

interface RuleMatch {
  newSubtree: AstNode;
  lawId: string;
  lawName: string;
  explanation: string;
}

export const PRESET_EXAMPLES_SETS = [
  "¬(A ∪ B) ∩ A",
  "(A ∖ B) ∪ (A ∩ B)",
  "¬[(A ∩ B) ∪ (A ∩ ¬B)]",
  "(A △ B) △ B",
  "(A ∩ B) ∪ (¬A ∩ B) ∪ (A ∩ ¬B)",
  "(A ∪ B) ∩ (A ∪ C) ∩ (¬B ∪ C)"
];

export const PRESET_EXAMPLES_LOGIC = [
  "P ∨ ¬(¬R ∨ P) ∨ R",
  "(P ↔ R) ∧ ¬(¬P ∨ R)",
  "[P ∨ ¬(¬Q ∨ ¬S)] ∨ ¬(¬Q → ¬S)",
  "[(¬P ∨ Q) ∧ P] → Q",
  "¬[P ∧ ¬(T ∧ R)] ∧ (T → ¬P)",
  "¬(P → Q) ↔ (P ∧ ¬Q)"
];

export const LAWS_CATALOG: LawEntry[] = [
  {
    id: "impl_def",
    name: "Ley de la implicación",
    formulaSets: "¬A ∪ B",
    formulaLogic: "P → Q ≡ ¬P ∨ Q",
    exampleSets: "¬A ∪ B",
    exampleLogic: "[(¬P ∨ Q) ∧ P] → Q",
    description: "Transforma el condicional en disyunción con el antecedente negado."
  },
  {
    id: "bicond_def",
    name: "Equiv. bicondicional",
    formulaSets: "(¬A ∪ B) ∩ (¬B ∪ A)",
    formulaLogic: "P ↔ Q ≡ (¬P ∨ Q) ∧ (¬Q ∨ P)",
    exampleSets: "¬(A △ B)",
    exampleLogic: "(P ↔ R) ∧ ¬(¬P ∨ R)",
    description: "Expresa el bicondicional como conjunción de ambas implicaciones."
  },
  {
    id: "diff_def",
    name: "Definición de diferencia",
    formulaSets: "A ∖ B ≡ A ∩ ¬B",
    formulaLogic: "P ∧ ¬Q",
    exampleSets: "(A ∖ B) ∪ (A ∩ B)",
    exampleLogic: "P ∧ ¬Q",
    description: "Convierte la diferencia en intersección con el complemento."
  },
  {
    id: "symdiff_def",
    name: "Diferencia simétrica / XOR",
    formulaSets: "A △ B ≡ (A ∩ ¬B) ∪ (¬A ∩ B)",
    formulaLogic: "P ⊻ Q ≡ (P ∧ ¬Q) ∨ (¬P ∧ Q)",
    exampleSets: "(A △ B) △ B",
    exampleLogic: "(P ⊻ Q) ⊻ Q",
    description: "Expande la diferencia simétrica o disyunción exclusiva."
  },
  {
    id: "demorgan",
    name: "Leyes de De Morgan",
    formulaSets: "¬(A ∪ B) ≡ ¬A ∩ ¬B · ¬(A ∩ B) ≡ ¬A ∪ ¬B",
    formulaLogic: "¬(P ∨ Q) ≡ ¬P ∧ ¬Q · ¬(P ∧ Q) ≡ ¬P ∨ ¬Q",
    exampleSets: "¬(A ∪ B) ∩ A",
    exampleLogic: "P ∨ ¬(¬R ∨ P) ∨ R",
    description: "Distribuye la negación sobre la unión/disyunción o intersección/conjunción."
  },
  {
    id: "double_comp",
    name: "Doble negación",
    formulaSets: "¬(¬A) ≡ A",
    formulaLogic: "¬(¬P) ≡ P",
    exampleSets: "(¬(¬A) ∩ B) ∪ (A ∩ B)",
    exampleLogic: "¬(¬P) ∧ (P ∨ Q)",
    description: "Elimina dos negaciones o complementos consecutivos."
  },
  {
    id: "idempotence",
    name: "Idempotencia",
    formulaSets: "A ∪ A ≡ A · A ∩ A ≡ A",
    formulaLogic: "P ∨ P ≡ P · P ∧ P ≡ P",
    exampleSets: "(A ∪ B) ∪ (A ∪ B)",
    exampleLogic: "(P ∨ Q) ∨ (P ∨ Q)",
    description: "Operar un término consigo mismo conserva un solo término."
  },
  {
    id: "identity",
    name: "Ley de identidad",
    formulaSets: "A ∪ ∅ ≡ A · A ∩ U ≡ A",
    formulaLogic: "P ∨ F ≡ P · P ∧ V ≡ P",
    exampleSets: "(A ∩ U) ∪ ∅",
    exampleLogic: "(P ∧ V) ∨ F",
    description: "El elemento neutro desaparece en uniones o intersecciones."
  },
  {
    id: "domination",
    name: "Ley de dominación",
    formulaSets: "A ∪ U ≡ U · A ∩ ∅ ≡ ∅",
    formulaLogic: "P ∨ V ≡ V · P ∧ F ≡ F",
    exampleSets: "(A ∩ ¬B) ∩ ∅",
    exampleLogic: "(P ∧ ¬Q) ∧ F",
    description: "El universo/verdadero absorbe la unión y el vacío/falso anula la intersección."
  },
  {
    id: "complement",
    name: "Inverso / complemento",
    formulaSets: "A ∪ ¬A ≡ U · A ∩ ¬A ≡ ∅",
    formulaLogic: "P ∨ ¬P ≡ V · P ∧ ¬P ≡ F",
    exampleSets: "(A ∪ B) ∩ ¬(A ∪ B)",
    exampleLogic: "(P ∨ Q) ∧ ¬(P ∨ Q)",
    description: "Combinar un término con su negación da el universo/verdadero o vacío/falso."
  },
  {
    id: "distributive",
    name: "Propiedad distributiva",
    formulaSets: "A ∩ (B ∪ C) ≡ (A ∩ B) ∪ (A ∩ C)",
    formulaLogic: "P ∧ (Q ∨ R) ≡ (P ∧ Q) ∨ (P ∧ R)",
    exampleSets: "¬[(A ∩ B) ∪ (A ∩ ¬B)]",
    exampleLogic: "[(¬P ∧ Q) ∨ ¬(Q ∨ P)] ∧ [(P ∨ R) ∧ (P ∨ ¬R)]",
    description: "Factoriza un término común o distribuye un operador sobre otro."
  },
  {
    id: "absorption",
    name: "Ley de absorción",
    formulaSets: "A ∪ (A ∩ B) ≡ A · A ∩ (A ∪ B) ≡ A",
    formulaLogic: "P ∨ (P ∧ Q) ≡ P · P ∧ (P ∨ Q) ≡ P",
    exampleSets: "A ∪ (A ∩ (B ∪ C))",
    exampleLogic: "¬[¬[[¬P ∨ (¬Q ∨ R)] ∨ (S ∧ R)] ∨ (Q ∧ P)]",
    description: "Absorbe términos compuestos redundantes."
  },
  {
    id: "commutative",
    name: "Propiedad conmutativa",
    formulaSets: "A ∪ B ≡ B ∪ A · A ∩ B ≡ B ∩ A",
    formulaLogic: "P ∨ Q ≡ Q ∨ P · P ∧ Q ≡ Q ∧ P",
    exampleSets: "(B ∩ A) ∪ (A ∩ ¬B)",
    exampleLogic: "(Q ∧ P) ∨ (P ∧ ¬Q)",
    description: "Reordena operandos para agrupar términos afines."
  },
  {
    id: "associative",
    name: "Propiedad asociativa",
    formulaSets: "(A ∪ B) ∪ C ≡ A ∪ (B ∪ C)",
    formulaLogic: "(P ∨ Q) ∨ R ≡ P ∨ (Q ∨ R)",
    exampleSets: "(¬A ∩ B) ∩ A",
    exampleLogic: "(¬P ∧ Q) ∧ P",
    description: "Reagrupa delimitadores para habilitar reducciones."
  }
];

export function tokenize(raw: string, mode: AlgebraMode = "sets"): { tokens?: Token[]; error?: string } {
  const tokens: Token[] = [];
  let i = 0;

  while (i < raw.length) {
    const ch = raw[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Multi-character arrows: <->, <=>, ->, =>
    if (raw.startsWith("<->", i) || raw.startsWith("<=>", i)) {
      tokens.push({ type: "BICOND", value: "↔", pos: i });
      i += 3;
      continue;
    }
    if (raw.startsWith("->", i) || raw.startsWith("=>", i)) {
      tokens.push({ type: "IMPL", value: "→", pos: i });
      i += 2;
      continue;
    }

    if (ch === "(" || ch === "[" || ch === "{") {
      tokens.push({ type: "LPAREN", value: ch, pos: i });
      i++;
    } else if (ch === ")" || ch === "]" || ch === "}") {
      tokens.push({ type: "RPAREN", value: ch, pos: i });
      i++;
    } else if (ch === "∪" || ch === "∨" || ch === "u" || ch === "v" || ch === "|") {
      tokens.push({ type: "UNION", value: mode === "logic" ? "∨" : "∪", pos: i });
      i++;
    } else if (ch === "∩" || ch === "∧" || ch === "n" || ch === "&") {
      tokens.push({ type: "INTER", value: mode === "logic" ? "∧" : "∩", pos: i });
      i++;
    } else if (ch === "∖" || ch === "\\" || ch === "-" || ch === "−") {
      tokens.push({ type: "DIFF", value: "∖", pos: i });
      i++;
    } else if (ch === "△" || ch === "⊻" || ch === "^" || ch === "⊕") {
      tokens.push({ type: "SYMDIFF", value: mode === "logic" ? "⊻" : "△", pos: i });
      i++;
    } else if (ch === "→" || ch === "⇒") {
      tokens.push({ type: "IMPL", value: "→", pos: i });
      i++;
    } else if (ch === "↔" || ch === "⇔") {
      tokens.push({ type: "BICOND", value: "↔", pos: i });
      i++;
    } else if (ch === "¬" || ch === "~" || ch === "!") {
      tokens.push({ type: "NEG_PREFIX", value: "¬", pos: i });
      i++;
    } else if (ch === "'" || ch === "′") {
      tokens.push({ type: "COMP_POST", value: "'", pos: i });
      i++;
    } else if (ch === "∅" || ch === "0" || ch === "Ø") {
      tokens.push({ type: "CONST", value: "∅", pos: i });
      i++;
    } else if (ch === "1" || ch === "Ω") {
      tokens.push({ type: "CONST", value: "U", pos: i });
      i++;
    } else if (mode === "sets" && ch === "U") {
      tokens.push({ type: "CONST", value: "U", pos: i });
      i++;
    } else if (mode === "logic" && ch === "V") {
      tokens.push({ type: "CONST", value: "U", pos: i });
      i++;
    } else if (mode === "logic" && ch === "F") {
      tokens.push({ type: "CONST", value: "∅", pos: i });
      i++;
    } else if (/^[A-Za-z]$/.test(ch)) {
      tokens.push({ type: "VAR", value: ch.toUpperCase(), pos: i });
      i++;
    } else {
      return {
        error: `Símbolo no reconocido "${ch}" en la posición ${i + 1}.`
      };
    }
  }

  return { tokens };
}

export function parseExpression(
  raw: string,
  mode: AlgebraMode = "sets"
): { ast?: AstNode; tokens?: Token[]; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { error: "Ingresa una expresión para analizar." };
  }

  const tokRes = tokenize(trimmed, mode);
  if (tokRes.error || !tokRes.tokens) {
    return { error: tokRes.error ?? "Error de análisis léxico." };
  }

  const tokens = tokRes.tokens;
  if (tokens.length === 0) {
    return { error: "Ingresa una expresión para analizar." };
  }

  let idx = 0;
  const peek = (): Token | null => tokens[idx] || null;
  const consume = (): Token => tokens[idx++];

  const matchingClose = (open: string) => {
    if (open === "[") return "]";
    if (open === "{") return "}";
    return ")";
  };

  function parseBicond(): AstNode {
    let left = parseImpl();
    while (peek() && peek()!.type === "BICOND") {
      const op = consume();
      if (!peek() || peek()!.type === "RPAREN") {
        throw new Error(`Falta el operando derecho después de "${op.value}".`);
      }
      const right = parseImpl();
      left = { type: "BICOND", left, right };
    }
    return left;
  }

  function parseImpl(): AstNode {
    const left = parseUnion();
    if (peek() && peek()!.type === "IMPL") {
      const op = consume();
      if (!peek() || peek()!.type === "RPAREN") {
        throw new Error(`Falta el operando derecho después de "${op.value}".`);
      }
      const right = parseImpl();
      return { type: "IMPL", left, right };
    }
    return left;
  }

  function parseUnion(): AstNode {
    let left = parseDiffSymDiff();
    while (peek() && peek()!.type === "UNION") {
      const op = consume();
      if (!peek() || peek()!.type === "RPAREN") {
        throw new Error(`Falta el operando derecho después de "${op.value}".`);
      }
      const right = parseDiffSymDiff();
      left = { type: "UNION", left, right };
    }
    return left;
  }

  function parseDiffSymDiff(): AstNode {
    let left = parseIntersection();
    while (peek() && (peek()!.type === "DIFF" || peek()!.type === "SYMDIFF")) {
      const op = consume();
      if (!peek() || peek()!.type === "RPAREN") {
        throw new Error(`Falta el operando derecho después de "${op.value}".`);
      }
      const right = parseIntersection();
      left = { type: op.type as "DIFF" | "SYMDIFF", left, right };
    }
    return left;
  }

  function parseIntersection(): AstNode {
    let left = parseUnary();
    while (peek() && peek()!.type === "INTER") {
      const op = consume();
      if (!peek() || peek()!.type === "RPAREN") {
        throw new Error(`Falta el operando derecho después de "${op.value}".`);
      }
      const right = parseUnary();
      left = { type: "INTER", left, right };
    }
    return left;
  }

  // Negación prefija (¬A) y complemento postfijo (A') con máxima precedencia
  function parseUnary(): AstNode {
    if (peek() && peek()!.type === "NEG_PREFIX") {
      consume();
      if (!peek() || peek()!.type === "RPAREN") {
        throw new Error("Falta la variable o agrupación después de '¬'.");
      }
      return { type: "COMP", child: parseUnary() };
    }

    let node = parsePrimary();
    while (peek() && peek()!.type === "COMP_POST") {
      consume();
      node = { type: "COMP", child: node };
    }
    return node;
  }

  function parsePrimary(): AstNode {
    const tok = peek();
    if (!tok) {
      throw new Error("La expresión terminó de forma inesperada.");
    }

    if (tok.type === "VAR") {
      consume();
      return { type: "VAR", name: tok.value };
    }

    if (tok.type === "CONST") {
      consume();
      return { type: "CONST", value: tok.value as "U" | "∅" };
    }

    if (tok.type === "LPAREN") {
      const openTok = consume();
      const expectedClose = matchingClose(openTok.value);
      if (peek() && peek()!.type === "RPAREN") {
        throw new Error(`Los delimitadores '${openTok.value}${expectedClose}' están vacíos.`);
      }
      const inner = parseBicond();
      if (!peek() || peek()!.type !== "RPAREN") {
        throw new Error(`Delimitadores desbalanceados: falta cerrar con '${expectedClose}'.`);
      }
      const closeTok = consume();
      if (closeTok.value !== expectedClose) {
        throw new Error(`Se esperaba '${expectedClose}' para cerrar '${openTok.value}', pero apareció '${closeTok.value}'.`);
      }
      return inner;
    }

    if (tok.type === "RPAREN") {
      throw new Error(`Cierre '${tok.value}' inesperado sin apertura previa.`);
    }

    if (tok.type === "COMP_POST") {
      throw new Error("Usa '¬' antes de la variable (ej. ¬A) o coloca ' después de una variable.");
    }

    throw new Error(`El operador "${tok.value}" necesita un operando válido a su izquierda.`);
  }

  try {
    const ast = parseBicond();
    if (peek()) {
      const extra = peek()!;
      if (extra.type === "RPAREN") {
        return { error: `Cierre '${extra.value}' inesperado sin apertura previa.` };
      }
      return {
        error: `Falta un operador antes de "${extra.value}".`
      };
    }
    return { ast, tokens };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Error de sintaxis." };
  }
}

export function cloneAst(node: AstNode): AstNode {
  if (node.type === "VAR") return { type: "VAR", name: node.name };
  if (node.type === "CONST") return { type: "CONST", value: node.value };
  if (node.type === "COMP") return { type: "COMP", child: cloneAst(node.child) };
  return {
    type: node.type,
    left: cloneAst(node.left),
    right: cloneAst(node.right)
  };
}

export function countNodes(node: AstNode): number {
  if (node.type === "VAR" || node.type === "CONST") return 1;
  if (node.type === "COMP") return 1 + countNodes(node.child);
  return 1 + countNodes(node.left) + countNodes(node.right);
}

export function collectVars(node: AstNode, set: Set<string> = new Set()): string[] {
  if (node.type === "VAR") set.add(node.name);
  else if (node.type === "COMP") collectVars(node.child, set);
  else if (node.type !== "CONST") {
    collectVars(node.left, set);
    collectVars(node.right, set);
  }
  return Array.from(set).sort();
}

export function opSymbol(type: BinaryOpType, mode: AlgebraMode = "sets"): string {
  switch (type) {
    case "UNION":
      return mode === "logic" ? "∨" : "∪";
    case "INTER":
      return mode === "logic" ? "∧" : "∩";
    case "DIFF":
      return "∖";
    case "SYMDIFF":
      return mode === "logic" ? "⊻" : "△";
    case "IMPL":
      return "→";
    case "BICOND":
      return "↔";
  }
}

export function constSymbol(value: "U" | "∅", mode: AlgebraMode = "sets"): string {
  if (mode === "logic") return value === "U" ? "V" : "F";
  return value;
}

export function needsParens(parentType: AstNode["type"], child: AstNode, isRightChild: boolean): boolean {
  if (child.type === "VAR" || child.type === "CONST") return false;
  if (parentType === "COMP") {
    return child.type !== "COMP";
  }
  if (child.type === "COMP") return false;
  if (child.type !== parentType) return true;
  if (parentType === "DIFF" && isRightChild) return true;
  if (parentType === "IMPL" && !isRightChild) return true;
  if (isRightChild && (parentType === "UNION" || parentType === "INTER" || parentType === "SYMDIFF" || parentType === "BICOND")) {
    return true;
  }
  return false;
}

// Profundidad de agrupación para alternar (), [], {} al estilo LaTeX de libros de texto
export function parenDepth(node: AstNode): number {
  if (node.type === "VAR" || node.type === "CONST") return 0;
  if (node.type === "COMP") {
    return needsParens("COMP", node.child, false)
      ? 1 + parenDepth(node.child)
      : parenDepth(node.child);
  }
  const lD = needsParens(node.type, node.left, false) ? 1 + parenDepth(node.left) : parenDepth(node.left);
  const rD = needsParens(node.type, node.right, true) ? 1 + parenDepth(node.right) : parenDepth(node.right);
  return Math.max(lD, rD);
}

export function delimiterPairForChild(child: AstNode): [string, string] {
  const innerDepth = parenDepth(child);
  if (innerDepth === 0) return ["(", ")"];
  if (innerDepth === 1) return ["[", "]"];
  return ["{", "}"];
}

export function astToString(node: AstNode, mode: AlgebraMode = "sets"): string {
  if (node.type === "VAR") return node.name;
  if (node.type === "CONST") return constSymbol(node.value, mode);
  if (node.type === "COMP") {
    const inner = astToString(node.child, mode);
    if (needsParens("COMP", node.child, false)) {
      const [o, c] = delimiterPairForChild(node.child);
      return `¬${o}${inner}${c}`;
    }
    return `¬${inner}`;
  }
  const leftStr = astToString(node.left, mode);
  const rightStr = astToString(node.right, mode);
  const l = needsParens(node.type, node.left, false)
    ? (() => {
        const [o, c] = delimiterPairForChild(node.left);
        return `${o}${leftStr}${c}`;
      })()
    : leftStr;
  const r = needsParens(node.type, node.right, true)
    ? (() => {
        const [o, c] = delimiterPairForChild(node.right);
        return `${o}${rightStr}${c}`;
      })()
    : rightStr;
  return `${l} ${opSymbol(node.type, mode)} ${r}`;
}

export function astToLatex(node: AstNode, mode: AlgebraMode = "sets"): string {
  if (node.type === "VAR") return node.name;
  if (node.type === "CONST") {
    if (mode === "logic") return node.value === "U" ? "V" : "F";
    return node.value === "U" ? "U" : "\\emptyset";
  }
  if (node.type === "COMP") {
    const inner = astToLatex(node.child, mode);
    if (needsParens("COMP", node.child, false)) {
      const [o, c] = delimiterPairForChild(node.child);
      const lo = o === "{" ? "\\{" : o;
      const lc = c === "}" ? "\\}" : c;
      return `\\neg ${lo}${inner}${lc}`;
    }
    return `\\neg ${inner}`;
  }
  const opTex: Record<BinaryOpType, string> =
    mode === "logic"
      ? {
          UNION: "\\lor",
          INTER: "\\land",
          DIFF: "\\setminus",
          SYMDIFF: "\\veebar",
          IMPL: "\\to",
          BICOND: "\\leftrightarrow"
        }
      : {
          UNION: "\\cup",
          INTER: "\\cap",
          DIFF: "\\setminus",
          SYMDIFF: "\\triangle",
          IMPL: "\\to",
          BICOND: "\\leftrightarrow"
        };

  const leftStr = astToLatex(node.left, mode);
  const rightStr = astToLatex(node.right, mode);
  const wrap = (str: string, child: AstNode) => {
    const [o, c] = delimiterPairForChild(child);
    const lo = o === "{" ? "\\{" : o;
    const lc = c === "}" ? "\\}" : c;
    return `${lo}${str}${lc}`;
  };
  const l = needsParens(node.type, node.left, false) ? wrap(leftStr, node.left) : leftStr;
  const r = needsParens(node.type, node.right, true) ? wrap(rightStr, node.right) : rightStr;
  return `${l} ${opTex[node.type]} ${r}`;
}

function exactKey(node: AstNode): string {
  if (node.type === "VAR") return `V(${node.name})`;
  if (node.type === "CONST") return `K(${node.value})`;
  if (node.type === "COMP") return `!(${exactKey(node.child)})`;
  return `${node.type}(${exactKey(node.left)},${exactKey(node.right)})`;
}

function flattenAssoc(node: AstNode, type: "UNION" | "INTER" | "SYMDIFF" | "BICOND", out: AstNode[] = []): AstNode[] {
  if (node.type === type) {
    flattenAssoc(node.left, type, out);
    flattenAssoc(node.right, type, out);
  } else {
    out.push(node);
  }
  return out;
}

function canonicalKey(node: AstNode): string {
  if (node.type === "VAR") return `V:${node.name}`;
  if (node.type === "CONST") return `K:${node.value}`;
  if (node.type === "COMP") return `C(${canonicalKey(node.child)})`;
  if (node.type === "UNION" || node.type === "INTER" || node.type === "SYMDIFF" || node.type === "BICOND") {
    const items = flattenAssoc(node, node.type).map(canonicalKey).sort();
    return `${node.type}[${items.join(",")}]`;
  }
  return `${node.type}(${canonicalKey(node.left)},${canonicalKey(node.right)})`;
}

function astEqualModuloComm(a: AstNode, b: AstNode): boolean {
  return canonicalKey(a) === canonicalKey(b);
}

function isComplementPair(a: AstNode, b: AstNode): boolean {
  if (a.type === "COMP" && astEqualModuloComm(a.child, b)) return true;
  if (b.type === "COMP" && astEqualModuloComm(b.child, a)) return true;
  return false;
}

function evalAst(node: AstNode, env: Record<string, boolean>): boolean {
  switch (node.type) {
    case "VAR":
      return Boolean(env[node.name]);
    case "CONST":
      return node.value === "U";
    case "COMP":
      return !evalAst(node.child, env);
    case "UNION":
      return evalAst(node.left, env) || evalAst(node.right, env);
    case "INTER":
      return evalAst(node.left, env) && evalAst(node.right, env);
    case "DIFF":
      return evalAst(node.left, env) && !evalAst(node.right, env);
    case "SYMDIFF":
      return evalAst(node.left, env) !== evalAst(node.right, env);
    case "IMPL":
      return !evalAst(node.left, env) || evalAst(node.right, env);
    case "BICOND":
      return evalAst(node.left, env) === evalAst(node.right, env);
  }
}

export function computeTruthVector(ast: AstNode, vars: string[]): number[] {
  const n = vars.length;
  const rows = 1 << n;
  const vec = new Array<number>(rows);
  const env: Record<string, boolean> = {};
  for (let i = 0; i < rows; i++) {
    for (let b = 0; b < n; b++) {
      env[vars[b]] = Boolean((i >> (n - 1 - b)) & 1);
    }
    vec[i] = evalAst(ast, env) ? 1 : 0;
  }
  return vec;
}

export function vectorsEqual(v1: number[] | null, v2: number[] | null): boolean {
  if (!v1 || !v2 || v1.length !== v2.length) return false;
  for (let i = 0; i < v1.length; i++) {
    if (v1[i] !== v2[i]) return false;
  }
  return true;
}

function buildLiteral(varName: string, bit: string): AstNode {
  const v: AstNode = { type: "VAR", name: varName };
  return bit === "1" ? v : { type: "COMP", child: v };
}

function combineTerms(
  terms: string[],
  opInner: "INTER" | "UNION",
  opOuter: "INTER" | "UNION",
  vars: string[],
  invertLiterals: boolean
): AstNode {
  if (terms.length === 0) {
    return invertLiterals ? { type: "CONST", value: "U" } : { type: "CONST", value: "∅" };
  }
  const termAsts: AstNode[] = terms.map((pattern) => {
    const lits: AstNode[] = [];
    for (let i = 0; i < pattern.length; i++) {
      const ch = pattern[i];
      if (ch === "-") continue;
      const litBit = invertLiterals ? (ch === "1" ? "0" : "1") : ch;
      lits.push(buildLiteral(vars[i], litBit));
    }
    if (lits.length === 0) {
      return invertLiterals ? { type: "CONST", value: "∅" } : { type: "CONST", value: "U" };
    }
    return lits.reduce((acc, cur) => ({ type: opInner, left: acc, right: cur }));
  });
  return termAsts.reduce((acc, cur) => ({ type: opOuter, left: acc, right: cur }));
}

function runQuineMcCluskey(vars: string[], minterms: number[]): string[] {
  const n = vars.length;
  if (minterms.length === 0) return [];
  if (minterms.length === 1 << n) return ["-".repeat(n)];

  const toBin = (num: number) => num.toString(2).padStart(n, "0");
  interface Implicant {
    pattern: string;
    covers: Set<number>;
    used: boolean;
  }

  let current: Implicant[] = minterms.map((m) => ({
    pattern: toBin(m),
    covers: new Set([m]),
    used: false
  }));

  const primeImplicants: Implicant[] = [];

  while (current.length > 0) {
    const groups = new Map<number, Implicant[]>();
    for (const item of current) {
      const ones = (item.pattern.match(/1/g) || []).length;
      if (!groups.has(ones)) groups.set(ones, []);
      groups.get(ones)!.push(item);
    }

    const nextMap = new Map<string, Implicant>();
    const keys = Array.from(groups.keys()).sort((a, b) => a - b);

    for (let kIdx = 0; kIdx < keys.length - 1; kIdx++) {
      const k1 = keys[kIdx];
      const k2 = keys[kIdx + 1];
      if (k2 !== k1 + 1) continue;
      const g1 = groups.get(k1)!;
      const g2 = groups.get(k2)!;

      for (const a of g1) {
        for (const b of g2) {
          let diffCount = 0;
          let diffPos = -1;
          for (let p = 0; p < n; p++) {
            if (a.pattern[p] !== b.pattern[p]) {
              diffCount++;
              diffPos = p;
              if (diffCount > 1) break;
            }
          }
          if (diffCount === 1) {
            a.used = true;
            b.used = true;
            const newPat = a.pattern.slice(0, diffPos) + "-" + a.pattern.slice(diffPos + 1);
            if (!nextMap.has(newPat)) {
              const covers = new Set([...a.covers, ...b.covers]);
              nextMap.set(newPat, { pattern: newPat, covers, used: false });
            }
          }
        }
      }
    }

    for (const item of current) {
      if (!item.used) primeImplicants.push(item);
    }

    current = Array.from(nextMap.values());
  }

  const uncovered = new Set(minterms);
  const selected: Implicant[] = [];

  let progress = true;
  while (progress && uncovered.size > 0) {
    progress = false;
    for (const m of Array.from(uncovered)) {
      const covering = primeImplicants.filter((pi) => pi.covers.has(m));
      if (covering.length === 1) {
        const chosen = covering[0];
        if (!selected.includes(chosen)) {
          selected.push(chosen);
          for (const c of chosen.covers) uncovered.delete(c);
          progress = true;
        }
      }
    }
  }

  while (uncovered.size > 0) {
    let best: Implicant | null = null;
    let bestGain = -1;
    for (const pi of primeImplicants) {
      let gain = 0;
      for (const c of pi.covers) {
        if (uncovered.has(c)) gain++;
      }
      if (gain > bestGain) {
        bestGain = gain;
        best = pi;
      }
    }
    if (!best || bestGain <= 0) break;
    selected.push(best);
    for (const c of best.covers) uncovered.delete(c);
  }

  return selected.map((s) => s.pattern);
}

export function qmMinimalEstimate(
  vars: string[],
  vector: number[],
  mode: AlgebraMode = "sets"
): QmEstimate | null {
  if (!vector || vector.length === 0 || vector.every((b) => b === 0)) {
    const ast: AstNode = { type: "CONST", value: "∅" };
    return { ast, nodes: 1, expr: astToString(ast, mode) };
  }
  if (vector.every((b) => b === 1)) {
    const ast: AstNode = { type: "CONST", value: "U" };
    return { ast, nodes: 1, expr: astToString(ast, mode) };
  }
  if (vars.length > 6) return null;

  const minterms: number[] = [];
  const maxterms: number[] = [];
  for (let i = 0; i < vector.length; i++) {
    if (vector[i] === 1) minterms.push(i);
    else maxterms.push(i);
  }

  const sopPatterns = runQuineMcCluskey(vars, minterms);
  const sopAst = combineTerms(sopPatterns, "INTER", "UNION", vars, false);

  const posPatterns = runQuineMcCluskey(vars, maxterms);
  const posAst = combineTerms(posPatterns, "UNION", "INTER", vars, true);

  const bestAst = countNodes(sopAst) <= countNodes(posAst) ? sopAst : posAst;
  return {
    ast: bestAst,
    nodes: countNodes(bestAst),
    expr: astToString(bestAst, mode)
  };
}

export function detectAlternativeNotation(
  ast: AstNode,
  vars: string[],
  vector: number[],
  mode: AlgebraMode = "sets"
): AlternativeNotation | null {
  const currentStr = astToString(ast, mode);
  const candidates: AlternativeNotation[] = [];

  if (vars.length === 2) {
    const [A, B] = vars;
    const sig = vector.join("");
    if (mode === "logic") {
      if (sig === "1101") candidates.push({ expr: `${A} → ${B}`, label: "Forma condicional" });
      else if (sig === "1011") candidates.push({ expr: `${B} → ${A}`, label: "Forma condicional" });
      else if (sig === "1001") candidates.push({ expr: `${A} ↔ ${B}`, label: "Forma bicondicional" });
      else if (sig === "0110") candidates.push({ expr: `${A} ⊻ ${B}`, label: "Disyunción exclusiva" });
    } else {
      if (sig === "0110") candidates.push({ expr: `${A} △ ${B}`, label: "Diferencia simétrica" });
      else if (sig === "1001") candidates.push({ expr: `¬(${A} △ ${B})`, label: "Complemento de diferencia simétrica" });
      else if (sig === "0010") candidates.push({ expr: `${A} ∖ ${B}`, label: "Diferencia de conjuntos" });
      else if (sig === "0100") candidates.push({ expr: `${B} ∖ ${A}`, label: "Diferencia de conjuntos" });
      else if (sig === "1000") candidates.push({ expr: `¬(${A} ∪ ${B})`, label: "Forma de De Morgan" });
      else if (sig === "1110") candidates.push({ expr: `¬(${A} ∩ ${B})`, label: "Forma de De Morgan" });
    }
  } else if (vars.length === 3 && mode === "sets") {
    const [A, B, C] = vars;
    const sig = vector.join("");
    if (sig === "01101001") candidates.push({ expr: `${A} △ ${B} △ ${C}`, label: "Diferencia simétrica ternaria" });
    else if (sig === "10000000") candidates.push({ expr: `¬(${A} ∪ ${B} ∪ ${C})`, label: "Forma de De Morgan" });
    else if (sig === "11111110") candidates.push({ expr: `¬(${A} ∩ ${B} ∩ ${C})`, label: "Forma de De Morgan" });
  }

  return candidates.find((c) => c.expr !== currentStr) || null;
}

function buildChainAst(nodes: AstNode[], opType: "UNION" | "INTER"): AstNode {
  return nodes.reduce((acc, cur) => ({ type: opType, left: acc, right: cur }));
}

function sharesVariable(a: AstNode, b: AstNode): boolean {
  const va = collectVars(a);
  const vb = collectVars(b);
  return va.some((v) => vb.includes(v));
}

function findImmediateRule(node: AstNode, mode: AlgebraMode): RuleMatch | null {
  const cTrue = constSymbol("U", mode);
  const cFalse = constSymbol("∅", mode);
  const uSym = opSymbol("UNION", mode);
  const iSym = opSymbol("INTER", mode);

  if (node.type === "COMP" && node.child.type === "CONST") {
    const resVal = node.child.value === "U" ? "∅" : "U";
    return {
      newSubtree: { type: "CONST", value: resVal },
      lawId: "complement",
      lawName: mode === "logic" ? "Inverso / negación" : "Ley del complemento",
      explanation: `La negación de ${constSymbol(node.child.value, mode)} equivale a ${constSymbol(resVal, mode)}.`
    };
  }

  if (node.type === "COMP" && node.child.type === "COMP") {
    return {
      newSubtree: cloneAst(node.child.child),
      lawId: "double_comp",
      lawName: mode === "logic" ? "Doble negación" : "Doble complemento",
      explanation: "Se eliminan dos negaciones consecutivas aplicando ¬(¬X) ≡ X."
    };
  }

  if (node.type === "UNION" || node.type === "INTER") {
    const L = node.left;
    const R = node.right;

    if (node.type === "UNION" && ((L.type === "CONST" && L.value === "U") || (R.type === "CONST" && R.value === "U"))) {
      return {
        newSubtree: { type: "CONST", value: "U" },
        lawId: "domination",
        lawName: "Ley de dominación",
        explanation: `Operar con ${cTrue} mediante ${uSym} produce ${cTrue}.`
      };
    }
    if (node.type === "INTER" && ((L.type === "CONST" && L.value === "∅") || (R.type === "CONST" && R.value === "∅"))) {
      return {
        newSubtree: { type: "CONST", value: "∅" },
        lawId: "domination",
        lawName: "Ley de dominación",
        explanation: `Operar con ${cFalse} mediante ${iSym} produce ${cFalse}.`
      };
    }

    if (node.type === "UNION" && L.type === "CONST" && L.value === "∅") {
      return {
        newSubtree: cloneAst(R),
        lawId: "identity",
        lawName: "Ley de identidad",
        explanation: `${cFalse} es neutro respecto a ${uSym}: ${cFalse} ${uSym} X ≡ X.`
      };
    }
    if (node.type === "UNION" && R.type === "CONST" && R.value === "∅") {
      return {
        newSubtree: cloneAst(L),
        lawId: "identity",
        lawName: "Ley de identidad",
        explanation: `${cFalse} es neutro respecto a ${uSym}: X ${uSym} ${cFalse} ≡ X.`
      };
    }
    if (node.type === "INTER" && L.type === "CONST" && L.value === "U") {
      return {
        newSubtree: cloneAst(R),
        lawId: "identity",
        lawName: "Ley de identidad",
        explanation: `${cTrue} es neutro respecto a ${iSym}: ${cTrue} ${iSym} X ≡ X.`
      };
    }
    if (node.type === "INTER" && R.type === "CONST" && R.value === "U") {
      return {
        newSubtree: cloneAst(L),
        lawId: "identity",
        lawName: "Ley de identidad",
        explanation: `${cTrue} es neutro respecto a ${iSym}: X ${iSym} ${cTrue} ≡ X.`
      };
    }

    if (astEqualModuloComm(L, R)) {
      return {
        newSubtree: cloneAst(L),
        lawId: "idempotence",
        lawName: "Idempotencia",
        explanation: `Ambos operandos equivalen a ${astToString(L, mode)}, reduciéndose a uno solo.`
      };
    }

    if (isComplementPair(L, R)) {
      const res = node.type === "UNION" ? "U" : "∅";
      return {
        newSubtree: { type: "CONST", value: res },
        lawId: "complement",
        lawName: mode === "logic" ? "Inverso / complemento" : "Ley del complemento",
        explanation:
          node.type === "UNION"
            ? `Un término operado con su negación mediante ${uSym} da ${cTrue}.`
            : `Un término y su negación bajo ${iSym} son incompatibles y dan ${cFalse}.`
      };
    }

    const opp = node.type === "UNION" ? "INTER" : "UNION";
    if (R.type === opp && (astEqualModuloComm(L, R.left) || astEqualModuloComm(L, R.right))) {
      return {
        newSubtree: cloneAst(L),
        lawId: "absorption",
        lawName: "Ley de absorción",
        explanation: `El término ${astToString(L, mode)} absorbe al subárbol ${astToString(R, mode)}.`
      };
    }
    if (L.type === opp && (astEqualModuloComm(R, L.left) || astEqualModuloComm(R, L.right))) {
      return {
        newSubtree: cloneAst(R),
        lawId: "absorption",
        lawName: "Ley de absorción",
        explanation: `El término ${astToString(R, mode)} absorbe al subárbol ${astToString(L, mode)}.`
      };
    }
  }

  if (node.type === "IMPL") {
    const L = node.left;
    const R = node.right;
    if ((L.type === "CONST" && L.value === "∅") || (R.type === "CONST" && R.value === "U") || astEqualModuloComm(L, R)) {
      return {
        newSubtree: { type: "CONST", value: "U" },
        lawId: "impl_def",
        lawName: "Ley de la implicación",
        explanation: `La implicación se cumple siempre (${cTrue}).`
      };
    }
    if (L.type === "CONST" && L.value === "U") {
      return {
        newSubtree: cloneAst(R),
        lawId: "identity",
        lawName: "Ley de identidad",
        explanation: `${cTrue} → X equivale directamente a X.`
      };
    }
    if (R.type === "CONST" && R.value === "∅") {
      return {
        newSubtree: { type: "COMP", child: cloneAst(L) },
        lawId: "impl_def",
        lawName: "Ley de la implicación",
        explanation: `X → ${cFalse} equivale a la negación ¬X.`
      };
    }
  }

  if (node.type === "BICOND") {
    const L = node.left;
    const R = node.right;
    if (astEqualModuloComm(L, R)) {
      return {
        newSubtree: { type: "CONST", value: "U" },
        lawId: "bicond_def",
        lawName: "Equiv. bicondicional",
        explanation: `Ambos lados son equivalentes, por lo que el bicondicional es ${cTrue}.`
      };
    }
    if (isComplementPair(L, R)) {
      return {
        newSubtree: { type: "CONST", value: "∅" },
        lawId: "bicond_def",
        lawName: "Equiv. bicondicional",
        explanation: `Un término y su negación nunca coinciden; el bicondicional es ${cFalse}.`
      };
    }
  }

  if (node.type === "DIFF") {
    const L = node.left;
    const R = node.right;
    if (R.type === "CONST" && R.value === "∅") {
      return {
        newSubtree: cloneAst(L),
        lawId: "identity",
        lawName: "Ley de identidad",
        explanation: `Restar ${cFalse} deja intacto al conjunto: X ∖ ${cFalse} ≡ X.`
      };
    }
    if ((L.type === "CONST" && L.value === "∅") || (R.type === "CONST" && R.value === "U")) {
      return {
        newSubtree: { type: "CONST", value: "∅" },
        lawId: "domination",
        lawName: "Ley de dominación",
        explanation: `La diferencia da ${cFalse} al partir de ${cFalse} o restar ${cTrue}.`
      };
    }
    if (L.type === "CONST" && L.value === "U") {
      return {
        newSubtree: { type: "COMP", child: cloneAst(R) },
        lawId: "complement",
        lawName: "Ley del complemento",
        explanation: `${cTrue} ∖ X equivale a ¬X.`
      };
    }
    if (astEqualModuloComm(L, R)) {
      return {
        newSubtree: { type: "CONST", value: "∅" },
        lawId: "idempotence",
        lawName: "Idempotencia",
        explanation: `La diferencia de un conjunto consigo mismo es ${cFalse}.`
      };
    }
  }

  if (node.type === "SYMDIFF") {
    const L = node.left;
    const R = node.right;
    if (R.type === "CONST" && R.value === "∅") {
      return {
        newSubtree: cloneAst(L),
        lawId: "identity",
        lawName: "Ley de identidad",
        explanation: `Operar con ${cFalse} conserva X.`
      };
    }
    if (L.type === "CONST" && L.value === "∅") {
      return {
        newSubtree: cloneAst(R),
        lawId: "identity",
        lawName: "Ley de identidad",
        explanation: `Operar con ${cFalse} conserva X.`
      };
    }
    if (R.type === "CONST" && R.value === "U") {
      return {
        newSubtree: { type: "COMP", child: cloneAst(L) },
        lawId: "complement",
        lawName: "Inverso / complemento",
        explanation: `Operar con ${cTrue} equivale a ¬X.`
      };
    }
    if (L.type === "CONST" && L.value === "U") {
      return {
        newSubtree: { type: "COMP", child: cloneAst(R) },
        lawId: "complement",
        lawName: "Inverso / complemento",
        explanation: `Operar con ${cTrue} equivale a ¬X.`
      };
    }
    if (astEqualModuloComm(L, R)) {
      return {
        newSubtree: { type: "CONST", value: "∅" },
        lawId: "idempotence",
        lawName: "Idempotencia",
        explanation: `La diferencia simétrica de un término consigo mismo es ${cFalse}.`
      };
    }
  }

  return null;
}

function findFactoringRule(node: AstNode, mode: AlgebraMode): RuleMatch | null {
  if (node.type !== "UNION" && node.type !== "INTER") return null;
  const outer = node.type;
  const inner = outer === "UNION" ? "INTER" : "UNION";
  const L = node.left;
  const R = node.right;

  if (L.type !== inner || R.type !== inner) return null;

  const pairs = [
    { fL: L.left, oL: L.right, fR: R.left, oR: R.right },
    { fL: L.left, oL: L.right, fR: R.right, oR: R.left },
    { fL: L.right, oL: L.left, fR: R.left, oR: R.right },
    { fL: L.right, oL: L.left, fR: R.right, oR: R.left }
  ];

  for (const p of pairs) {
    if (astEqualModuloComm(p.fL, p.fR)) {
      const factored: AstNode = {
        type: inner,
        left: cloneAst(p.fL),
        right: { type: outer, left: cloneAst(p.oL), right: cloneAst(p.oR) }
      };
      return {
        newSubtree: factored,
        lawId: "distributive",
        lawName: "Propiedad distributiva",
        explanation: `Se factoriza el término común ${astToString(p.fL, mode)} extrayéndolo de ${opSymbol(outer, mode)}.`
      };
    }
  }

  return null;
}

function findChainRegroupRule(node: AstNode, mode: AlgebraMode): RuleMatch | null {
  if (node.type !== "UNION" && node.type !== "INTER") return null;
  const op = node.type;
  const terms = flattenAssoc(node, op);
  if (terms.length < 3) return null;

  const tryMatcher = (matcher: (n: AstNode, m: AlgebraMode) => RuleMatch | null): RuleMatch | null => {
    for (let i = 0; i < terms.length; i++) {
      for (let j = i + 1; j < terms.length; j++) {
        const candidatePair: AstNode = {
          type: op,
          left: cloneAst(terms[i]),
          right: cloneAst(terms[j])
        };
        if (matcher(candidatePair, mode)) {
          const rest = terms.filter((_, idx) => idx !== i && idx !== j).map(cloneAst);
          const regrouped = buildChainAst([candidatePair, ...rest], op);
          if (exactKey(regrouped) !== exactKey(node)) {
            const usedComm = !(i === 0 && j === 1);
            return {
              newSubtree: regrouped,
              lawId: usedComm ? "commutative" : "associative",
              lawName: usedComm ? "Propiedad conmutativa" : "Propiedad asociativa",
              explanation: usedComm
                ? `Se reordenan y agrupan (${astToString(terms[i], mode)} ${opSymbol(op, mode)} ${astToString(terms[j], mode)}) para simplificar.`
                : `Se reagrupan paréntesis sobre (${astToString(terms[i], mode)} ${opSymbol(op, mode)} ${astToString(terms[j], mode)}).`
            };
          }
        }
      }
    }
    return null;
  };

  return tryMatcher(findImmediateRule) || tryMatcher(findFactoringRule);
}

function findDeMorganOrDefRule(
  node: AstNode,
  depth: number,
  totalNodes: number,
  qmNodes: number | null,
  mode: AlgebraMode
): RuleMatch | null {
  // Eliminación de implicación y bicondicional
  if (node.type === "IMPL") {
    return {
      newSubtree: {
        type: "UNION",
        left: { type: "COMP", child: cloneAst(node.left) },
        right: cloneAst(node.right)
      },
      lawId: "impl_def",
      lawName: "Ley de la implicación",
      explanation: `Se convierte ${astToString(node.left, mode)} → ${astToString(node.right, mode)} en ¬${needsParens("COMP", node.left, false) ? "(" + astToString(node.left, mode) + ")" : astToString(node.left, mode)} ∨ ${astToString(node.right, mode)}.`
    };
  }

  if (node.type === "BICOND") {
    return {
      newSubtree: {
        type: "INTER",
        left: {
          type: "UNION",
          left: { type: "COMP", child: cloneAst(node.left) },
          right: cloneAst(node.right)
        },
        right: {
          type: "UNION",
          left: { type: "COMP", child: cloneAst(node.right) },
          right: cloneAst(node.left)
        }
      },
      lawId: "bicond_def",
      lawName: "Equiv. bicondicional",
      explanation: "Se expande el bicondicional como conjunción de ambas implicaciones."
    };
  }

  if (node.type === "COMP" && (node.child.type === "UNION" || node.child.type === "INTER")) {
    const flipped = node.child.type === "UNION" ? "INTER" : "UNION";
    return {
      newSubtree: {
        type: flipped,
        left: { type: "COMP", child: cloneAst(node.child.left) },
        right: { type: "COMP", child: cloneAst(node.child.right) }
      },
      lawId: "demorgan",
      lawName: "Leyes de De Morgan",
      explanation: `La negación sobre ${opSymbol(node.child.type, mode)} se distribuye invirtiendo el operador a ${opSymbol(flipped, mode)}.`
    };
  }

  if (node.type === "DIFF") {
    return {
      newSubtree: {
        type: "INTER",
        left: cloneAst(node.left),
        right: { type: "COMP", child: cloneAst(node.right) }
      },
      lawId: "diff_def",
      lawName: "Definición de diferencia",
      explanation: `Se reescribe ${astToString(node.left, mode)} ∖ ${astToString(node.right, mode)} como intersección con el complemento.`
    };
  }

  if (node.type === "SYMDIFF") {
    const canSimplifyFurther =
      depth > 0 ||
      node.left.type !== "VAR" ||
      node.right.type !== "VAR" ||
      (qmNodes !== null && totalNodes > qmNodes);
    if (canSimplifyFurther) {
      return {
        newSubtree: {
          type: "UNION",
          left: {
            type: "INTER",
            left: cloneAst(node.left),
            right: { type: "COMP", child: cloneAst(node.right) }
          },
          right: {
            type: "INTER",
            left: { type: "COMP", child: cloneAst(node.left) },
            right: cloneAst(node.right)
          }
        },
        lawId: "symdiff_def",
        lawName: "Diferencia simétrica / XOR",
        explanation: `Se expande ${astToString(node.left, mode)} ${opSymbol("SYMDIFF", mode)} ${astToString(node.right, mode)}.`
      };
    }
  }

  return null;
}

function findForwardDistributiveRule(
  node: AstNode,
  visitedCanon: Set<string>,
  mode: AlgebraMode
): RuleMatch | null {
  if (node.type !== "INTER" && node.type !== "UNION") return null;
  const outer = node.type;
  const inner = outer === "INTER" ? "UNION" : "INTER";

  const tryDistribute = (single: AstNode, compound: AstNode, singleOnLeft: boolean): RuleMatch | null => {
    if (compound.type !== inner) return null;
    const relevant =
      sharesVariable(single, compound.left) || sharesVariable(single, compound.right);
    if (!relevant) return null;

    if (outer === "UNION") {
      const hasPair =
        isComplementPair(single, compound.left) ||
        isComplementPair(single, compound.right) ||
        astEqualModuloComm(single, compound.left) ||
        astEqualModuloComm(single, compound.right);
      if (!hasPair) return null;
    }

    const distributed: AstNode = singleOnLeft
      ? {
          type: inner,
          left: { type: outer, left: cloneAst(single), right: cloneAst(compound.left) },
          right: { type: outer, left: cloneAst(single), right: cloneAst(compound.right) }
        }
      : {
          type: inner,
          left: { type: outer, left: cloneAst(compound.left), right: cloneAst(single) },
          right: { type: outer, left: cloneAst(compound.right), right: cloneAst(single) }
        };

    if (visitedCanon.has(canonicalKey(distributed))) return null;

    return {
      newSubtree: distributed,
      lawId: "distributive",
      lawName: "Propiedad distributiva",
      explanation: `Se distribuye ${astToString(single, mode)} sobre ${astToString(compound, mode)} para habilitar cancelaciones.`
    };
  };

  return (
    tryDistribute(node.left, node.right, true) ||
    tryDistribute(node.right, node.left, false)
  );
}

function replaceAtPath(root: AstNode, path: PathSegment[], newSubtree: AstNode): AstNode {
  if (path.length === 0) return cloneAst(newSubtree);
  const copy = cloneAst(root);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let cur: any = copy;
  for (let i = 0; i < path.length - 1; i++) {
    cur = cur[path[i]];
  }
  cur[path[path.length - 1]] = cloneAst(newSubtree);
  return copy;
}

function searchSubtree(
  node: AstNode,
  matcher: (n: AstNode, depth: number) => RuleMatch | null,
  path: PathSegment[] = [],
  depth = 0
): ({ path: PathSegment[] } & RuleMatch) | null {
  const hit = matcher(node, depth);
  if (hit) return { path, ...hit };

  if (node.type === "COMP") {
    const res = searchSubtree(node.child, matcher, [...path, "child"], depth + 1);
    if (res) return res;
  } else if (node.type !== "VAR" && node.type !== "CONST") {
    const leftRes = searchSubtree(node.left, matcher, [...path, "left"], depth + 1);
    if (leftRes) return leftRes;
    const rightRes = searchSubtree(node.right, matcher, [...path, "right"], depth + 1);
    if (rightRes) return rightRes;
  }
  return null;
}

export function simplifyExpression(
  initialAst: AstNode,
  mode: AlgebraMode = "sets"
): SimplificationResult {
  const vars = collectVars(initialAst);
  const canVerifyTruth = vars.length <= 8;
  const originalVector = canVerifyTruth ? computeTruthVector(initialAst, vars) : null;
  const qm = canVerifyTruth && vars.length <= 6 && originalVector ? qmMinimalEstimate(vars, originalVector, mode) : null;

  let currentAst = cloneAst(initialAst);
  const steps: SimplificationStep[] = [];
  const visitedExact = new Set<string>([exactKey(currentAst)]);
  const visitedCanon = new Set<string>([canonicalKey(currentAst)]);
  const MAX_STEPS = 48;

  for (let iter = 0; iter < MAX_STEPS; iter++) {
    const curNodes = countNodes(currentAst);
    const qmNodes = qm ? qm.nodes : null;

    let match =
      searchSubtree(currentAst, (n) => findImmediateRule(n, mode)) ||
      searchSubtree(currentAst, (n) => findChainRegroupRule(n, mode)) ||
      searchSubtree(currentAst, (n) => findFactoringRule(n, mode)) ||
      searchSubtree(currentAst, (n, d) => findDeMorganOrDefRule(n, d, curNodes, qmNodes, mode));

    if (!match) {
      match = searchSubtree(currentAst, (n) => findForwardDistributiveRule(n, visitedCanon, mode));
    }

    if (!match) break;

    const nextAst = replaceAtPath(currentAst, match.path, match.newSubtree);
    const nextExact = exactKey(nextAst);
    if (visitedExact.has(nextExact)) break;

    if (canVerifyTruth) {
      const nextVec = computeTruthVector(nextAst, vars);
      if (!vectorsEqual(originalVector, nextVec)) break;
    }

    steps.push({
      index: steps.length + 1,
      beforeAst: cloneAst(currentAst),
      afterAst: cloneAst(nextAst),
      beforeStr: astToString(currentAst, mode),
      afterStr: astToString(nextAst, mode),
      path: match.path,
      lawId: match.lawId,
      lawName: match.lawName,
      explanation: match.explanation
    });

    visitedExact.add(nextExact);
    visitedCanon.add(canonicalKey(nextAst));
    currentAst = nextAst;
  }

  if (qm && countNodes(currentAst) > qm.nodes) {
    const qmVec = computeTruthVector(qm.ast, vars);
    if (vectorsEqual(originalVector, qmVec)) {
      steps.push({
        index: steps.length + 1,
        beforeAst: cloneAst(currentAst),
        afterAst: cloneAst(qm.ast),
        beforeStr: astToString(currentAst, mode),
        afterStr: qm.expr,
        path: [],
        lawId: "distributive",
        lawName: "Forma mínima (Quine-McCluskey)",
        explanation:
          "El minimizador de Quine-McCluskey deduce la forma canónica equivalente más compacta."
      });
      currentAst = cloneAst(qm.ast);
    }
  }

  const finalVars = collectVars(currentAst);
  const finalVector = canVerifyTruth ? computeTruthVector(currentAst, vars) : null;
  const verified = canVerifyTruth ? vectorsEqual(originalVector, finalVector) : true;
  const alternative =
    canVerifyTruth && originalVector ? detectAlternativeNotation(currentAst, vars, originalVector, mode) : null;

  return {
    mode,
    initialAst,
    finalAst: currentAst,
    initialStr: astToString(initialAst, mode),
    finalStr: astToString(currentAst, mode),
    initialLatex: astToLatex(initialAst, mode),
    finalLatex: astToLatex(currentAst, mode),
    initialNodes: countNodes(initialAst),
    finalNodes: countNodes(currentAst),
    vars,
    finalVars,
    originalVector,
    finalVector,
    verified,
    canVerifyTruth,
    qm,
    alternative,
    steps
  };
}
