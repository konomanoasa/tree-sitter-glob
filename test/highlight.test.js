import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, test } from "node:test";
import {
  minimatch,
  pep639_glob,
  picomatch,
  posix_fnmatch,
  posix_glob,
  py_fnmatch,
  py_glob,
  rs_glob,
  rs_globset,
} from "@konomanoasa/tree-sitter-glob";
import Parser from "tree-sitter";
import { configuration, createTreeSitter } from "../scripts/tree-sitter.js";
import { createParser } from "./support/parser.js";

const runner = createTreeSitter();
after(() => runner.close());

test("set, brace and extglob delimiters keep their owning capture", () => {
  const expected = [
    ["operator", "!"],
    ["punctuation.bracket", "["],
    ["operator", "!"],
    ["string.special.path", "a"],
    ["operator", "-"],
    ["string.special.path", "z"],
    ["punctuation.bracket", "["],
    ["punctuation.delimiter", ":"],
    ["character.special", "word"],
    ["punctuation.delimiter", ":"],
    ["punctuation.bracket", "]"],
    ["punctuation.bracket", "]"],
    ["punctuation.delimiter", "/"],
    ["character.special", "**"],
    ["punctuation.delimiter", "/"],
    ["operator", "@"],
    ["punctuation.bracket", "("],
    ["character.special", "*"],
    ["operator", "|"],
    ["punctuation.bracket", "{"],
    ["number", "-"],
    ["number", "01"],
    ["operator", ".."],
    ["number", "03"],
    ["operator", ".."],
    ["number", "2"],
    ["punctuation.bracket", "}"],
    ["punctuation.bracket", "{"],
    ["string.special.path", "z"],
    ["operator", ".."],
    ["string.special.path", "a"],
    ["punctuation.bracket", "}"],
    ["punctuation.bracket", ")"],
    ["string.escape", "\\?"],
  ];
  const source = expected.map(([, text]) => text).join("");
  const root = createParser().parse(source).rootNode;
  const query = new Parser.Query(minimatch, minimatch.HIGHLIGHTS_QUERY);
  assert.equal(root.hasError, false);
  assert.deepEqual(
    query.captures(root).map(({ name, node }) => [name, node.text]),
    expected,
  );
});

test("picomatch distinguishes quoted, escaped and active stars and their enclosing delimiters", () => {
  const source = '!@("*"|\\*|*|{[,],x})';
  const root = createParser(picomatch).parse(source).rootNode;
  const query = new Parser.Query(picomatch, picomatch.HIGHLIGHTS_QUERY);
  assert.equal(root.hasError, false);
  assert.deepEqual(
    query
      .captures(root)
      .map(({ name, node }) => [name, node.startIndex, node.endIndex]),
    [
      ["operator", 0, 1],
      ["operator", 1, 2],
      ["punctuation.bracket", 2, 3],
      ["punctuation.delimiter", 3, 4],
      ["string.special.path", 4, 5],
      ["punctuation.delimiter", 5, 6],
      ["operator", 6, 7],
      ["string.escape", 7, 9],
      ["operator", 9, 10],
      ["character.special", 10, 11],
      ["operator", 11, 12],
      ["punctuation.bracket", 12, 13],
      ["punctuation.bracket", 13, 14],
      ["string.special.path", 14, 15],
      ["punctuation.bracket", 15, 16],
      ["punctuation.delimiter", 16, 17],
      ["string.special.path", 17, 18],
      ["punctuation.bracket", 18, 19],
      ["punctuation.bracket", 19, 20],
    ],
  );
});

