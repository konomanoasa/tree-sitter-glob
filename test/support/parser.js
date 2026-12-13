import assert from "node:assert/strict";
import { mkdtempDisposableSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after } from "node:test";
import { minimatch } from "@konomanoasa/tree-sitter-glob";
import Parser from "tree-sitter";
import { buildParser, runTreeSitter } from "../../scripts/tree-sitter.js";

const scratch = mkdtempDisposableSync(join(tmpdir(), "glob-parsers-"));
after(() => scratch.remove());
const libraries = new Map();

export function parseUtf8(grammar, input, hasError, edits = []) {
  if (!libraries.has(grammar.name))
    libraries.set(grammar.name, buildParser(grammar, scratch.path));
  const result = runTreeSitter(
    [
      "parse",
      "--lib-path",
      libraries.get(grammar.name),
      "--lang-name",
      grammar.name,
      "--encoding",
      "utf8",
      "--cst",
      ...edits.flatMap((edit) => ["--edits", edit]),
    ],
    { input },
  );
  assert.ifError(result.error);
  assert.equal(
    result.status,
    hasError ? 1 : 0,
    `${grammar.name} ${edits.join(", ")}\n${result.stdout}${result.stderr}`,
  );
  const rows = result.stdout
    .split("\n")
    .filter((line) => /^\d+:\d+ /.test(line));
  assert.ok(rows.length > 0);
  assert.equal(
    rows.some((line) => /\b(ERROR|MISSING)\b/.test(line)),
    hasError,
  );
  return rows;
}

export function createParser(language = minimatch) {
  const parser = new Parser();
  parser.setLanguage(language);
  return parser;
}

export function range(startIndex, endIndex, row = 0, lineStart = 0) {
  return {
    startIndex,
    endIndex,
    startPosition: { row, column: startIndex - lineStart },
    endPosition: { row, column: endIndex - lineStart },
  };
}
