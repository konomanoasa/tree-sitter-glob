import assert from "node:assert/strict";
import { test } from "node:test";
import * as languages from "@konomanoasa/tree-sitter-glob";
import minimatchTypes from "../minimatch/src/node-types.json" with {
  type: "json",
};
import { configuration } from "../scripts/tree-sitter.js";
import { createParser, parseUtf8, range } from "./support/parser.js";

const {
  filter_pattern,
  minimatch,
  pep639_glob,
  py_fnmatch,
  py_glob,
  rs_glob,
  rs_globset,
} = languages;

for (const { name, language, source, row, lineStart, entries } of [
  {
    name: "workflow path filters",
    language: filter_pattern,
    source: "on:\n  push:\n    paths: ['**/*.yaml', '!draft/**']",
    row: 2,
    lineStart: 12,
    entries: [
      { start: 25, pattern: "**/*.yaml" },
      { start: 38, pattern: "!draft/**" },
    ],
  },
  {
    name: "package.json files",
    language: minimatch,
    source: '{"files":["dist/**/*.js","src/*.ts"]}',
    row: 0,
    lineStart: 0,
    entries: [
      { start: 11, pattern: "dist/**/*.js" },
      { start: 26, pattern: "src/*.ts" },
    ],
  },
  {
    name: "PyPA license files",
    language: pep639_glob,
    source: `[project]\nlicense-files = ["LICENSE", 'licenses/[a-z-]*']`,
    row: 1,
    lineStart: 10,
    entries: [
      { start: 28, pattern: "LICENSE" },
      { start: 39, pattern: "licenses/[a-z-]*" },
    ],
  },
  {
    name: "Python fnmatch patterns",
    language: py_fnmatch,
    source: '[\n"**/*.py","[a/b]","[?","x]"]',
    row: 1,
    lineStart: 2,
    entries: [
      { start: 3, pattern: "**/*.py" },
      { start: 13, pattern: "[a/b]" },
      { start: 21, pattern: "[?" },
      { start: 26, pattern: "x]" },
    ],
  },
  {
    name: "Python glob pathnames",
    language: py_glob,
    source: '[\n"../src/**/*.py","[a","x]"]',
    row: 1,
    lineStart: 2,
    entries: [
      { start: 3, pattern: "../src/**/*.py" },
      { start: 20, pattern: "[a" },
      { start: 25, pattern: "x]" },
    ],
  },
  {
    name: "Cargo workspace members",
    language: rs_glob,
    source: `[workspace]\nmembers = ["crates/*", 'tools/[ab]']`,
    row: 1,
    lineStart: 12,
    entries: [
      { start: 24, pattern: "crates/*" },
      { start: 36, pattern: "tools/[ab]" },
    ],
  },
  {
    name: "globset inputs",
    language: rs_globset,
    source: '["*.{rs,toml}","{src/**,tests}"]',
    row: 0,
    lineStart: 0,
    entries: [
      { start: 2, pattern: "*.{rs,toml}" },
      { start: 16, pattern: "{src/**,tests}" },
    ],
  },
]) {
  test(`each injected pattern in ${name} keeps its structure and host positions`, () => {
    const parser = createParser(language);
    for (const { start, pattern } of entries) {
      const end = start + pattern.length;
      assert.equal(source.slice(start, end), pattern);
      const root = parser.parse(source, null, {
        includedRanges: [range(start, end, row, lineStart)],
      }).rootNode;
      const standalone = parser.parse(pattern).rootNode;
      assert.equal(root.hasError, false);
      assert.equal(root.toString(), standalone.toString());
      function compare(actual, expected) {
        assert.equal(actual.startIndex, start + expected.startIndex);
        assert.equal(actual.endIndex, start + expected.endIndex);
        assert.deepEqual(actual.startPosition, {
          row,
          column: start - lineStart + expected.startIndex,
        });
        assert.deepEqual(actual.endPosition, {
          row,
          column: start - lineStart + expected.endIndex,
        });
        assert.equal(actual.text, expected.text);
        for (const [index, child] of expected.children.entries())
          compare(actual.child(index), child);
      }
      compare(root, standalone);
    }
  });
}

