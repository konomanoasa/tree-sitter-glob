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
} from "@konomanoasa/tree-sitter-glob";
import Parser from "tree-sitter";
import { configuration } from "../scripts/tree-sitter.js";
import { createParser, parseUtf8, range } from "./support/parser.js";

function replace(tree, startIndex, deleteCount, insert) {
  tree.edit({
    startIndex,
    oldEndIndex: startIndex + deleteCount,
    newEndIndex: startIndex + insert.length,
    startPosition: { row: 0, column: startIndex },
    oldEndPosition: { row: 0, column: startIndex + deleteCount },
    newEndPosition: { row: 0, column: startIndex + insert.length },
  });
}

function compare(actual, expected) {
  assert.equal(actual.type, expected.type);
  assert.equal(actual.startIndex, expected.startIndex);
  assert.equal(actual.endIndex, expected.endIndex);
  assert.deepEqual(actual.startPosition, expected.startPosition);
  assert.deepEqual(actual.endPosition, expected.endPosition);
  assert.equal(actual.childCount, expected.childCount);
  for (const [index, child] of expected.children.entries()) {
    assert.equal(
      actual.fieldNameForChild(index),
      expected.fieldNameForChild(index),
    );
    compare(actual.child(index), child);
  }
}

test("removing and restoring a negative endpoint sign preserves the digits", () => {
  const parser = createParser();
  let tree = parser.parse("{-12..34}");
  for (const sign of ["", "-"]) {
    replace(tree, 1, 1 - sign.length, sign);
    const source = `{${sign}12..34}`;
    tree = parser.parse(source, tree);
    compare(tree.rootNode, parser.parse(source).rootNode);
    assert.deepEqual(
      tree.rootNode.descendantsOfType("digits").map((n) => n.text),
      ["12", "34"],
    );
  }
});

test("edits reclassify an extglob, a brace list and its protected opener", () => {
  const parser = createParser();
  let source = "?(a*";
  let tree = parser.parse(source);
  for (const { startIndex, deleteCount, insert, groups, lists } of [
    { startIndex: 4, deleteCount: 0, insert: ")", groups: 1, lists: 0 },
    { startIndex: 2, deleteCount: 1, insert: "{x,y}", groups: 1, lists: 1 },
    { startIndex: 2, deleteCount: 0, insert: "$", groups: 1, lists: 0 },
    { startIndex: 2, deleteCount: 1, insert: "", groups: 1, lists: 1 },
    { startIndex: 8, deleteCount: 1, insert: "", groups: 0, lists: 1 },
    { startIndex: 8, deleteCount: 0, insert: ")", groups: 1, lists: 1 },
  ]) {
    replace(tree, startIndex, deleteCount, insert);
    source =
      source.slice(0, startIndex) +
      insert +
      source.slice(startIndex + deleteCount);
    tree = parser.parse(source, tree);
    const root = tree.rootNode;
    compare(root, parser.parse(source).rootNode);
    assert.equal(root.hasError, false, source);
    assert.equal(root.descendantsOfType("extglob").length, groups, source);
    assert.equal(root.descendantsOfType("brace_list").length, lists, source);
  }
});

test("editing a dollar or its closing brace changes only the enclosed brace expansions", () => {
  const parser = createParser();
  const nested = "{a,{b,c}}";
  const tail = "{d,e}";
  let source = nested + tail;
  let tree = parser.parse(source);
  for (const { startIndex, deleteCount, insert, lists } of [
    { startIndex: 0, deleteCount: 0, insert: "$", lists: [tail] },
    { startIndex: 9, deleteCount: 1, insert: "", lists: [] },
    { startIndex: 9, deleteCount: 0, insert: "}", lists: [tail] },
    {
      startIndex: 0,
      deleteCount: 0,
      insert: "\\",
      lists: [nested, "{b,c}", tail],
    },
    { startIndex: 0, deleteCount: 1, insert: "", lists: [tail] },
    {
      startIndex: 0,
      deleteCount: 1,
      insert: "",
      lists: [nested, "{b,c}", tail],
    },
  ]) {
    replace(tree, startIndex, deleteCount, insert);
    source =
      source.slice(0, startIndex) +
      insert +
      source.slice(startIndex + deleteCount);
    tree = parser.parse(source, tree);
    const root = tree.rootNode;
    assert.equal(root.hasError, false, source);
    compare(root, parser.parse(source).rootNode);
    assert.deepEqual(
      root.descendantsOfType("brace_list").map((node) => node.text),
      lists,
      source,
    );
  }
});

