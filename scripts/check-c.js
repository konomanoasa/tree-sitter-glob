import { spawnSync } from "node:child_process";
import {
  accessSync,
  constants,
  mkdtempDisposableSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, isAbsolute, join } from "node:path";
import {
  configuration,
  root,
  scannerHeaders,
  tokenName,
} from "./tree-sitter.js";

const binding = "test/c/bindings.test.c";
const contract = "test/scanner.test.c";
const warnings = ["-Wall", "-Wextra", "-Werror", "-pedantic"];
const sanitizer = [
  "-O1",
  "-g",
  "-fsanitize=address,undefined",
  "-fno-sanitize-recover=all",
  "-fno-omit-frame-pointer",
];

const commandTimeoutMs = 60_000;
const diagnosticTimeoutMs = 180_000;
const commandOutputLimitBytes = 64 * 1024 * 1024;

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    timeout: commandTimeoutMs,
    killSignal: "SIGKILL",
    maxBuffer: commandOutputLimitBytes,
    stdio: "inherit",
    ...options,
  });
  if (result.error) {
    throw new Error(`${command} ${args.join(" ")}: ${result.error.message}`, {
      cause: result.error,
    });
  }
  if (result.status !== 0) {
    const diagnostics = (result.stderr || result.stdout || "").trim();
    const outcome = result.signal
      ? `terminated by ${result.signal}`
      : `failed with status ${result.status}`;
    throw new Error(
      `${command} ${args.join(" ")} ${outcome}${diagnostics ? `\n${diagnostics}` : ""}`,
    );
  }
  return result;
}

function executableCandidates(name) {
  if (process.platform !== "win32") return [name];
  const extensions = (process.env.PATHEXT ?? ".EXE;.CMD;.BAT")
    .split(";")
    .filter(Boolean)
    .map((extension) => extension.toLowerCase());
  if (extensions.some((extension) => name.toLowerCase().endsWith(extension)))
    return [name];
  return [name, ...extensions.map((extension) => name + extension)];
}

function isExecutable(path) {
  try {
    accessSync(path, constants.X_OK);
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

function findExecutable(name, directories) {
  if (isAbsolute(name) || name.includes("/") || name.includes("\\")) {
    if (isExecutable(name)) return name;
    throw new Error(`Cannot execute ${name}.`);
  }
  for (const directory of directories) {
    for (const candidate of executableCandidates(name)) {
      const path = join(directory, candidate);
      if (isExecutable(path)) return path;
    }
  }
  throw new Error(`Cannot find ${name} on PATH.`);
}

function versionMajor(command) {
  const version = run(command, ["--version"], { stdio: "pipe" }).stdout;
  const match = version.match(/version ([0-9]+)/);
  if (match === null)
    throw new Error(`Cannot determine the version of ${command}.`);
  return Number(match[1]);
}

function llvmCommands() {
  if (process.platform === "darwin") {
    const directory = "/opt/homebrew/opt/llvm/bin";
    return {
      clang: findExecutable(join(directory, "clang"), []),
      clangd: findExecutable(join(directory, "clangd"), []),
      clangFormat: findExecutable(join(directory, "clang-format"), []),
    };
  }
  const directories = (process.env.PATH ?? "").split(delimiter);
  const clangFormat = findExecutable(
    process.env.CLANG_FORMAT ?? "clang-format",
    directories,
  );
  const directory = dirname(realpathSync(clangFormat));
  return {
    clang: findExecutable(
      process.env.CLANG ?? "clang",
      process.env.CLANG === undefined ? [directory] : directories,
    ),
    clangd: findExecutable(
      process.env.CLANGD ?? "clangd",
      process.env.CLANGD === undefined ? [directory] : directories,
    ),
    clangFormat,
  };
}

function checkDiagnostics(clang, clangd, sources) {
  for (const source of sources) {
    const env = { ...process.env };
    if (source === binding) {
      const include = run(
        "pkg-config",
        ["--variable=includedir", "tree-sitter"],
        {
          stdio: "pipe",
        },
      ).stdout.trim();
      env.CPATH = [join(root, "bindings/c"), include, env.CPATH]
        .filter(Boolean)
        .join(delimiter);
    }
    run(clangd, ["--log=error", "--tweaks=", `--check=${source}`], {
      env,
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

function scannerFlags(name, src) {
  return [`-I${src}`, `-DTEST_${name.toUpperCase()}`];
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
    "bindings/go/minimatch_parser.c",
    "bindings/go/minimatch_scanner.c",
    "bindings/go/pep639_glob_parser.c",
    "bindings/go/pep639_glob_scanner.c",
    "bindings/go/picomatch_parser.c",
    "bindings/go/picomatch_scanner.c",
    "bindings/go/posix_fnmatch_parser.c",
    "bindings/go/posix_fnmatch_scanner.c",
    "bindings/go/posix_glob_parser.c",
    "bindings/go/posix_glob_scanner.c",
    "bindings/go/py_fnmatch_parser.c",
    "bindings/go/py_fnmatch_scanner.c",
    "bindings/go/py_glob_parser.c",
    "bindings/go/py_glob_scanner.c",
    "bindings/go/rs_glob_parser.c",
    "bindings/go/rs_glob_scanner.c",
    "bindings/go/rs_globset_parser.c",
    "bindings/go/rs_globset_scanner.c",
    "bindings/swift/glob.h",
    ...new Set(grammars.flatMap(scannerHeaders)),
    ...grammars.map(({ path }) => join(path, "src/scanner.c")),
    binding,
    contract,
  ];
  const testing = mode === "--test" || mode === "--sanitize";
  const { clang, clangd, clangFormat } = testing
    ? {
        clang: findExecutable(
          process.env.CC ??
            (process.platform === "darwin"
              ? "/opt/homebrew/opt/llvm/bin/clang"
              : "clang"),
          (process.env.PATH ?? "").split(delimiter),
        ),
        clangd: "",
        clangFormat: "",
      }
    : llvmCommands();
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
      for (const allocator of [
        "minimatch",
        "picomatch",
        "posix_fnmatch",
        "posix_glob",
      ].includes(name)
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

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
