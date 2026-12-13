import assert from "node:assert/strict";
import { test } from "node:test";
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
  tsc_glob,
} from "@konomanoasa/tree-sitter-glob";
import Parser from "tree-sitter";

for (const { name, language, source, capture, expected } of [
  {
    name: "minimatch",
    language: minimatch,
    source: "dist/**/*.js",
    capture: "character.special",
    expected: [
      ["globstar", "**"],
      ["wildcard", "*"],
    ],
  },
  {
    name: "pep639_glob",
    language: pep639_glob,
    source: "LICENSE*",
    capture: "character.special",
    expected: [["wildcard", "*"]],
  },
  {
    name: "picomatch",
    language: picomatch,
    source: "!(tmp)/**",
    capture: "operator",
    expected: [["extglob_open", "!("]],
  },
  {
    name: "posix_fnmatch",
    language: posix_fnmatch,
    source: "[[:digit:][.ch.]]",
    capture: "character.special",
    expected: [
      ["class_name", "digit"],
      ["collating_element", "ch"],
    ],
  },
  {
    name: "posix_glob",
    language: posix_glob,
    source: "src/[[:digit:]]",
    capture: "character.special",
    expected: [["class_name", "digit"]],
  },
  {
    name: "py_fnmatch",
    language: py_fnmatch,
    source: "src/[/]",
    capture: "string.special.path",
    expected: [
      ["literal", "src/"],
      ["set_character", "/"],
    ],
  },
  {
    name: "py_glob",
    language: py_glob,
    source: "../**/[!0-9].py",
    capture: "operator",
    expected: [
      ["set_negation", "!"],
      ["range_operator", "-"],
    ],
  },
  {
    name: "rs_glob",
    language: rs_glob,
    source: "crates/[?]",
    capture: "string.special.path",
    expected: [
      ["literal", "crates"],
      ["set_character", "?"],
    ],
  },
  {
    name: "rs_globset",
    language: rs_globset,
    source: "*.{rs,toml}",
    capture: "punctuation.delimiter",
    expected: [["brace_separator", ","]],
  },
  {
    name: "tsc_glob",
    language: tsc_glob,
    source: "[id]?.ts",
    capture: "string.special.path",
    expected: [
      ["literal", "[id]"],
      ["literal", ".ts"],
    ],
  },
]) {
  test(`Node.js exports the ${name} grammar, node metadata and highlights`, () => {
    const parser = new Parser();
    parser.setLanguage(language);
    assert.equal(parser.getLanguage(), language);
    const root = parser.parse(source).rootNode;
    assert.equal(root.type, "pattern");
    assert.equal(root.hasError, false);
    assert.equal(root.text, source);
    for (const [type] of expected) {
      assert.ok(
        language.nodeTypeInfo.some((node) => node.named && node.type === type),
      );
    }
    const query = new Parser.Query(language, language.HIGHLIGHTS_QUERY);
    assert.deepEqual(
      query
        .captures(root)
        .filter(({ name }) => name === capture)
        .map(({ node }) => [node.type, node.text]),
      expected,
    );
  });
}