test("a suppressed brace exposes its slash to both set and extglob lookahead", () => {
  const parser = createParser();
  const source = "@({[x{p/q,r}]})";
  let tree = parser.parse(source);
  for (const { deleteCount, insert, count } of [
    { deleteCount: 0, insert: "$", count: 0 },
    { deleteCount: 1, insert: "", count: 1 },
  ]) {
    const edited = source.slice(0, 2) + insert + source.slice(2);
    replace(tree, 2, deleteCount, insert);
    tree = parser.parse(edited, tree);
    const root = tree.rootNode;
    assert.equal(root.hasError, false, edited);
    compare(root, parser.parse(edited).rootNode);
    for (const type of ["extglob", "bracket_expression", "brace_list"])
      assert.equal(root.descendantsOfType(type).length, count, type);
    assert.equal(
      root.descendantsOfType("path_separator")[0].parent?.type,
      count ? "brace_alternative" : "pattern",
    );
  }
});

test("an edit before an injected body moves all its source positions", () => {
  const parser = createParser();
  const source = '{"files":["a/**/b"]}';
  const start = 11;
  const end = 17;
  const tree = parser.parse(source, null, {
    includedRanges: [range(start, end)],
  });
  replace(tree, 0, 0, "  ");
  const options = { includedRanges: [range(start + 2, end + 2)] };
  const edited = `  ${source}`;
  const actual = parser.parse(edited, tree, options).rootNode;
  compare(actual, parser.parse(edited, null, options).rootNode);
  assert.equal(actual.text, "a/**/b");
  assert.equal(actual.descendantsOfType("globstar")[0].startIndex, 15);
});

test("removing a brace close after an unrelated edit restores a set range", () => {
  const parser = createParser();
  let tree = parser.parse("[a-{,}]x");
  replace(tree, 7, 1, "");
  tree = parser.parse("[a-{,}]", tree);
  assert.equal(tree.rootNode.descendantsOfType("brace_list").length, 1);
  replace(tree, 5, 1, "");
  const root = parser.parse("[a-{,]", tree).rootNode;
  compare(root, parser.parse("[a-{,]").rootNode);
  assert.equal(root.hasError, false);
  assert.equal(root.descendantsOfType("character_range")[0].text, "a-{");
});

for (const { name, language, restoredStars } of [
  { name: "picomatch", language: picomatch, restoredStars: ["globstar"] },
  {
    name: "POSIX glob",
    language: posix_glob,
    restoredStars: ["wildcard", "wildcard"],
  },
  {
    name: "Python fnmatch",
    language: py_fnmatch,
    restoredStars: ["wildcard", "wildcard"],
  },
  { name: "Python glob", language: py_glob, restoredStars: ["globstar"] },
]) {
  test(`both ${name} stars have the expected classification after suffix edits`, () => {
    const parser = createParser(language);
    let tree = parser.parse("a/**/b");
    for (const { source, deleteCount, insert, stars } of [
      {
        source: "a/**x/b",
        deleteCount: 0,
        insert: "x",
        stars: ["wildcard", "wildcard"],
      },
      { source: "a/**/b", deleteCount: 1, insert: "", stars: restoredStars },
    ]) {
      replace(tree, 4, deleteCount, insert);
      tree = parser.parse(source, tree);
      assert.equal(tree.rootNode.hasError, false, source);
      compare(tree.rootNode, parser.parse(source).rootNode);
      assert.deepEqual(
        tree.rootNode
          .descendantsOfType(["wildcard", "globstar"])
          .map((node) => node.type),
        stars,
      );
    }
  });
}