for (const [name, language] of Object.entries({ posix_fnmatch, posix_glob })) {
  test(`${name} distinguishes escaped wildcards and the delimiters owned by each set element`, () => {
    const source = ":.=\\**?[?][!0-9][[:digit:][.].][=a=]]";
    const root = createParser(language).parse(source).rootNode;
    const query = new Parser.Query(language, language.HIGHLIGHTS_QUERY);
    assert.equal(root.hasError, false);
    assert.deepEqual(
      query
        .captures(root)
        .map(({ name, node }) => [name, node.startIndex, node.endIndex]),
      [
        ["string.special.path", 0, 3],
        ["string.escape", 3, 5],
        ["character.special", 5, 6],
        ["character.special", 6, 7],
        ["punctuation.bracket", 7, 8],
        ["string.special.path", 8, 9],
        ["punctuation.bracket", 9, 10],
        ["punctuation.bracket", 10, 11],
        ["operator", 11, 12],
        ["string.special.path", 12, 13],
        ["operator", 13, 14],
        ["string.special.path", 14, 15],
        ["punctuation.bracket", 15, 16],
        ["punctuation.bracket", 16, 17],
        ["punctuation.bracket", 17, 18],
        ["punctuation.delimiter", 18, 19],
        ["character.special", 19, 24],
        ["punctuation.delimiter", 24, 25],
        ["punctuation.bracket", 25, 26],
        ["punctuation.bracket", 26, 27],
        ["punctuation.delimiter", 27, 28],
        ["character.special", 28, 29],
        ["punctuation.delimiter", 29, 30],
        ["punctuation.bracket", 30, 31],
        ["punctuation.bracket", 31, 32],
        ["punctuation.delimiter", 32, 33],
        ["character.special", 33, 34],
        ["punctuation.delimiter", 34, 35],
        ["punctuation.bracket", 35, 36],
        ["punctuation.bracket", 36, 37],
      ],
    );
  });
}

test("POSIX glob separates slash captures from adjacent stars, escapes and unmatched brackets", () => {
  const source = "**/\\*/[a/b]\\/\\\\/";
  const root = createParser(posix_glob).parse(source).rootNode;
  const query = new Parser.Query(posix_glob, posix_glob.HIGHLIGHTS_QUERY);
  assert.equal(root.hasError, false);
  assert.deepEqual(
    query
      .captures(root)
      .map(({ name, node }) => [name, node.startIndex, node.endIndex]),
    [
      ["character.special", 0, 1],
      ["character.special", 1, 2],
      ["punctuation.delimiter", 2, 3],
      ["string.escape", 3, 5],
      ["punctuation.delimiter", 5, 6],
      ["string.special.path", 6, 8],
      ["punctuation.delimiter", 8, 9],
      ["string.special.path", 9, 12],
      ["punctuation.delimiter", 12, 13],
      ["string.escape", 13, 15],
      ["punctuation.delimiter", 15, 16],
    ],
  );
});

test("fnmatch highlights slashes as text and adjacent stars individually", () => {
  const source = "a/b**?[?][a/b][!0-9][a/*";
  const root = createParser(py_fnmatch).parse(source).rootNode;
  const query = new Parser.Query(py_fnmatch, py_fnmatch.HIGHLIGHTS_QUERY);
  assert.equal(root.hasError, false);
  assert.deepEqual(
    query
      .captures(root)
      .map(({ name, node }) => [name, node.startIndex, node.endIndex]),
    [
      ["string.special.path", 0, 3],
      ["character.special", 3, 4],
      ["character.special", 4, 5],
      ["character.special", 5, 6],
      ["punctuation.bracket", 6, 7],
      ["string.special.path", 7, 8],
      ["punctuation.bracket", 8, 9],
      ["punctuation.bracket", 9, 10],
      ["string.special.path", 10, 11],
      ["string.special.path", 11, 12],
      ["string.special.path", 12, 13],
      ["punctuation.bracket", 13, 14],
      ["punctuation.bracket", 14, 15],
      ["operator", 15, 16],
      ["string.special.path", 16, 17],
      ["operator", 17, 18],
      ["string.special.path", 18, 19],
      ["punctuation.bracket", 19, 20],
      ["string.special.path", 20, 23],
      ["character.special", 23, 24],
    ],
  );
});

