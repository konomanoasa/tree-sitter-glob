import assert from "node:assert/strict";
import { test } from "node:test";
import {
  filter_pattern,
  minimatch,
  pep639_glob,
  py_fnmatch,
  py_glob,
  rs_glob,
  rs_globset,
} from "@konomanoasa/tree-sitter-glob";
import Parser from "tree-sitter";

const cases = [
  { name: "filter_pattern", language: filter_pattern },
  { name: "minimatch", language: minimatch },
  { name: "pep639_glob", language: pep639_glob },
  { name: "py_fnmatch", language: py_fnmatch },
  { name: "py_glob", language: py_glob },
  { name: "rs_glob", language: rs_glob },
  { name: "rs_globset", language: rs_globset },
];

for (const { name, language } of cases) {
  test(`Node.js parses empty input and runs the bundled highlights query for ${name}`, () => {
    const parser = new Parser();
    parser.setLanguage(language);
    assert.equal(parser.getLanguage(), language);
    const root = parser.parse("").rootNode;
    assert.ok(root);
    assert.ok(language.nodeTypeInfo.length > 0);
    const query = new Parser.Query(language, language.HIGHLIGHTS_QUERY);
    query.captures(root);
  });
}