for (const { name, language, slashInSet } of [
  { name: "POSIX fnmatch", language: posix_fnmatch, slashInSet: true },
  { name: "POSIX glob", language: posix_glob, slashInSet: false },
  { name: "Python fnmatch", language: py_fnmatch, slashInSet: true },
  { name: "Python glob", language: py_glob, slashInSet: false },
]) {
  test(`the ${name} question mark keeps the expected capture after each set edit`, () => {
    const parser = createParser(language);
    const query = new Parser.Query(language, language.HIGHLIGHTS_QUERY);
    let tree = parser.parse("é/[?]");
    for (const { source, startIndex, deleteCount, insert, member } of [
      {
        source: "é/[?",
        startIndex: 4,
        deleteCount: 1,
        insert: "",
        member: false,
      },
      {
        source: "é/[?]",
        startIndex: 4,
        deleteCount: 0,
        insert: "]",
        member: true,
      },
      {
        source: "é/[?/]",
        startIndex: 4,
        deleteCount: 0,
        insert: "/",
        member: slashInSet,
      },
      {
        source: "é/[?]",
        startIndex: 4,
        deleteCount: 1,
        insert: "",
        member: true,
      },
      {
        source: "é/[界?]",
        startIndex: 3,
        deleteCount: 0,
        insert: "界",
        member: true,
      },
    ]) {
      replace(tree, startIndex, deleteCount, insert);
      tree = parser.parse(source, tree);
      const root = tree.rootNode;
      assert.equal(root.hasError, false, source);
      compare(root, parser.parse(source).rootNode);
      assert.deepEqual(
        query
          .captures(root)
          .filter(({ node }) => node.text === "?")
          .map(({ name, node }) => [node.type, name]),
        member
          ? [["set_character", "string.special.path"]]
          : [["single_character", "character.special"]],
        source,
      );
    }
  });
}

for (const { name, language, suffix } of [
  { name: "POSIX fnmatch", language: posix_fnmatch, suffix: "" },
  { name: "POSIX glob", language: posix_glob, suffix: "/[k]" },
]) {
  test(`a ${name} star changes between a wildcard, a set member and an escape`, () => {
    const parser = createParser(language);
    let tree = parser.parse("[a*");
    for (const { source, startIndex, deleteCount, insert, type } of [
      {
        source: "[a*]",
        startIndex: 3,
        deleteCount: 0,
        insert: "]",
        type: "set_character",
      },
      {
        source: "[a*",
        startIndex: 3,
        deleteCount: 1,
        insert: "",
        type: "wildcard",
      },
      {
        source: "[a\\*",
        startIndex: 2,
        deleteCount: 0,
        insert: "\\",
        type: "escape",
      },
      {
        source: "[a*",
        startIndex: 2,
        deleteCount: 1,
        insert: "",
        type: "wildcard",
      },
    ]) {
      replace(tree, startIndex, deleteCount, insert);
      tree = parser.parse(source, tree);
      assert.equal(tree.rootNode.hasError, false);
      compare(tree.rootNode, parser.parse(source).rootNode);
      assert.equal(tree.rootNode.descendantForIndex(2).type, type);
    }
  });

  test(`${name} reclassifies a hyphen when the equivalence element changes length`, () => {
    const parser = createParser(language);
    const query = new Parser.Query(language, language.HIGHLIGHTS_QUERY);
    let tree = parser.parse(`[[=-a=]]${suffix}`);
    for (const { pattern, deleteCount, insert, type, capture } of [
      {
        pattern: "[[=-=]]",
        deleteCount: 1,
        insert: "",
        type: "range_operator",
        capture: "operator",
      },
      {
        pattern: "[[=-a=]]",
        deleteCount: 0,
        insert: "a",
        type: "collating_element",
        capture: "character.special",
      },
    ]) {
      const source = pattern + suffix;
      replace(tree, 4, deleteCount, insert);
      tree = parser.parse(source, tree);
      const root = tree.rootNode;
      assert.equal(root.hasError, false, source);
      compare(root, parser.parse(source).rootNode);
      assert.deepEqual(
        query
          .captures(root)
          .filter(({ node }) => node.startIndex === 3)
          .map(({ name, node }) => [node.type, name]),
        [[type, capture]],
        source,
      );
    }
  });

  for (const { pattern, marker, type } of [
    { pattern: "[[:digit:]]", marker: 8, type: "character_class" },
    { pattern: "[[.ch.]]", marker: 5, type: "collating_symbol" },
    { pattern: "[[=a=]]", marker: 4, type: "equivalence_class" },
  ]) {
    test(`${name} reclassifies and restores the delimiters of ${type}`, () => {
      const parser = createParser(language);
      const source = pattern + suffix;
      let tree = parser.parse(source);
      for (const index of [marker, marker + 1, marker + 2]) {
        const edited = source.slice(0, index) + source.slice(index + 1);
        replace(tree, index, 1, "");
        tree = parser.parse(edited, tree);
        assert.equal(tree.rootNode.hasError, false, edited);
        compare(tree.rootNode, parser.parse(edited).rootNode);
        assert.equal(tree.rootNode.descendantsOfType(type).length, 0);
        if (suffix)
          assert.equal(
            tree.rootNode.descendantsOfType("bracket_expression").at(-1)?.text,
            "[k]",
          );
        replace(tree, index, 0, pattern[index]);
        tree = parser.parse(source, tree);
        assert.equal(tree.rootNode.hasError, false);
        compare(tree.rootNode, parser.parse(source).rootNode);
        assert.equal(tree.rootNode.descendantsOfType(type).length, 1);
      }
    });
  }
}

