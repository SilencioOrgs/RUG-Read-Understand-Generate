# RUG — Engineering STEM Tutor

> **Learn Physics, Calculus, and Circuits straight from your PDFs** — with human-readable stacked equations, interactive 3D/2D physics simulations, scientific calculator keystroke coaching, source-page validation, flashcard drills, and a printable cross-textbook formula cheat sheet.

RUG is a mobile-first web prototype engineered to match native React Native ergonomics (`h-[100dvh]` edge-to-edge on phones, centered `430px` mobile frame on desktop) while faithfully implementing all 16 screens from the Stitch design system in `/design`. The application currently runs in **frontend-only mockup mode** with deterministic STEM seed data and `localStorage` persistence so every study workflow can be polished end-to-end before wiring a live backend.

---

## Key Features

### 1. PDF Study Shelf & Extraction Workflow
- **Preloaded Engineering Library**: Ships with three indexed STEM textbooks:
  - `EngPhys_Ch04_Dynamics.pdf` (*Physics — Dynamics*, 48 pages, 6 diagrams)
  - `Calc2_Ch03_Integrals.pdf` (*Calculus — Integrals*, 36 pages, 4 diagrams)
  - `EE_Ch02_Thevenin_Nodes.pdf` (*Circuits — Thevenin & Nodes*, 42 pages, 5 diagrams)
- **Mock Import & Local PDF Synthesizer**: Import additional catalog textbooks (e.g., `Thermodynamics_Lec02.pdf`) or pick any local `.pdf` file to run the animated extraction progress workflow (`Parsing text & stacked equations...` → `Detecting vector diagrams...` → `Indexing Worked Examples...`).
- **Library Switcher**: Switch active textbooks or remove PDFs from your Study Shelf; removing the last textbook transitions cleanly to the Empty Workspace onboarding state.

### 2. Interactive Study Hub & Bookmarked Formulas
- **Quick-Reference Bookmark Shelf**: Pin equations from Formula Reviewer, Tutor Chat, or PDF Reader into a horizontally snapping card carousel (`scroll-px-md` aligned to the 16px layout rail).
- **Real-Time Search & Topic Filters**: Multi-token keyword search across equation titles, math symbols, units, calculator tips, textbook names, and page numbers, combined with dynamic topic filter chips (`All`, `Dynamics`, `Integrals`, etc.).
- **Flashcard Review Mode**: Self-test memorization of bookmarked equations with two study directions (**Recall Equation** and **Recall Concept**), deck shuffling, keyboard shortcuts (`Space` to flip, `←`/`1` Need Practice, `→`/`2` Got It, `Esc` to close), mastery percentage summary, and one-tap **Practice Missed** retries.
- **Printable & Quick-View Formula Cheat Sheet**: Summarize all bookmarked equations across every loaded textbook in one unified sheet:
  - Toggle **By Textbook** or **By Subject** grouping.
  - Scope to **All Textbooks** or isolate a single loaded PDF.
  - Switch between **Detailed** (stacked equations + SI units + Sci-Calc tips) and **Compact** quick-scan density.
  - One-tap **Copy Sheet** (clean Markdown summary) and **Print / PDF** (`window.print()` with dedicated `@media print` paper rules).

### 3. Source Page Verification (Anti-Hallucination Grounding)
- Every extracted example, governing equation, quiz question, tutor formula, flashcard answer, and cheat sheet row includes a `Verify · p. X` citation trigger.
- Tapping a citation opens the **Source Page Preview Sheet**, showing the exact textbook excerpt, highlighted quote, vector diagram, and original equation so students can verify accuracy or jump straight to that exact page in the full **PDF Reader**.

### 4. Interactive PDF Reader & Vector Diagram Overlay
- Page-by-page textbook reader with auto-detected vector diagram bounding boxes (`Fig. 4.2`, `Fig. 4.5`, etc.).
- Highlighted quote callouts when arriving from a source verification jump.
- Bookmark equations directly from any textbook page or tap a diagram to attach it straight to **Tutor Chat**.

### 5. Context-Aware STEM Tutor Chat & 3D/2D Simulation Stage
- **Live Interactive Stage**: Three.js + GSAP powered simulations for inclined planes (`incline`), projectile motion (`projectile`), definite integral area (`integral`), and resistive circuits (`circuit`), with live sliders (`mass`, `angle`, `friction`, `velocity`, `upperBound`, `resistance`) that recalculate physics outputs in real time.
- **Words vs. Math Study Modes**: Switch between conceptual narrative explanations (`words`) and step-by-step symbolic derivations (`math`) with toggleable stacked fractions (`StackedMath`).

### 6. Scientific Calculator Keystroke Coach & Techniques Guide
- **Model Selector**: Supports `Casio fx-991ES PLUS`, `Canon F-789SGA`, and `v2 Preview`.
- **Interactive Keystroke Coach**: Step-by-step button sequence playback with LCD preview and DEG/RAD angle-mode exam traps.
- **Techniques Guide**: Dedicated exam shortcuts for `SHIFT + SOLVE`, `STAT Regression`, `Complex / Polar`, and numerical `Integration`.