test("fresh parses of empty entries keep their distinct host positions", () => {
  for (const { language, source, positions, hasError = false } of [
    { language: minimatch, source: '{"files":["",""]}', positions: [11, 14] },
    {
      language: pep639_glob,
      source: `license-files = ["", '']`,
      positions: [18, 22],
      hasError: true,
    },
    { language: py_fnmatch, source: '["",""]', positions: [2, 5] },
    { language: py_glob, source: '["",""]', positions: [2, 5] },
    { language: rs_glob, source: `members = ["", '']`, positions: [12, 16] },
    { language: rs_globset, source: '["",""]', positions: [2, 5] },
  ]) {
    const parser = createParser(language);
    for (const position of positions) {
      const root = parser.parse(source, null, {
        includedRanges: [range(position, position)],
      }).rootNode;
      assert.equal(root.hasError, hasError);
      if (!hasError) assert.equal(root.toString(), "(pattern)");
      assert.deepEqual([root.startIndex, root.endIndex], [position, position]);
    }
  }
});

for (const { language, decoded, source, offsets, type, span, spelling } of [
  {
    language: pep639_glob,
    decoded: "LICEN?CSE*",
    source: String.raw`license-files = ["LICEN\u003FCSE*"]`,
    offsets: [18, 19, 20, 21, 22, 23, 29, 30, 31, 32, 33],
    type: "single_character",
    span: [5, 6],
    spelling: String.raw`\u003F`,
  },
  {
    language: minimatch,
    decoded: "tests/*.js",
    source: String.raw`{"files":["tests/\u002a.js"]}`,
    offsets: [11, 12, 13, 14, 15, 16, 17, 23, 24, 25, 26],
    type: "wildcard",
    span: [6, 7],
    spelling: String.raw`\u002a`,
  },
]) {
  test(`the decoded ${type} maps back to its host escape ${spelling}`, () => {
    assert.equal(offsets[decoded.length], source.lastIndexOf('"'));
    const root = createParser(language).parse(decoded).rootNode;
    const [node] = root.descendantsOfType(type);
    assert.deepEqual([node.startIndex, node.endIndex], span);
    assert.equal(
      source.slice(offsets[node.startIndex], offsets[node.endIndex]),
      spelling,
    );
  });
}

test("a BOM inside an injected package.json files entry belongs to its literal", () => {
  const source = '{"files":["\uFEFFsrc"]}';
  const root = createParser(minimatch).parse(source, null, {
    includedRanges: [range(11, 15)],
  }).rootNode;
  assert.equal(root.toString(), "(pattern (component (literal)))");
  const [literal] = root.descendantsOfType("literal");
  assert.deepEqual(
    [literal.text, literal.startIndex, literal.endIndex],
    ["\uFEFFsrc", 11, 15],
  );
});

for (const { source, type, expected } of [
  {
    source: "{1..9..2}",
    type: "brace_sequence",
    expected: [
      "opening",
      "start",
      "operator",
      "end",
      undefined,
      "step",
      "closing",
    ],
  },
  {
    source: "[{a,{b}}]",
    type: "literal_braces",
    expected: [undefined, undefined, undefined],
  },
]) {
  test(`minimatch ${type} in ${source} assigns fields in source order`, () => {
    const root = createParser().parse(source).rootNode;
    assert.equal(root.hasError, false);
    const [node] = root.descendantsOfType(type);
    assert.ok(node);
    assert.deepEqual(
      node.children.map((_, index) => node.fieldNameForChild(index)),
      expected,
    );
  });
}

function leafText(node) {
  if (!node.childCount) return [node.text];
  return node.children.flatMap(leafText);
}