for (const { pattern, index } of [
  { pattern: "[ab]", index: 2 },
  { pattern: "[a-b]", index: 3 },
  { pattern: "[[:digit:]]", index: 5 },
  { pattern: "[[.ch.]]", index: 4 },
  { pattern: "[[=a=]]", index: 4 },
]) {
  test(`a slash splits the POSIX glob set ${pattern} until removed`, () => {
    const parser = createParser(posix_glob);
    let tree = parser.parse(pattern);
    const split = `${pattern.slice(0, index)}/${pattern.slice(index)}`;
    for (const { source, deleteCount, insert, sets, components } of [
      { source: split, deleteCount: 0, insert: "/", sets: 0, components: 2 },
      { source: pattern, deleteCount: 1, insert: "", sets: 1, components: 1 },
    ]) {
      replace(tree, index, deleteCount, insert);
      tree = parser.parse(source, tree);
      const root = tree.rootNode;
      assert.equal(root.hasError, false, source);
      compare(root, parser.parse(source).rootNode);
      assert.equal(root.descendantsOfType("bracket_expression").length, sets);
      assert.equal(root.descendantsOfType("component").length, components);
    }
  });
}

test("POSIX glob bounds failed searches at slashes after edits at both ends", () => {
  const parser = createParser(posix_glob);
  const count = 128;
  const prefix = "[[.x][a]/[[.ch.]]/".repeat(count);
  const open = prefix + "[".repeat(count);
  let tree = parser.parse(open);
  for (const { source, startIndex, deleteCount, insert, sets } of [
    {
      source: `${open}]`,
      startIndex: open.length,
      deleteCount: 0,
      insert: "]",
      sets: 3 * count + 1,
    },
    {
      source: `?${open}]`,
      startIndex: 0,
      deleteCount: 0,
      insert: "?",
      sets: 3 * count + 1,
    },
    {
      source: `?${open}`,
      startIndex: open.length + 1,
      deleteCount: 1,
      insert: "",
      sets: 3 * count,
    },
  ]) {
    replace(tree, startIndex, deleteCount, insert);
    tree = parser.parse(source, tree);
    const root = tree.rootNode;
    assert.equal(root.hasError, false);
    assert.equal(root.descendantsOfType("bracket_expression").length, sets);
    compare(root, parser.parse(source).rootNode);
  }
});

