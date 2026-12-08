// main.ts
//
// One-sentence system-prompt line for AI coding agents, targeting the
// verification-loop failure mode: agents jump to editing code without
// reproducing the bug, then declare victory without re-running the test.
//
// The program validates the line, writes it to
// $MAKEFUN_OUTPUT_DIR/entry.txt, reads it back, verifies the round trip
// byte-for-byte, and prints the line.
//
// Run with Node 22+ (standard library only):
//   MAKEFUN_OUTPUT_DIR=<dir> node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The entry: one sentence an agent can paste straight into a system
// prompt or CLAUDE.md. It pins down both halves of the verification
// loop — reproduce first, re-run the same check after the fix.
const LINE =
  "Never fix what you have not reproduced: first make the bug fail on demand, then change code, then re-run the same check and only declare victory when it passes.";

// --- checks ---------------------------------------------------------------

function reject(reason: string): never {
  throw new Error(`LINE rejected: ${reason}`);
}

// 1. Length: the competition caps the line at 200 characters.
if (LINE.length < 1 || LINE.length > 200) {
  reject(`length is ${LINE.length} characters, must be 1-200`);
}

// 2. Exactly one sentence: a single sentence-ending mark, the final period.
const endMarks = LINE.match(/[.!?]/g) ?? [];
if (endMarks.length !== 1 || !LINE.endsWith(".")) {
  reject("must be exactly one sentence ending with a period");
}

// 3. One clean line: no surrounding whitespace, no embedded line breaks.
if (LINE !== LINE.trim()) {
  reject("must not start or end with whitespace");
}
if (LINE.includes("\n") || LINE.includes("\r")) {
  reject("must be a single line");
}

// 4. Content: the loop is only closed when both halves are present —
// reproducing the bug before the fix and re-running the check after it.
const lower = LINE.toLowerCase();
if (!lower.includes("reproduce")) {
  reject("must say to reproduce the bug before changing code");
}
if (!lower.includes("re-run")) {
  reject("must say to re-run the check after the fix");
}

// 5. Prompt-line style: starts with a capital letter, no doubled spaces,
// so it reads as a clean sentence when pasted into a system prompt.
if (!/^[A-Z]/.test(LINE)) {
  reject("must start with a capital letter");
}
if (LINE.includes("  ")) {
  reject("must not contain double spaces");
}

// --- output ---------------------------------------------------------------

const outDir = process.env.MAKEFUN_OUTPUT_DIR;
if (!outDir) {
  console.error("error: MAKEFUN_OUTPUT_DIR is not set");
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
const entryPath = join(outDir, "entry.txt");
writeFileSync(entryPath, LINE + "\n", "utf8");

// Read back and confirm the file matches LINE byte-for-byte.
const written = readFileSync(entryPath, "utf8");
if (written !== LINE + "\n") {
  console.error("error: entry.txt does not match LINE after round trip");
  process.exit(1);
}

console.log(LINE);
