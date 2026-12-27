import { mkdtempDisposableSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  configureClangd,
  diagnosticTimeoutMs,
  goSources,
  llvmCommands,
  run,
  scannerFlags,
} from "./configure-clangd.js";
import {
  configuration,
  root,
  scannerHeaders,
  tokenName,
} from "./tree-sitter.js";

const contract = "test/scanner.test.c";
const warnings = ["-Wall", "-Wextra", "-Werror", "-pedantic"];
const sanitizer = [
  "-O1",
  "-g",
  "-fsanitize=address,undefined",
  "-fno-sanitize-recover=all",
  "-fno-omit-frame-pointer",
];

function versionMajor(command) {
  const version = run(command, ["--version"], { stdio: "pipe" }).stdout;
  const match = version.match(/version ([0-9]+)/);
  if (match === null)
    throw new Error(`Cannot determine the version of ${command}.`);
  return Number(match[1]);
}

function checkDiagnostics(clang, clangd, sources) {
  configureClangd(clang);
  for (const source of sources) {
    run(clangd, ["--log=error", "--tweaks=", `--check=${source}`], {
      timeout: diagnosticTimeoutMs,
    });
  }
  for (const grammar of configuration.grammars) {
    const src = join(root, grammar.path, "src");
    const flags = [
      "-std=c17",
      ...warnings,
      ...scannerFlags(grammar.name, src),
      "-fsyntax-only",
    ];
    run(clang, [...flags, join(src, "scanner.c"), contract]);
    for (const header of scannerHeaders(grammar))
      run(clang, [...flags, "-xc-header", "-include", "tokens.h", header]);
  }
}

function checkExternalTokenOrder(clang, directory, src) {
  const grammar = JSON.parse(readFileSync(join(src, "grammar.json"), "utf8"));
  const assertions = grammar.externals.map(
    (external, index) =>
      `typedef char external_${index}[${tokenName(external)} == ${index} ? 1 : -1];`,
  );
  assertions.push(
    `typedef char external_count[TOKEN_COUNT == ${grammar.externals.length} ? 1 : -1];`,
  );
  const path = join(directory, "token-order.c");
  writeFileSync(path, ['#include "tokens.h"', ...assertions, ""].join("\n"));
  for (const standard of ["c99", "c17"])
    run(clang, [
      `-std=${standard}`,
      ...warnings,
      "-I",
      src,
      "-fsyntax-only",
      path,
    ]);
}

function main(args) {
  const [mode] = args;
  if (
    args.length > 1 ||
    ![undefined, "--write", "--test", "--sanitize"].includes(mode)
  )
    throw new Error(
      "Usage: node scripts/check-c.js [--write | --test | --sanitize]",
    );
  const { grammars } = configuration;
  const sources = [
    "bindings/c/tree_sitter/tree-sitter-glob.h",
    ...goSources,
    "bindings/node/binding.cc",
    "bindings/python/binding.c",
    "bindings/swift/glob.h",
    ...new Set(grammars.flatMap(scannerHeaders)),
    ...grammars.map(({ path }) => join(path, "src/scanner.c")),
    "test/c/bindings.test.c",
    contract,
  ];
  const testing = mode === "--test" || mode === "--sanitize";
  const { clang, clangd, clangFormat } = llvmCommands(testing);
  if (
    !testing &&
    new Set([clang, clangd, clangFormat].map(versionMajor)).size !== 1
  )
    throw new Error(
      "clang, clangd, and clang-format must use the same LLVM major version.",
    );
  if (!mode) {
    checkDiagnostics(clang, clangd, sources);
    run(clangFormat, ["--dry-run", "--Werror", ...sources]);
    return;
  }
  if (mode === "--write") {
    run(clangFormat, ["-i", ...sources]);
    return;
  }
  using scratch = mkdtempDisposableSync(join(tmpdir(), "glob-scanner-"));
  const binary = join(
    scratch.path,
    process.platform === "win32" ? "scanner.exe" : "scanner",
  );
  for (const grammar of grammars) {
    const { name, path } = grammar;
    const src = join(root, path, "src");
    const flags = scannerFlags(name, src);
    checkExternalTokenOrder(clang, scratch.path, src);
    for (const standard of ["c99", "c17"]) {
      for (const allocator of name === "minimatch"
        ? [[], ["-DTREE_SITTER_REUSE_ALLOCATOR"]]
        : [[]]) {
        run(clang, [
          `-std=${standard}`,
          ...warnings,
          ...flags,
          ...allocator,
          ...(mode === "--sanitize" ? sanitizer : []),
          contract,
          "-o",
          binary,
        ]);
        run(binary, []);
      }
    }
  }
}

if (import.meta.main) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