test("POSIX fnmatch revisits failed openers when the ends of a long pattern change", () => {
  const parser = createParser(posix_fnmatch);
  const count = 128;
  const prefix = "dir/*?[a/b]".repeat(count);
  const open = prefix + "[[.x][a]".repeat(count);
  const closed = `${open}.]]`;
  let tree = parser.parse(open);
  for (const { source, startIndex, deleteCount, insert, sets } of [
    {
      source: closed,
      startIndex: open.length,
      deleteCount: 0,
      insert: ".]]",
      sets: count + 1,
    },
    {
      source: `?${closed}`,
      startIndex: 0,
      deleteCount: 0,
      insert: "?",
      sets: count + 1,
    },
    {
      source: `?${open}`,
      startIndex: open.length + 1,
      deleteCount: 3,
      insert: "",
      sets: 3 * count,
    },
  ]) {
    replace(tree, startIndex, deleteCount, insert);
    tree = parser.parse(source, tree);
    assert.equal(tree.rootNode.hasError, false);
    assert.equal(
      tree.rootNode.descendantsOfType("bracket_expression").length,
      sets,
    );
    compare(tree.rootNode, parser.parse(source).rootNode);
  }
});

test("a final bracket closes the first unmatched opener in a long Python fnmatch pattern", () => {
  const parser = createParser(py_fnmatch);
  const count = 512;
  const prefix = "dir/*?[a/b]".repeat(count);
  const open = prefix + "[?".repeat(count);
  let tree = parser.parse(open);
  for (const { source, deleteCount, insert, sets } of [
    { source: `${open}]`, deleteCount: 0, insert: "]", sets: count + 1 },
    { source: open, deleteCount: 1, insert: "", sets: count },
  ]) {
    replace(tree, open.length, deleteCount, insert);
    tree = parser.parse(source, tree);
    assert.equal(tree.rootNode.hasError, false);
    const brackets = tree.rootNode.descendantsOfType("bracket_expression");
    assert.equal(brackets.length, sets);
    if (insert) assert.equal(brackets.at(-1)?.startIndex, prefix.length);
    compare(tree.rootNode, parser.parse(source).rootNode);
  }
});

test("the picomatch closing parenthesis controls the opener and captures across a nested list", () => {
  const parser = createParser(picomatch);
  const query = new Parser.Query(picomatch, picomatch.HIGHLIGHTS_QUERY);
  function captures(root) {
    return query
      .captures(root)
      .map(({ name, node }) => [name, node.startIndex, node.endIndex]);
  }
  let tree = parser.parse("@({a,b}|*)");
  for (const { source, deleteCount, insert, groups } of [
    { source: "@({a,b}|*", deleteCount: 1, insert: "", groups: 0 },
    { source: "@({a,b}|*)", deleteCount: 0, insert: ")", groups: 1 },
  ]) {
    replace(tree, 9, deleteCount, insert);
    tree = parser.parse(source, tree);
    const root = tree.rootNode;
    const fresh = parser.parse(source).rootNode;
    assert.equal(root.hasError, false, source);
    assert.equal(root.descendantsOfType("extglob").length, groups);
    assert.equal(root.descendantsOfType("brace_list").length, 1);
    compare(root, fresh);
    assert.deepEqual(captures(root), captures(fresh));
  }
});

test("editing a nested globset alternate after a long path preserves its written arms", () => {
  const pathComponents = 1024;
  const nestingDepth = 128;
  const prefix = "{a,b}/".repeat(pathComponents) + "{a,".repeat(nestingDepth);
  const source = `${prefix}x${"}".repeat(nestingDepth)}`;
  const parser = createParser(rs_globset);
  const tree = parser.parse(source);
  const lists = pathComponents + nestingDepth;
  assert.equal(tree.rootNode.descendantsOfType("brace_list").length, lists);
  assert.equal(
    tree.rootNode.descendantsOfType("brace_alternative").length,
    2 * lists,
  );
  const position = prefix.length - 1;
  replace(tree, position, 1, "/");
  const edited = `${source.slice(0, position)}/${source.slice(position + 1)}`;
  const root = parser.parse(edited, tree).rootNode;
  compare(root, parser.parse(edited).rootNode);
  assert.equal(root.hasError, false);
  assert.equal(
    root.descendantsOfType("brace_alternative").length,
    2 * lists - 1,
  );
});