### 7. Formula & Concept Reviewer + Adaptive Test Me Quizzes
- **Reviewer Screen**: Filter chapter notes by `All Notes`, `Equations`, `Bookmarked`, `Exam Traps`, and `Units Check`, with expandable Sci-Calc tips and direct access to the Formula Cheat Sheet.
- **Test Me Screen**: Two-stage exam verification — first verify the symbolic setup step (`Option A` vs `Option B`), then solve for the numerical multiple-choice answer — culminating in a **Session Summary Modal** with one-tap **Review Missed**.

---

## Screen Architecture & Stitch Mapping

| Screen / Overlay | Component | Stitch Spec Reference |
| --- | --- | --- |
| Splash | `src/screens/SplashScreen.tsx` | `Screen_01__Splash.html` |
| Overview & Study Mode | `src/screens/OverviewScreen.tsx` | `Screen_02__Overview___Study_Mode.html` |
| Sci-Calc Techniques Guide | `src/screens/SciCalcGuideScreen.tsx` | `Screen_03__Sci-Calc_Techniques_Guide.html` |
| Empty Workspace | `src/screens/EmptyWorkspaceScreen.tsx` | `Screen_04__Empty_Workspace.html` |
| Import PDF / Parsing Modal | `src/components/Modals.tsx` | `Screen_05__Modal___Import_PDF___Parsing.html` |
| Extraction Complete | `src/screens/ExtractionCompleteScreen.tsx` | `Screen_06__Extraction_Complete.html` |
| Extracted PDF Study Hub | `src/screens/ExtractedHubScreen.tsx` | `Screen_07__Extracted_PDF_Hub.html` |
| PDF Library Switcher Modal | `src/components/Modals.tsx` | `Screen_08__Modal___PDF_Library_Switcher.html` |
| PDF Reader & Diagram Overlay | `src/screens/PdfReaderScreen.tsx` | `Screen_09__PDF_Reader___Diagram_Overlay.html` |
| Tutor Chat & 3D Stage | `src/screens/TutorChatScreen.tsx` | `Screen_10__Tutor_Chat___3D_Stage.html` |
| Sci-Calc Keystroke Coach | `src/screens/SciCalcCoachScreen.tsx` | `Screen_11__Sci-Calc_Keystroke_Coach.html` |
| Formula & Concept Reviewer | `src/screens/ReviewerScreen.tsx` | `Screen_12__Formula___Concept_Reviewer.html` |
| Unlocked Test Me Quiz | `src/screens/TestMeScreen.tsx` | `Screen_13__Unlocked_Test_Me.html` |
| Test Me Summary Modal | `src/components/Modals.tsx` | `Screen_14__Modal___Test_Me_Summary___Confirm.html` |
| App Settings | `src/screens/SettingsScreen.tsx` | `Screen_15__App_Settings.html` |
| Modals, Sheets & UI Kit | `src/components/Modals.tsx` | `Screen_16__Modals___UI_Component_Kit.html` |
| Source Page Preview Sheet | `src/components/SourcePagePreviewSheet.tsx` | Extension — Source validation preview |
| Flashcard Review Modal | `src/components/BookmarkFlashcardModal.tsx` | Extension — Active recall drill |
| Formula Cheat Sheet Modal | `src/components/FormulaCheatSheetModal.tsx` | Extension — Cross-textbook printable sheet |

---

## Tech Stack

- **Framework**: React 19 + TypeScript 5.7 + Vite 8
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`, semantic `@theme` tokens in `src/index.css`)
- **Motion & Physics Visuals**: `motion/react` (spring transitions, shared-layout `layoutId` pills, reduced-motion aware), `three` (3D interactive stage), `gsap`
- **Typography**: `Unbounded` (brand wordmark), `Inter` (UI & headings), `STIX Two Text` (stacked academic equations), `JetBrains Mono` (calculator LCD & page indices)
- **Testing**: Node built-in test runner (`node:test` + `node:assert/strict`) executed via `tsx`

---

## Design System Tokens

Defined in `src/index.css` via Tailwind v4 `@theme`:

- **Surfaces**: Warm paper canvas (`#f2f1ee`), crisp white cards (`#ffffff`), hairline borders (`#ececec`), control edges (`#d5d4d2`), deep ink (`#0a0a0a`), dark pill CTA (`#1a1a1a`).
- **Semantic Accents**: Orange focus & primary highlights (`#e96e3a` / `#ffd6c5`), Physics green (`#3aa65e` / `#b8e9c8`), Calculus blue (`#3f96f3` / `#c5e0fc`), Circuits/Sci-Calc purple (`#a27aff` / `#e4d9fc`), Verification amber (`#ffa800` / `#fde3af`), Exam Trap red (`#ed6f68` / `#ffccc9`).
- **Mobile-First Ergonomics**: Hidden native scrollbars (`.no-scrollbar`), `overscroll-behavior: none`, consistent `60px` frosted top bars, floating `BottomPillNav` with `pb-28` clearance, and dedicated `@media print` rules for clean full-page printing.

---

## Project Structure