for (const [name, language] of Object.entries(languages)) {
  test(`${name} rejects isolated UTF-16 surrogates in pattern text`, () => {
    const parser = createParser(language);
    for (const value of ["\ud800", "\udfff"]) {
      for (const source of [`a${value}b`, `[${value}]`, `\\${value}`]) {
        assert.equal(
          parser.parse(source).rootNode.hasError,
          true,
          JSON.stringify(source),
        );
      }
    }
  });

  test(`${name} keeps split UTF-16 pairs in a single leaf`, () => {
    const parser = createParser(language);
    const cases = [
      { source: "*a𐐁b", leaves: ["*", "a𐐁b"] },
      name === "filter_pattern"
        ? { source: "ab𐐁+", leaves: ["ab", "𐐁", "+"] }
        : { source: "[𐐀-𐐁]", leaves: ["[", "𐐀", "-", "𐐁", "]"] },
    ];
    if (name === "minimatch" || name === "rs_globset") {
      cases.push({ source: "\\𐐁", leaves: ["\\𐐁"] });
    }
    for (const { source, leaves } of cases) {
      for (let bufferSize = 2; bufferSize <= source.length + 1; bufferSize++) {
        const root = parser.parse(source, null, { bufferSize }).rootNode;
        assert.equal(root.hasError, false, source);
        assert.deepEqual(leafText(root), leaves, source);
      }
    }
  });

  test(`${name} separates set members from the preceding literal`, () => {
    const root = createParser(language).parse("abc[xyz]*").rootNode;
    assert.equal(root.hasError, false);
    assert.deepEqual(leafText(root), ["abc", "[", "x", "y", "z", "]", "*"]);
  });
}

for (const [name, language] of Object.entries({
  minimatch,
  py_fnmatch,
  py_glob,
})) {
  test(`${name} keeps an unmatched bracket inside a contiguous literal`, () => {
    const root = createParser(language).parse("abc[foo*").rootNode;
    assert.equal(root.hasError, false);
    assert.deepEqual(leafText(root), ["abc[foo", "*"]);
  });
}

test("minimatch separates an extglob operator from the opening parenthesis", () => {
  const root = createParser().parse("abc+def@(a|b)").rootNode;
  assert.equal(root.hasError, false);
  assert.deepEqual(leafText(root), ["abc+def", "@", "(", "a", "|", "b", ")"]);
});

test("minimatch metadata requires children of components, alternatives and sets", () => {
  const nonempty = minimatchTypes
    .filter(({ children }) => children?.required)
    .map(({ type }) => type);
  for (const type of [
    "component",
    "brace_alternative",
    "extglob_alternative",
    "bracket_expression",
  ])
    assert.ok(nonempty.includes(type), type);
});

for (const [name, language] of Object.entries(languages)) {
  test(`${name} metadata contains no syntax_issue nodes or issue fields`, () => {
    for (const node of language.nodeTypeInfo) {
      assert.notEqual(node.type, "syntax_issue");
      assert.ok(!("fields" in node && "issue" in node.fields));
    }
  });
}

for (const grammar of configuration.grammars) {
  const { name } = grammar;
  test(
    "undecodable UTF-8 produces the same standard recovery on fresh parses of " +
      name,
    () => {
      const input = Buffer.concat([
        Buffer.from("\uFEFF左["),
        Buffer.from([0xff, 0xfe]),
        Buffer.from("]/*"),
      ]);
      assert.deepEqual(
        parseUtf8(grammar, input, true),
        parseUtf8(grammar, input, true),
      );
    },
  );

  test(`NUL, encoded U+FFFD and an interior BOM in ${name}`, () => {
    if (name === "pep639_glob") {
      for (const scalar of ["\0", "\uFFFD", "\uFEFF"])
        parseUtf8(grammar, Buffer.from(`a${scalar}b`), true);
    } else {
      const rows = parseUtf8(
        grammar,
        Buffer.from("\uFEFFsrc\0\uFFFD\uFEFF*"),
        false,
      );
      assert.deepEqual(
        rows.map((line) => line.trim().split(/ +/).slice(0, 4)),
        [
          ["0:3", "-", "0:14", "pattern"],
          ...(name === "py_fnmatch" ? [] : [["0:3", "-", "0:14", "component"]]),
          ["0:3", "-", "0:13", "literal"],
          ["0:13", "-", "0:14", "wildcard"],
        ],
      );
    }
  });
}

test("malformed bytes in a minimatch comment and brace arm require recovery", () => {
  const grammar = configuration.grammars.find(
    ({ name }) => name === "minimatch",
  );
  for (const [before, after] of [
    ["#a", "b"],
    ["{a,b", "}"],
  ]) {
    parseUtf8(
      grammar,
      Buffer.concat([
        Buffer.from(before),
        Buffer.from([0xff]),
        Buffer.from(after),
      ]),
      true,
    );
  }
});