test("reversing a globset range keeps both endpoints in source order", () => {
  const parser = createParser(rs_globset);
  let tree = parser.parse("[a-c]*");
  for (const start of ["z", "a"]) {
    const source = `[${start}-c]*`;
    replace(tree, 1, 1, start);
    tree = parser.parse(source, tree);
    const root = tree.rootNode;
    compare(root, parser.parse(source).rootNode);
    assert.equal(root.hasError, false);
    const [range] = root.descendantsOfType("character_range");
    assert.equal(range.childForFieldName("start")?.text, start);
    assert.equal(range.childForFieldName("end")?.text, "c");
  }
});

test("quoting and restoring a globset comma updates its alternatives and capture", () => {
  const parser = createParser(rs_globset);
  const query = new Parser.Query(rs_globset, rs_globset.HIGHLIGHTS_QUERY);
  let tree = parser.parse("{a,b,c}");
  assert.equal(tree.rootNode.descendantsOfType("brace_alternative").length, 3);
  for (const { source, deleteCount, insert, count, capture, spelling } of [
    {
      source: "{a\\,b,c}",
      deleteCount: 0,
      insert: "\\",
      count: 2,
      capture: "string.escape",
      spelling: "\\,",
    },
    {
      source: "{a,b,c}",
      deleteCount: 1,
      insert: "",
      count: 3,
      capture: "punctuation.delimiter",
      spelling: ",",
    },
  ]) {
    replace(tree, 2, deleteCount, insert);
    tree = parser.parse(source, tree);
    const root = tree.rootNode;
    compare(root, parser.parse(source).rootNode);
    assert.equal(root.descendantsOfType("brace_alternative").length, count);
    assert.deepEqual(
      query
        .captures(root)
        .filter(({ node }) => node.startIndex === 2)
        .map(({ name, node }) => [name, node.text]),
      [[capture, spelling]],
    );
  }
});

for (const grammar of configuration.grammars) {
  const { name } = grammar;
  test(`replacing an undecodable byte restores the same ${name} leaves as fresh UTF-8 parsing`, () => {
    const broken = Buffer.from([0x5b, 0xff, 0x5d, 0x2a]);
    const repaired = parseUtf8(grammar, broken, false, ["1 1 a"]);
    const fresh = parseUtf8(grammar, "[a]*", false);
    assert.match(fresh.join("\n"), /set_character/);
    assert.deepEqual(repaired, fresh);
  });

  test(`repairing UTF-8 continuation bytes restores ${name} literal and range boundaries`, () => {
    const source = "あ/[a-𐐀]";
    const fresh = parseUtf8(grammar, source, false);
    for (const edits of [
      ["2 1 x", "10 1 y", "0 3 あ", "7 4 𐐀"],
      ["2 0 x", "11 0 y", "2 1 ", "10 1 "],
    ]) {
      for (let step = 1; step < edits.length; step++)
        parseUtf8(grammar, source, true, edits.slice(0, step));
      assert.deepEqual(
        parseUtf8(grammar, source, false, edits),
        fresh,
        edits.join(", "),
      );
    }
    const rows = fresh.join("\n");
    if (name === "posix_fnmatch" || name === "py_fnmatch") {
      assert.match(rows, /0:0 +- 0:4 +literal/);
    } else {
      assert.match(rows, /0:0 +- 0:3 +literal/);
      assert.match(rows, /0:3 +- 0:4 +path_separator/);
    }
    assert.match(rows, /0:4 +- 0:12 +bracket_expression/);
    assert.match(rows, /0:5 +- 0:11 +character_range/);
    assert.match(rows, /0:7 +- 0:11 +end: set_character/);
  });
}

