import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempDisposableSync,
  readFileSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { copyGrammarFiles } from "../scripts/tree-sitter.js";
import {
  configuration,
  execute,
  referencePlatform,
  root,
  unpackNpmArchive,
} from "./support/build.js";

test("npm metadata matches the grammars, lockfile and license", {
  skip: !referencePlatform,
}, () => {
  const { metadata, bindings } = configuration;
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const lock = JSON.parse(
    readFileSync(join(root, "package-lock.json"), "utf8"),
  );
  for (const key of ["version", "description", "license"])
    assert.equal(pkg[key], metadata[key], key);
  assert.equal(pkg.repository, `git+${metadata.links.repository}.git`);
  assert.ok(
    readFileSync(join(root, "LICENSE"), "utf8").startsWith(
      `${pkg.license} License`,
    ),
  );
  assert.equal(pkg.name, "@konomanoasa/tree-sitter-glob");
  assert.equal(lock.packages[""].name, pkg.name);
  assert.equal(lock.packages[""].version, pkg.version);
  assert.deepEqual(
    Object.keys(bindings)
      .filter((name) => bindings[name])
      .sort(),
    ["node", "python", "rust"],
  );
});

test("Grammar names, scopes, paths and file types match the supported languages", () => {
  assert.deepEqual(
    configuration.grammars.map(
      ({ name, scope, path, "file-types": fileTypes }) => [
        name,
        scope,
        path,
        fileTypes,
      ],
    ),
    [
      ["minimatch", "source.minimatch", "minimatch", undefined],
      ["pep639_glob", "source.pep639_glob", "pep639_glob", undefined],
      ["picomatch", "source.picomatch", "picomatch", undefined],
      ["posix_fnmatch", "source.posix_fnmatch", "posix_fnmatch", undefined],
      ["posix_glob", "source.posix_glob", "posix_glob", undefined],
      ["py_fnmatch", "source.py_fnmatch", "py_fnmatch", undefined],
      ["py_glob", "source.py_glob", "py_glob", undefined],
      ["rs_glob", "source.rs_glob", "rs_glob", undefined],
      ["rs_globset", "source.rs_globset", "rs_globset", undefined],
    ],
  );
});

test("each dialect declares its injection name, query and shared dependencies", () => {
  const { grammars } = configuration;
  const posix = ["common/posix/grammar.js", "common/posix/scanner.h"];
  const python = ["common/python/grammar.js", "common/python/scanner.h"];
  const rust = ["common/rust/scanner.h"];
  const shared = {
    minimatch: [],
    pep639_glob: [
      "unicode/characters.js",
      "unicode/properties.json",
      "unicode/ranges.js",
    ],
    picomatch: [],
    posix_fnmatch: posix,
    posix_glob: posix,
    py_fnmatch: python,
    py_glob: python,
    rs_glob: rust,
    rs_globset: rust,
  };
  const names = Object.keys(shared);
  assert.deepEqual(
    grammars.map(({ name }) => name),
    names,
  );
  for (const grammar of grammars) {
    assert.equal(grammar.highlights, `${grammar.path}/queries/highlights.scm`);
    assert.deepEqual(
      grammar["external-files"],
      [...shared[grammar.name], `${grammar.path}/src/tokens.h`].sort(),
    );
    assert.equal(grammar["injection-regex"], `^${grammar.name}$`);
  }
});

function checkGenerated(directory, expectedStatus) {
  return execute(
    process.execPath,
    ["scripts/check-generated.js"],
    directory,
    expectedStatus,
  ).stderr;
}

test("generation reports stale and missing files for every grammar without rewriting them", {
  skip: !referencePlatform,
}, () => {
  const cache = join(root, "node_modules", ".cache");
  mkdirSync(cache, { recursive: true });
  using scratch = mkdtempDisposableSync(join(cache, "glob-generated-check-"));
  copyGrammarFiles(scratch.path, "scripts");

  checkGenerated(scratch.path, 0);
  const unicode = join(scratch.path, "unicode/properties.json");
  const original = readFileSync(unicode, "utf8");
  appendFileSync(unicode, "\n");
  assert.match(
    checkGenerated(scratch.path, 1),
    /unicode\/properties\.json is stale/,
  );
  assert.equal(readFileSync(unicode, "utf8"), `${original}\n`);
  writeFileSync(unicode, original);

  for (const { path } of configuration.grammars) {
    appendFileSync(join(scratch.path, path, "src/tokens.h"), "\n");
    unlinkSync(join(scratch.path, path, "src/parser.c"));
  }
  const diagnostic = checkGenerated(scratch.path, 1);
  for (const { path } of configuration.grammars) {
    const tokens = join(path, "src", "tokens.h");
    const parser = join(path, "src", "parser.c");
    assert.ok(diagnostic.includes(tokens), diagnostic);
    assert.ok(diagnostic.includes(parser), diagnostic);
    assert.equal(
      readFileSync(join(scratch.path, tokens), "utf8"),
      `${readFileSync(join(root, tokens), "utf8")}\n`,
    );
    assert.equal(existsSync(join(scratch.path, parser)), false);
  }
});

test("the npm archive reproduces all generated files for every grammar", {
  skip: !referencePlatform,
}, () => {
  using scratch = mkdtempDisposableSync(join(tmpdir(), "glob-archive-"));
  const source = unpackNpmArchive(scratch.path);
  const modules = join(scratch.path, "node_modules");
  mkdirSync(modules);
  symlinkSync(
    join(root, "node_modules", "@unicode"),
    join(modules, "@unicode"),
    "junction",
  );
  symlinkSync(
    dirname(fileURLToPath(import.meta.resolve("tree-sitter-cli/package.json"))),
    join(modules, "tree-sitter-cli"),
    "junction",
  );
  const check = join("scripts", "check-generated.js");
  cpSync(join(root, check), join(source, check));
  checkGenerated(source, 0);
});

test("fuzz-all reports a mismatched corpus expectation", () => {
  using scratch = mkdtempDisposableSync(join(tmpdir(), "glob-fuzz-test-"));
  const corpus = join(scratch.path, "test", "corpus");
  mkdirSync(corpus, { recursive: true });
  writeFileSync(
    join(corpus, "patterns.txt"),
    "==================\nA wildcard is incorrectly expected to be a literal\n:language(minimatch)\n==================\n*\n---\n\n(pattern (component (literal)))\n",
  );
  const result = spawnSync(
    process.execPath,
    [join(root, "scripts/tree-sitter.js"), "fuzz-all", "--iterations", "0"],
    { cwd: scratch.path, encoding: "utf8" },
  );
  assert.ifError(result.error);
  assert.match(
    result.stdout + result.stderr,
    /1 minimatch corpus tests failed fuzzing/,
  );
  assert.equal(result.status, 1);
});