test("Python glob distinguishes set delimiters, literal brackets and active wildcards", () => {
  const source = "?/[?]/[!0-9]/[]]/[a*";
  const root = createParser(py_glob).parse(source).rootNode;
  const query = new Parser.Query(py_glob, py_glob.HIGHLIGHTS_QUERY);
  assert.equal(root.hasError, false);
  assert.deepEqual(
    query
      .captures(root)
      .map(({ name, node }) => [name, node.startIndex, node.endIndex]),
    [
      ["character.special", 0, 1],
      ["punctuation.delimiter", 1, 2],
      ["punctuation.bracket", 2, 3],
      ["string.special.path", 3, 4],
      ["punctuation.bracket", 4, 5],
      ["punctuation.delimiter", 5, 6],
      ["punctuation.bracket", 6, 7],
      ["operator", 7, 8],
      ["string.special.path", 8, 9],
      ["operator", 9, 10],
      ["string.special.path", 10, 11],
      ["punctuation.bracket", 11, 12],
      ["punctuation.delimiter", 12, 13],
      ["punctuation.bracket", 13, 14],
      ["string.special.path", 14, 15],
      ["punctuation.bracket", 15, 16],
      ["punctuation.delimiter", 16, 17],
      ["string.special.path", 17, 19],
      ["character.special", 19, 20],
    ],
  );
});

test("Rust glob highlights a wildcard, a quoted question mark and a negated range", () => {
  const root = createParser(rs_glob).parse("crates/?/[?]/[!a-z]").rootNode;
  const query = new Parser.Query(rs_glob, rs_glob.HIGHLIGHTS_QUERY);
  assert.deepEqual(
    query
      .captures(root)
      .map(({ name, node }) => [name, node.text, node.startIndex]),
    [
      ["string.special.path", "crates", 0],
      ["punctuation.delimiter", "/", 6],
      ["character.special", "?", 7],
      ["punctuation.delimiter", "/", 8],
      ["punctuation.bracket", "[", 9],
      ["string.special.path", "?", 10],
      ["punctuation.bracket", "]", 11],
      ["punctuation.delimiter", "/", 12],
      ["punctuation.bracket", "[", 13],
      ["operator", "!", 14],
      ["string.special.path", "a", 15],
      ["operator", "-", 16],
      ["string.special.path", "z", 17],
      ["punctuation.bracket", "]", 18],
    ],
  );
});

test("PyPA highlights ranges and literal hyphens in a license path", () => {
  const root = createParser(pep639_glob).parse(
    "LICEN.CSE*/[a-z-]/[ab]",
  ).rootNode;
  const query = new Parser.Query(pep639_glob, pep639_glob.HIGHLIGHTS_QUERY);
  assert.deepEqual(
    query
      .captures(root)
      .map(({ name, node }) => [
        name,
        node.text,
        node.startIndex,
        node.endIndex,
      ]),
    [
      ["string.special.path", "LICEN.CSE", 0, 9],
      ["character.special", "*", 9, 10],
      ["punctuation.delimiter", "/", 10, 11],
      ["punctuation.bracket", "[", 11, 12],
      ["string.special.path", "a", 12, 13],
      ["operator", "-", 13, 14],
      ["string.special.path", "z", 14, 15],
      ["string.special.path", "-", 15, 16],
      ["punctuation.bracket", "]", 16, 17],
      ["punctuation.delimiter", "/", 17, 18],
      ["punctuation.bracket", "[", 18, 19],
      ["string.special.path", "a", 19, 20],
      ["string.special.path", "b", 20, 21],
      ["punctuation.bracket", "]", 21, 22],
    ],
  );
});

test("globset colors each POSIX class delimiter, escaped star and alternate at its source range", () => {
  const root = createParser(rs_globset).parse("[[:digit:]]/{\\*,[a]}").rootNode;
  const query = new Parser.Query(rs_globset, rs_globset.HIGHLIGHTS_QUERY);
  assert.deepEqual(
    query
      .captures(root)
      .map(({ name, node }) => [name, node.startIndex, node.endIndex]),
    [
      ["punctuation.bracket", 0, 1],
      ["punctuation.bracket", 1, 2],
      ["punctuation.delimiter", 2, 3],
      ["character.special", 3, 8],
      ["punctuation.delimiter", 8, 9],
      ["punctuation.bracket", 9, 10],
      ["punctuation.bracket", 10, 11],
      ["punctuation.delimiter", 11, 12],
      ["punctuation.bracket", 12, 13],
      ["string.escape", 13, 15],
      ["punctuation.delimiter", 15, 16],
      ["punctuation.bracket", 16, 17],
      ["string.special.path", 17, 18],
      ["punctuation.bracket", 18, 19],
      ["punctuation.bracket", 19, 20],
    ],
  );
});

