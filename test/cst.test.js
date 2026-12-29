import assert from "node:assert/strict";
import { test } from "node:test";
import * as languages from "@konomanoasa/tree-sitter-glob";
import minimatchTypes from "../minimatch/src/node-types.json" with {
  type: "json",
};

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
