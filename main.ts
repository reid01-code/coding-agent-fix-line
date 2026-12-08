import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// One system-prompt line that closes the broken verification loop:
// an agent must prove a fix with a real command run, not with reasoning.
const LINE =
  "Before claiming a fix is done, run the project's real test or build command, quote its pass or fail result, and if it fails, fix it and re-run until it passes.";

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function checkLine(line: string): void {
  if (line.length < 1 || line.length > 200) {
    fail(`LINE must be 1-200 characters, got ${line.length}`);
  }
  if (line !== line.trim()) {
    fail("LINE must not have leading or trailing whitespace");
  }
  if (line.includes("\n") || line.includes("\r")) {
    fail("LINE must be a single line");
  }
  if (!line.endsWith(".")) {
    fail("LINE must end with a period");
  }
  const terminators = [...line].filter((c) => c === "." || c === "!" || c === "?").length;
  if (terminators !== 1) {
    fail(`LINE must be exactly one sentence, found ${terminators} terminators`);
  }
  // Content check for the verification-loop failure mode: the line must
  // name running a real check, reporting its outcome, and re-running it.
  if (!/run/i.test(line) || !/test|build/i.test(line) || !/re-run/i.test(line)) {
    fail("LINE must mention running a test or build and re-running it");
  }
  // Tightened check: the agent must quote the actual command output as
  // evidence, and the line must contain no hedging words that let it
  // water the requirement down.
  if (!/quote/i.test(line)) {
    fail("LINE must require quoting the command result");
  }
  if (/\b(try|maybe|probably|should try)\b/i.test(line)) {
    fail("LINE must not contain hedging words");
  }
}

checkLine(LINE);

const outputDir = process.env.MAKEFUN_OUTPUT_DIR;
if (!outputDir) {
  fail("MAKEFUN_OUTPUT_DIR is not set");
}
mkdirSync(outputDir, { recursive: true });
const outPath = join(outputDir, "entry.txt");
const payload = LINE + "\n";
writeFileSync(outPath, payload, "utf8");
const roundTrip = readFileSync(outPath);
if (!roundTrip.equals(Buffer.from(payload, "utf8"))) {
  fail("entry.txt round-trip mismatch");
}
console.log(LINE);