for (const {
  language = rs_glob,
  initial,
  startIndex,
  remove,
  insert,
  description,
} of [
  {
    language: picomatch,
    initial: '"*"',
    startIndex: 2,
    remove: '"',
    insert: "",
    description: "unclosed picomatch quote",
  },
  {
    language: rs_globset,
    initial: "[abc]",
    startIndex: 4,
    remove: "]",
    insert: "",
    description: "unclosed globset bracket",
  },
  {
    language: rs_globset,
    initial: "{a,b}",
    startIndex: 4,
    remove: "}",
    insert: "",
    description: "unclosed globset brace",
  },
  {
    language: rs_globset,
    initial: "\\*",
    startIndex: 1,
    remove: "*",
    insert: "",
    description: "dangling globset escape",
  },
  {
    language: pep639_glob,
    initial: "LICEN[CS]",
    startIndex: 8,
    remove: "]",
    insert: "",
    description: "unclosed license bracket",
  },
  {
    language: pep639_glob,
    initial: "licenses/.x/COPYING",
    startIndex: 10,
    remove: "x",
    insert: ".",
    description: "parent license directory",
  },
  {
    language: pep639_glob,
    initial: "LICENSE\u{11de0}",
    startIndex: 8,
    remove: "\uDDE0",
    insert: "",
    description: "split digit after a license name",
  },
  {
    language: pep639_glob,
    initial: "*a\u{11de0}",
    startIndex: 3,
    remove: "\uDDE0",
    insert: "",
    description: "split digit after a license wildcard",
  },
  {
    language: pep639_glob,
    initial: "..\u{11de0}",
    startIndex: 3,
    remove: "\uDDE0",
    insert: "",
    description: "split digit after two license dots",
  },
  {
    initial: "[ab]",
    startIndex: 3,
    remove: "]",
    insert: "",
    description: "unclosed Rust glob bracket",
  },
  {
    initial: "a/**/b",
    startIndex: 4,
    remove: "",
    insert: "x",
    description: "misplaced recursive Rust glob",
  },
  {
    initial: "a/**/b",
    startIndex: 4,
    remove: "",
    insert: "**",
    description: "excess Rust glob stars",
  },
]) {
  test(`repairing the edit restores the fresh tree (${description})`, () => {
    const parser = createParser(language);
    let tree = parser.parse(initial);
    assert.equal(tree.rootNode.hasError, false, initial);
    assert.equal(initial.slice(startIndex, startIndex + remove.length), remove);
    const edited =
      initial.slice(0, startIndex) +
      insert +
      initial.slice(startIndex + remove.length);
    replace(tree, startIndex, remove.length, insert);
    tree = parser.parse(edited, tree);
    assert.equal(tree.rootNode.hasError, true, edited);
    replace(tree, startIndex, insert.length, remove);
    tree = parser.parse(initial, tree);
    compare(tree.rootNode, parser.parse(initial).rootNode);
    assert.equal(tree.rootNode.hasError, false, initial);
  });
}

