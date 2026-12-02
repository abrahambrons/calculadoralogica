# Simplificador de Teoría de Conjuntos y Lógica

Aplicación web educativa e interactiva para simplificar expresiones simbólicas de **Teoría de Conjuntos** y **Lógica Proposicional** paso a paso, con notación tipográfica estilo libro de texto / LaTeX, verificación matemática por tabla de verdad y diagramas de Venn interactivos.

## Características principales

- **Modo dual (`Conjuntos` | `Lógica`)**:
  - **Conjuntos**: Variables `A, B, C, D...`, universo `U`, vacío `∅`, negación prefija `¬`, unión `∪`, intersección `∩`, diferencia `∖` y diferencia simétrica `△`.
  - **Lógica**: Proposiciones `P, Q, R, S...`, constantes `V` y `F`, negación `¬`, disyunción `∨`, conjunción `∧`, condicional `→` y bicondicional `↔`.
- **Notación académica y LaTeX**: Variables en cursiva serif (`STIX Two Text`), operadores rectos, negación prefija (`¬A`, `¬P`), alternancia automática de delimitadores `()`, `[]`, `{}` y botón para copiar la expresión o su código LaTeX (`TeX`).
- **Motor simbólico verificable**: Analizador AST descendente recursivo, reescritura paso a paso con leyes algebraicas (`De Morgan`, `Distributiva`, `Absorción`, `Implicación`, etc.), minimización con Quine-McCluskey y comprobación exacta de equivalencia en las $2^n$ combinaciones.
- **Visualización interactiva**:
  - Trazado paso a paso (`≡ ... (Ley aplicada)`), modo reproducción automática y resaltado de subárboles modificados.
  - Diagrama de Venn interactivo (1 a 3 conjuntos) y tabla de pertenencia / tabla de verdad `V` / `F` con clasificación automática (**Tautología**, **Contradicción** o **Contingencia**).
- **Diseño adaptable (Mobile-First)**: Soporte automático para tema claro/oscuro, teclado táctil integrado y barra inferior móvil.

## Desarrollo local

Requisitos: **Node.js 20+** y `npm`.

```bash
# 1. Instalar dependencias (el archivo .npmrc ya incluye legacy-peer-deps=true)
npm install --legacy-peer-deps

# 2. Iniciar servidor de desarrollo
npm run dev

# 3. Verificar tipos y compilar para producción
npm run lint
npm run build
```

La compilación estática se genera en la carpeta `dist/`.

## Atajos de teclado rápidos

| Atajo | Conjuntos | Lógica |
| --- | --- | --- |
| `~`, `!` o `'` | `¬` | `¬` |
| `u` o `v` o `\|` | `∪` | `∨` |
| `n` o `&` | `∩` | `∧` |
| `\` o `-` | `∖` | `∖` |
| `^` | `△` | `⊻` |
| `->` / `<->` | `→` / `↔` | `→` / `↔` |
| `0` / `1` | `∅` / `U` | `F` / `V` |

## Despliegue en GitHub Pages (`github.io`)

El proyecto ya incluye `base: './'` en `vite.config.ts` y un flujo automático en `.github/workflows/deploy.yml`.

### Opción A: Automático con GitHub Actions (recomendado)

1. Crea un repositorio en GitHub (por ejemplo `simplificador-conjuntos`, o `<tu-usuario>.github.io` si quieres publicarlo en la raíz).
2. Sube el proyecto a la rama `main`:
   ```bash
   git init
   git add .
   git commit -m "Primer commit"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
   git push -u origin main
   ```
3. En GitHub, entra a **Settings → Pages**.
4. En **Build and deployment → Source**, selecciona **GitHub Actions**.
5. Cada vez que hagas `git push` a `main`, GitHub ejecutará `npm run build` y publicará la web en:
   - `https://TU_USUARIO.github.io/TU_REPO/` (repositorio de proyecto)
   - o `https://TU_USUARIO.github.io/` (si el repositorio se llama `TU_USUARIO.github.io`).

### Opción B: Manual con `gh-pages`

Si prefieres subir únicamente la carpeta compilada `dist/`:

```bash
npm install -D gh-pages
npm run build
npx gh-pages -d dist
```

Luego ve a **Settings → Pages**, elige **Deploy from a branch** y selecciona la rama `gh-pages` (`/ (root)`).
