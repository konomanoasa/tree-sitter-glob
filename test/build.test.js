import assert from "node:assert/strict";
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempDisposableSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, normalize } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { copyFiles, createTreeSitter } from "../scripts/tree-sitter.js";
import {
  assertLicenses,
  configuration,
  execute,
  referencePlatform,
  root,
  unpackNpmArchive,
} from "./support/build.js";

const commandTimeoutMs = 60_000;

test("npm metadata matches the grammar, lockfile and license", {
  skip: !referencePlatform,
}, () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const lock = JSON.parse(
    readFileSync(join(root, "package-lock.json"), "utf8"),
  );
  const { metadata } = configuration;
  assert.equal(pkg.name, "@konomanoasa/tree-sitter-glob");
  for (const key of ["version", "description", "license"])
    assert.equal(pkg[key], metadata[key], key);
  assert.equal(pkg.repository, `git+${metadata.links.repository}.git`);
  assert.equal(lock.packages[""].name, pkg.name);
  assert.equal(lock.packages[""].version, pkg.version);
  assert.ok(
    readFileSync(join(root, "LICENSE"), "utf8").startsWith(
      `${pkg.license} License`,
    ),
  );
  assert.deepEqual(configuration.bindings, {
    c: true,
    go: true,
    node: true,
    python: true,
    rust: true,
    swift: true,
  });
});

test("grammar registrations match the supported languages", () => {
  assert.deepEqual(configuration.grammars, [
    {
      name: "filter_pattern",
      title: "GitHub Actions filter pattern",
      scope: "source.glob.github.actions",
      path: "filter_pattern",
      "injection-regex": "^filter_pattern$",
      highlights: "filter_pattern/queries/highlights.scm",
      "external-files": ["filter_pattern/src/tokens.h"],
    },
    {
      name: "minimatch",
      title: "npm minimatch",
      scope: "source.glob.minimatch",
      path: "minimatch",
      "injection-regex": "^minimatch$",
      highlights: "minimatch/queries/highlights.scm",
      "external-files": ["minimatch/src/tokens.h"],
    },
    {
      name: "pep639_glob",
      title: "PyPA glob",
      scope: "source.glob.pypa",
      path: "pep639_glob",
      "injection-regex": "^pep639_glob$",
      highlights: "pep639_glob/queries/highlights.scm",
      "external-files": [
        "pep639_glob/src/tokens.h",
        "unicode/characters.js",
        "unicode/properties.json",
        "unicode/ranges.js",
      ],
    },
    {
      name: "py_fnmatch",
      title: "Python fnmatch module",
      scope: "source.glob.python.fnmatch",
      path: "py_fnmatch",
      "injection-regex": "^py_fnmatch$",
      highlights: "py_fnmatch/queries/highlights.scm",
      "external-files": ["py_fnmatch/src/tokens.h"],
    },
    {
      name: "py_glob",
      title: "Python glob module",
      scope: "source.glob.python.glob",
      path: "py_glob",
      "injection-regex": "^py_glob$",
      highlights: "py_glob/queries/highlights.scm",
      "external-files": ["py_glob/src/tokens.h"],
    },
    {
      name: "rs_glob",
      title: "Rust glob crate",
      scope: "source.glob.rust.glob",
      path: "rs_glob",
      "injection-regex": "^rs_glob$",
      highlights: "rs_glob/queries/highlights.scm",
      "external-files": ["rs_glob/src/tokens.h"],
    },
    {
      name: "rs_globset",
      title: "Rust globset crate",
      scope: "source.glob.rust.globset",
      path: "rs_globset",
      "injection-regex": "^rs_globset$",
      highlights: "rs_globset/queries/highlights.scm",
      "external-files": ["rs_globset/src/tokens.h"],
    },
  ]);
});

