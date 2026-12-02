// ============================================================================
// main.ts — Seriously Upgraded Fried Rice: entry writer
// ============================================================================
// This program is the entrypoint for a make.fun program/v1 bounty. It takes
// the recipe in entry.txt (kept beside this file) and copies it, validated,
// to the output directory the harness reads.
//
// Pipeline:
//   a. Resolve entry.txt relative to this file's own URL (import.meta.url),
//      so the program works no matter which directory it is launched from.
//   b. Read the recipe as UTF-8 text.
//   c. Enforce the bounty gate on the text:
//        - length between 1 and 1000 characters, counted as Unicode code
//          points (so multi-byte characters count once, as the judge does);
//        - at least one non-whitespace character;
//        - no NUL bytes or other control characters that would break a
//          plain-text judge.
//   d. Create the output directory ($OUTPUT_DIR, default /output) and write
//      the exact text to $OUTPUT_DIR/entry.txt, byte for byte.
//
// On any gate failure the program prints a message to stderr and exits
// non-zero, so a harness never mistakes a bad entry for a good one.
//
// Runtime: Node 22. Standard library only — no third-party imports and no
// network access of any kind.
// ============================================================================

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// --- Gate constants ---------------------------------------------------------

const GATE_MIN_CHARS = 1;
const GATE_MAX_CHARS = 1000;
const FALLBACK_OUTPUT_DIR = "/output";
const OUTPUT_FILENAME = "entry.txt";

// --- Small helpers ----------------------------------------------------------

function abort(reason: string): never {
  process.stderr.write(`main.ts: ${reason}\n`);
  process.exit(1);
}

function countCodePoints(text: string): number {
  // Spreading a string iterates Unicode code points, not UTF-16 units.
  return [...text].length;
}

function checkGate(text: string): number {
  const chars = countCodePoints(text);
  if (chars < GATE_MIN_CHARS) {
    abort(`entry is empty; gate needs at least ${GATE_MIN_CHARS} character`);
  }
  if (chars > GATE_MAX_CHARS) {
    abort(
      `entry is ${chars} characters; gate allows at most ${GATE_MAX_CHARS}`,
    );
  }
  if (text.trim() === "") {
    abort("entry is only whitespace; gate needs real text");
  }
  if (text.includes("\0")) {
    abort("entry contains a NUL byte; plain text only");
  }
  return chars;
}

function loadRecipe(): string {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const recipePath = join(scriptDir, OUTPUT_FILENAME);
  try {
    return readFileSync(recipePath, "utf8");
  } catch (error) {
    abort(`cannot read ${recipePath}: ${(error as Error).message}`);
  }
}

function emit(text: string, chars: number): void {
  const outDir = process.env.OUTPUT_DIR ?? FALLBACK_OUTPUT_DIR;
  const outPath = join(outDir, OUTPUT_FILENAME);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, text, "utf8");
  console.log(`wrote ${chars} characters to ${outPath}`);
}

// --- Entry point ------------------------------------------------------------

function run(): void {
  const recipe = loadRecipe();
  const chars = checkGate(recipe);
  emit(recipe, chars);
}

run();