for (const { language, source } of [
  { language: picomatch, source: 'src/"*' },
  { language: rs_glob, source: "[ab" },
  { language: rs_globset, source: "{a,b" },
  { language: rs_globset, source: "}[z-a]\\\\" },
  { language: pep639_glob, source: "[]" },
  { language: pep639_glob, source: "../" },
]) {
  test(`recovery in ${source} highlights only written leaves`, () => {
    const root = createParser(language).parse(source).rootNode;
    assert.equal(root.hasError, true);
    const query = new Parser.Query(language, language.HIGHLIGHTS_QUERY);
    for (const { node } of query.captures(root)) {
      assert.equal(node.childCount, 0);
      assert.ok(node.endIndex > node.startIndex);
      assert.equal(node.text, source.slice(node.startIndex, node.endIndex));
    }
  });
}

function byteCaptures(language, input) {
  const result = runner.run(
    [
      "query",
      "--grammar-path",
      language,
      "--captures",
      `${language}/queries/highlights.scm`,
    ],
    { input },
  );
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  return Array.from(
    result.stdout.matchAll(
      /capture: \d+ - ([\w.]+), start: \(0, (\d+)\), end: \(0, (\d+)\)/g,
    ),
    ([, name, start, end]) => ({
      name,
      start: Number(start),
      end: Number(end),
    }),
  );
}

for (const { language, input } of [
  {
    language: "minimatch",
    input: Buffer.concat([Buffer.of(0xff), Buffer.from("abc:1..q")]),
  },
  { language: "rs_globset", input: Buffer.from("},") },
]) {
  test(`${language} recovery outside a list, sequence or class allows only path text`, () => {
    for (const capture of byteCaptures(language, input)) {
      assert.equal(capture.name, "string.special.path");
    }
  });
}

test("minimatch recovery leaves an inserted list separator uncolored", () => {
  const input = Buffer.concat([
    Buffer.from("{a,{"),
    Buffer.of(0xff),
    Buffer.from(",[/]}}"),
  ]);
  for (const { start, end } of byteCaptures("minimatch", input))
    assert.ok(start < end);
});

for (const language of ["minimatch", "picomatch"]) {
  test(`${language} recovery leaves undecodable bytes before an unclosed extglob uncolored`, () => {
    for (const operator of ["*", "?"]) {
      const input = Buffer.concat([
        Buffer.from("a"),
        Buffer.of(0xff),
        Buffer.from(`${operator}(`),
      ]);
      for (const { start, end } of byteCaptures(language, input)) {
        assert.ok(start < end);
        assert.ok(end <= 1 || start >= 2);
      }
    }
  });
}

const captures = join(runner.directory, "captures.txt");
const config = JSON.parse(readFileSync(".tsqueryrc.json", "utf8"));
writeFileSync(
  captures,
  Object.keys(config.valid_captures.highlights).join("\n"),
);

for (const { name, scope } of configuration.grammars) {
  test(`raw UTF-8 recovery in ${name} leaves undecodable bytes uncolored`, () => {
    const input = Buffer.from([0x5b, 0x61, 0xff, 0x62, 0x5d, 0x2a]);
    for (const { start, end } of byteCaptures(name, input)) {
      assert.ok(start < end);
      assert.ok(end <= 2 || start >= 3);
    }
  });

  test(`the CLI highlighter accepts the configured ${name} capture names`, () => {
    const result = runner.run(
      [
        "highlight",
        "--scope",
        scope,
        "--captures-path",
        captures,
        "--check",
        "--quiet",
      ],
      { input: "dist/**/*.js" },
    );
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.doesNotMatch(result.stderr, /non-standard highlight capture/i);
  });
}