test("each grammar has its own highlight query and matching Swift resource", () => {
  for (const { name, highlights } of configuration.grammars) {
    assert.deepEqual(
      readFileSync(
        join(root, "bindings/swift/queries", name, "highlights.scm"),
      ),
      readFileSync(join(root, highlights)),
      name,
    );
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

test("generation reports changes and missing files without rewriting them", {
  skip: !referencePlatform,
}, () => {
  const cache = join(root, "node_modules", ".cache");
  mkdirSync(cache, { recursive: true });
  using scratch = mkdtempDisposableSync(join(cache, "generated-check-"));
  const directory = scratch.path;
  const { grammars } = configuration;
  copyFiles(
    [
      "bindings/swift/queries",
      "package.json",
      "scripts",
      "tree-sitter.json",
      ...grammars.flatMap(({ path, highlights, "external-files": files }) => [
        join(path, "grammar.js"),
        join(path, "src"),
        highlights,
        ...files,
      ]),
    ],
    directory,
  );
  checkGenerated(directory, 0);

  const headers = [
    "filter_pattern/src/tokens.h",
    "minimatch/src/tokens.h",
    "pep639_glob/src/tokens.h",
    "py_fnmatch/src/tokens.h",
    "py_glob/src/tokens.h",
    "rs_glob/src/tokens.h",
    "rs_globset/src/tokens.h",
  ].map((file) => normalize(file));
  const staleFiles = [
    ...headers,
    ...grammars.map(({ path }) => join(path, "src", "node-types.json")),
  ];
  const missingFiles = grammars.map(({ path }) =>
    join(path, "src", "parser.c"),
  );
  const swift = join("bindings", "swift", "queries");
  const [first, second] = grammars;
  staleFiles.push(join(swift, first.name, "highlights.scm"));
  missingFiles.push(join(swift, second.name, "highlights.scm"));
  const extra = join(swift, "extra.scm");
  writeFileSync(join(directory, extra), "(unexpected)\n");
  for (const file of staleFiles) appendFileSync(join(directory, file), "\n");
  for (const file of missingFiles) rmSync(join(directory, file));

  const diagnostic = checkGenerated(directory, 1);
  assert.ok(diagnostic.includes(extra), diagnostic);
  assert.ok(existsSync(join(directory, extra)));
  for (const file of staleFiles) {
    assert.ok(diagnostic.includes(file), diagnostic);
    assert.equal(
      readFileSync(join(directory, file), "utf8"),
      `${readFileSync(join(root, file), "utf8")}\n`,
    );
  }
  for (const file of missingFiles) {
    assert.ok(diagnostic.includes(file), diagnostic);
    assert.equal(existsSync(join(directory, file)), false);
  }
});

for (const args of [
  ["test", "--update"],
  ["t", "-u"],
  ["test", "-ru"],
]) {
  test(`${args.join(" ")} rejects corpus updates`, () => {
    using runner = createTreeSitter();
    assert.throws(
      () => runner.run(args, { cwd: runner.directory }),
      /Corpus updates are disabled/,
    );
  });
}

for (const fixture of [
  {
    name: "successful CLI output",
    status: 0,
    stdout: "0 test_language corpus tests failed fuzzing\n",
    stderr: "",
    expectedStatus: 0,
  },
  {
    name: "failed fuzz case with successful CLI exit status",
    status: 0,
    stdout: "1 test_language corpus tests failed fuzzing\n",
    stderr: "",
    expectedStatus: 1,
  },
  {
    name: "failed CLI exit status",
    status: 1,
    stdout: "",
    stderr: "fuzz command failed\n",
    expectedStatus: 1,
  },
  {
    name: "signal termination retains its cause",
    status: null,
    signal: "SIGTERM",
    stdout: "fuzz progress\n",
    stderr: "",
    expectedStatus: 1,
    expectedDiagnostic: "Tree-sitter CLI terminated by SIGTERM.\n",
  },
  {
    name: "timeout retains the captured output",
    status: null,
    signal: "SIGKILL",
    error: { code: "ETIMEDOUT", message: "spawnSync tree-sitter ETIMEDOUT" },
    stdout: "fuzz progress\n",
    stderr: "fuzz log\n",
    expectedStatus: 1,
    expectedDiagnostic: "spawnSync tree-sitter ETIMEDOUT\n",
  },
]) {
  test(`fuzz-all: ${fixture.name}`, () => {
    using scratch = mkdtempDisposableSync(
      join(tmpdir(), "tree-sitter-fuzz-exit-#-"),
    );
    const preload = join(scratch.path, "cli.mjs");
    writeFileSync(
      preload,
      `
import childProcess from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
const fixture = ${JSON.stringify(fixture)};
if (fixture.error) {
  fixture.error = Object.assign(new Error(fixture.error.message), fixture.error);
}
childProcess.spawnSync = (_command, arguments_) => {
  if (arguments_.includes("build")) return { status: 0, stdout: "", stderr: "" };
  if (arguments_.includes("fuzz")) return fixture;
  throw new Error("unexpected CLI invocation");
};
syncBuiltinESMExports();
`,
    );

    const result = execute(
      process.execPath,
      [
        "--import",
        pathToFileURL(preload).href,
        "scripts/tree-sitter.js",
        "fuzz-all",
      ],
      root,
      fixture.expectedStatus,
      commandTimeoutMs,
    );
    assert.equal(
      result.stdout,
      fixture.stdout.repeat(
        fixture.expectedStatus === 0 ? configuration.grammars.length : 1,
      ),
    );
    assert.equal(
      result.stderr,
      fixture.stderr + (fixture.expectedDiagnostic ?? ""),
    );
  });
}

test("fuzz-all fails when a corpus tree differs from its expectation", () => {
  using scratch = mkdtempDisposableSync(join(tmpdir(), "tree-sitter-fuzz-"));
  const corpus = join(scratch.path, "test", "corpus");
  mkdirSync(corpus, { recursive: true });
  writeFileSync(
    join(corpus, "patterns.txt"),
    "==================\nA wildcard is incorrectly expected to be a literal\n:language(minimatch)\n==================\n*\n---\n\n(pattern (component (literal)))\n",
  );
  const result = execute(
    process.execPath,
    [join(root, "scripts/tree-sitter.js"), "fuzz-all", "--iterations", "0"],
    scratch.path,
    1,
  );
  assert.match(
    result.stdout + result.stderr,
    /1 minimatch corpus tests failed fuzzing/,
  );
});

test("npm archives reproduce all generated files", () => {
  using scratch = mkdtempDisposableSync(join(tmpdir(), "grammar-dist-"));
  const directory = scratch.path;
  const source = unpackNpmArchive(directory);
  assertLicenses(source);
  assert.ok(existsSync(join(source, "scripts/generate-unicode.js")));

  const modules = join(directory, "node_modules");
  mkdirSync(modules);
  symlinkSync(
    dirname(fileURLToPath(import.meta.resolve("tree-sitter-cli/package.json"))),
    join(modules, "tree-sitter-cli"),
    "junction",
  );
  const check = join("scripts", "check-generated.js");
  cpSync(join(root, check), join(source, check));
  checkGenerated(source, 0);
});