for (const {
  name,
  language,
  source,
  start,
  lineStart,
  pattern,
  leaf,
  span,
} of [
  {
    name: "picomatch pattern",
    language: picomatch,
    source: '[\n"!(tmp)/**"]',
    start: 3,
    lineStart: 2,
    pattern: "!(tmp)/**",
    leaf: "extglob_operator",
    span: [0, 1],
  },
  {
    name: "Python fnmatch pattern",
    language: py_fnmatch,
    source: '[\n"[/a]"]',
    start: 3,
    lineStart: 2,
    pattern: "[/a]",
    leaf: "set_character",
    span: [1, 2],
  },
  {
    name: "POSIX fnmatch pattern",
    language: posix_fnmatch,
    source: '[\n"[[:digit:]]"]',
    start: 3,
    lineStart: 2,
    pattern: "[[:digit:]]",
    leaf: "class_name",
    span: [3, 8],
  },
  {
    name: "POSIX glob pathname",
    language: posix_glob,
    source: '[\n"[a/b]"]',
    start: 3,
    lineStart: 2,
    pattern: "[a/b]",
    leaf: "path_separator",
    span: [2, 3],
  },
  {
    name: "Python glob pathname",
    language: py_glob,
    source: '[\n"../src/**/*.py"]',
    start: 3,
    lineStart: 2,
    pattern: "../src/**/*.py",
    leaf: "globstar",
    span: [7, 9],
  },
  {
    name: "globset pattern",
    language: rs_globset,
    source: '[\n"{a,b}"]',
    start: 3,
    lineStart: 2,
    pattern: "{a,b}",
    leaf: "brace_separator",
    span: [2, 3],
  },
  {
    name: "Cargo member",
    language: rs_glob,
    source: '[workspace]\nmembers = ["[ab]", "tools/*"]',
    start: 24,
    lineStart: 12,
    pattern: "[ab]",
    leaf: "set_character",
    span: [1, 2],
  },
  {
    name: "PyPA license file",
    language: pep639_glob,
    source: '[project]\nlicense-files = ["LICEN[CS]", "NOTICE"]',
    start: 28,
    lineStart: 10,
    pattern: "LICEN[CS]",
    leaf: "set_character",
    span: [6, 7],
  },
]) {
  test(`inserting a line before a ${name} moves its tree and ${leaf}`, () => {
    const parser = createParser(language);
    const end = start + pattern.length;
    const tree = parser.parse(source, null, {
      includedRanges: [range(start, end, 1, lineStart)],
    });
    tree.edit({
      startIndex: 0,
      oldEndIndex: 0,
      newEndIndex: 1,
      startPosition: { row: 0, column: 0 },
      oldEndPosition: { row: 0, column: 0 },
      newEndPosition: { row: 1, column: 0 },
    });
    const options = {
      includedRanges: [range(start + 1, end + 1, 2, lineStart + 1)],
    };
    const edited = `\n${source}`;
    const root = parser.parse(edited, tree, options).rootNode;
    compare(root, parser.parse(edited, null, options).rootNode);
    assert.equal(root.text, pattern);
    const [node] = root.descendantsOfType(leaf);
    assert.deepEqual(
      [node.startIndex, node.endIndex],
      span.map((offset) => start + 1 + offset),
    );
    assert.deepEqual(node.startPosition, {
      row: 2,
      column: start + span[0] - lineStart,
    });
  });
}

for (const { name, language, open, separator, close } of [
  {
    name: "minimatch",
    language: minimatch,
    open: "{",
    separator: ",",
    close: "}",
  },
  {
    name: "minimatch",
    language: minimatch,
    open: "[{",
    separator: ",",
    close: "}]",
  },
  {
    name: "minimatch",
    language: minimatch,
    open: "@(",
    separator: "|",
    close: ")",
  },
  {
    name: "picomatch",
    language: picomatch,
    open: "{",
    separator: ",",
    close: "}",
  },
  {
    name: "picomatch",
    language: picomatch,
    open: "@(",
    separator: "|",
    close: ")",
  },
  {
    name: "picomatch",
    language: picomatch,
    open: "(",
    separator: "|",
    close: ")",
  },
  {
    name: "rs_globset",
    language: rs_globset,
    open: "{",
    separator: ",",
    close: "}",
  },
]) {
  test(`resuming and reusing ${name} ${open}x${separator}x${close} preserves alternative fields`, () => {
    const parser = createParser(language);
    let accepted = false;
    let interrupted = false;
    parser.setLogger((event) => {
      if (event === "accept") accepted = true;
    });
    const maxAlternatives = 199;
    for (let count = 2; count <= maxAlternatives; count++) {
      const expected = Array(count).fill("x");
      const source = open + expected.join(separator) + close;
      accepted = false;
      const result = parser.parse(source, null, {
        progressCallback: () => accepted,
      });
      if (result === null) interrupted = true;
      const resumed = parser.parse(source);
      function checkList(tree, stage) {
        const opener = tree.rootNode.descendantForIndex(
          open === "@(" ? 0 : open.length - 1,
          open.length,
        );
        const alternatives = opener.parent.childrenForFieldName("alternative");
        assert.deepEqual(
          alternatives.map((node) => node.text),
          expected,
          `${stage} ${source}`,
        );
      }
      checkList(resumed, "resumed");
      replace(resumed, source.length, 0, "/");
      const next = `${source}/`;
      checkList(parser.parse(next, resumed), "reused");
      checkList(parser.parse(next), "fresh after edit");
    }
    assert.ok(interrupted, "parse interrupted after acceptance");
  });
}