```text
.
├── design/                        # Original 16 Stitch HTML design artifacts
├── index.html                     # Entry HTML with Google Fonts & metadata
├── metadata.json                  # App metadata & capabilities
├── package.json                   # Dependencies and npm scripts
├── src/
│   ├── App.tsx                    # Root shell, navigation transitions, state & modals
│   ├── index.css                  # Tailwind v4 theme tokens, touch helpers & print CSS
│   ├── main.tsx                   # React root mount
│   ├── types.ts                   # Shared TypeScript interfaces & domain models
│   ├── data/
│   │   └── libraryData.ts         # Preloaded STEM PDFs, examples, formulas, quizzes & Sci-Calc guides
│   ├── components/
│   │   ├── BookmarkFlashcardModal.tsx
│   │   ├── BookmarkShelf.tsx
│   │   ├── BottomPillNav.tsx
│   │   ├── DiagramSvg.tsx
│   │   ├── FormulaCheatSheetModal.tsx
│   │   ├── Modals.tsx
│   │   ├── SimulationStage.tsx
│   │   ├── SourcePagePreviewSheet.tsx
│   │   └── StackedMath.tsx
│   ├── screens/
│   │   ├── EmptyWorkspaceScreen.tsx
│   │   ├── ExtractedHubScreen.tsx
│   │   ├── ExtractionCompleteScreen.tsx
│   │   ├── OverviewScreen.tsx
│   │   ├── PdfReaderScreen.tsx
│   │   ├── ReviewerScreen.tsx
│   │   ├── SciCalcCoachScreen.tsx
│   │   ├── SciCalcGuideScreen.tsx
│   │   ├── SettingsScreen.tsx
│   │   ├── SplashScreen.tsx
│   │   ├── TestMeScreen.tsx
│   │   └── TutorChatScreen.tsx
│   └── utils/
│       ├── bookmarks.ts           # Bookmark IDs, builders, toggle, search & topic filtering
│       ├── bookmarks.test.ts
│       ├── cheatSheet.ts          # Cross-textbook grouping, filtering, stats & Markdown export
│       ├── cheatSheet.test.ts
│       ├── flashcards.ts          # Session state machine, mastery scoring & Fisher-Yates shuffle
│       ├── flashcards.test.ts
│       ├── sourceCitation.ts      # Page lookup & citation highlight helpers
│       ├── sourceCitation.test.ts
│       ├── stemMath.ts            # Live physics/calculus/circuit solvers & mock tutor replies
│       └── stemMath.test.ts
└── vite.config.ts
```

---

## Getting Started

### Prerequisites
- Node.js 20+ and npm

### Installation & Development

```bash
# Install dependencies
npm install

# Start the development server on http://localhost:3000
npm run dev
```

### Build & Type-Check

```bash
# TypeScript static check
npm run lint

# Production build (outputs to dist/)
npm run build
```

### Running Unit Tests

Core business logic (physics/calculus solvers, source citation resolution, bookmark search/filtering, flashcard session state machine, and formula cheat sheet grouping/export) is decoupled from UI components and verified with Node's native test runner:

```bash
npx tsx --test \
  src/utils/stemMath.test.ts \
  src/utils/sourceCitation.test.ts \
  src/utils/bookmarks.test.ts \
  src/utils/flashcards.test.ts \
  src/utils/cheatSheet.test.ts
```

---

## Local Persistence & URL Deep-Linking

### `localStorage` Keys
- `rug_pdfs_v2` — Loaded textbooks on the user's Study Shelf
- `rug_bookmarks_v1` — Saved equations across all textbooks
- `rug_settings_v1` — Calculator model, stacked fractions toggle, 3D simulation toggle, DEG/RAD alerts, diagram auto-detection, and cache size
- `rug_study_mode_v1` — Preferred explanation mode (`"words"` | `"math"`)

### Direct Screen Query Parameters
Helpful for rapid testing or jumping straight to a screen during development:
- `/?autostart=1` — Skips the Splash screen directly to Overview
- `/?screen=hub` — Opens the Extracted PDF Study Hub directly
- `/?screen=reviewer` — Opens the Formula & Concept Reviewer
- `/?screen=tutor-chat` — Opens Tutor Chat & 3D Simulation Stage
- `/?screen=pdf-reader` — Opens the Interactive PDF Reader
- `/?screen=scicalc-coach` | `/?screen=scicalc-guide` | `/?screen=test-me` | `/?screen=settings`

---

## Roadmap & Next Steps

- **Real PDF Parsing & OCR Pipeline**: Replace `createMockPdfFromLocalFile` with a server-side PDF extraction service (equation LaTeX parsing + figure bounding-box detection).
- **Live AI STEM Tutor**: Wire `handleSendChatMessage` to a server-side Gemini API proxy route grounded on extracted textbook chunks and live simulation parameters.
- **Cross-Device Sync**: Persist textbooks, bookmarks, flashcard spaced-repetition progress, and quiz mastery in a cloud database.
- **React Native Port**: The current component hierarchy, hidden scrollbars, spring transitions, and bounded `430px` viewport shell are structured to map directly onto React Native views (`ScrollView`, `Modal`, `Reanimated`).
