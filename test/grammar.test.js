import assert from "node:assert/strict";
import { test } from "node:test";
import * as languages from "@konomanoasa/tree-sitter-glob";
import { leafText } from "./support/cst.js";
import { createParser } from "./support/parser.js";

const { minimatch, py_fnmatch, py_glob } = languages;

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

for (const [name, language] of Object.entries(languages)) {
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
