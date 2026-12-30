import assert from "node:assert/strict";
import { test } from "node:test";
import * as languages from "@konomanoasa/tree-sitter-glob";
import minimatchTypes from "../minimatch/src/node-types.json" with {
  type: "json",
};
import { createParser } from "./support/parser.js";

function checkFieldLookups(node, fields) {
  for (const field of fields) {
    const index = node.children.findIndex(
      (_, child) => node.fieldNameForChild(child) === field,
    );
    assert.equal(
      node.childForFieldName(field)?.id,
      node.child(index)?.id,
      `${field} of ${node.type} ${node.text}`,
    );
  }
  for (const child of node.children) checkFieldLookups(child, fields);
}

const fieldSources = {
  filter_pattern: "!a?/[b-c]+",
  minimatch: "!!{[]-a],@(b)}/{a,{[]-b]@(c)}}[{d-e,[:alpha:]}]{1..3}",
  pep639_glob: "[a-b]",
  py_fnmatch: "[!]-a]",
  py_glob: "[!]-a]",
  rs_glob: "[!]-a]",
  rs_globset: "{[!]-a],[[:alpha:]]}",
};

for (const [name, language] of Object.entries(languages)) {
  test(`${name} field lookups return only direct children`, () => {
    const root = createParser(language).parse(fieldSources[name]).rootNode;
    assert.equal(root.hasError, false);
    const fields = new Set(
      language.nodeTypeInfo.flatMap((node) =>
        "fields" in node ? Object.keys(node.fields) : [],
      ),
    );
    checkFieldLookups(root, fields);
  });
}

function hasVisibleRecovery(node) {
  return (
    node.isError || node.isMissing || node.children.some(hasVisibleRecovery)
  );
}

const { filter_pattern, pep639_glob } = languages;
for (const [name, language] of Object.entries({
  filter_pattern,
  pep639_glob,
})) {
  test(`${name} exposes the recovery of a set without members`, () => {
    const root = createParser(language).parse("[]").rootNode;
    assert.equal(root.hasError, true);
    assert.ok(hasVisibleRecovery(root));
  });
}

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
