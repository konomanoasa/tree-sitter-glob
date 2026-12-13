import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempDisposableSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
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

function llvm(name) {
  return process.platform === "darwin"
    ? join("/opt/homebrew/opt/llvm/bin", name)
    : name;
}

function run(command, args) {
  execFileSync(command, args, { cwd: root, stdio: "inherit" });
}

function checkDiagnostics(grammar, src, flags, directory) {
  const { name } = grammar;
  const database = join(directory, name);
  mkdirSync(database);
  const files = [join(src, "scanner.c"), ...scannerHeaders(grammar), contract];
  const commands = files.map((file) => ({
    file: join(root, file),
    directory: root,
    arguments: [
      llvm("clang"),
      "-std=c17",
      ...warnings,
      ...flags,
      ...(file.endsWith(".h")
        ? ["-x", "c-header", "-include", "tokens.h"]
        : ["-x", "c"]),
      // clangd can flag every included helper as unused when it skips bodies.
      "-ferror-limit=0",
      "-fsyntax-only",
      file,
    ],
  }));
  writeFileSync(
    join(database, "compile_commands.json"),
    JSON.stringify(commands),
  );
  for (const { file } of commands)
    run(llvm("clangd"), [
      "--enable-config=false",
      "--log=error",
      "--tweaks=",
      `--compile-commands-dir=${database}`,
      `--check=${file}`,
    ]);
}

function checkTokenOrder(compiler, src, directory) {
  const { externals } = JSON.parse(
    readFileSync(join(root, src, "grammar.json"), "utf8"),
  );
  const assertions = externals.map(
    ({ name }, index) =>
      `typedef char external_${index}[${tokenName(name)} == ${index} ? 1 : -1];`,
  );
  const source = join(directory, "token-order.c");
  writeFileSync(
    source,
    [
      '#include "tokens.h"',
      ...assertions,
      `typedef char external_count[TOKEN_COUNT == ${externals.length} ? 1 : -1];`,
      "",
    ].join("\n"),
  );
  run(compiler, ["-std=c99", ...warnings, `-I${src}`, "-fsyntax-only", source]);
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
    ...new Set(grammars.flatMap(scannerHeaders)),
    ...grammars.map(({ path }) => join(path, "src/scanner.c")),
    contract,
  ];
  if (mode === "--write") {
    run(llvm("clang-format"), ["-i", ...sources]);
    return;
  }
  using scratch = mkdtempDisposableSync(join(tmpdir(), "glob-scanner-"));
  const binary = join(
    scratch.path,
    process.platform === "win32" ? "scanner.exe" : "scanner",
  );
  const compiler = process.env.CC ?? llvm("clang");
  for (const grammar of grammars) {
    const { name, path } = grammar;
    const src = join(path, "src");
    const flags = [`-I${src}`, `-DTEST_${name.toUpperCase()}`];
    if (!mode) {
      checkDiagnostics(grammar, src, flags, scratch.path);
      continue;
    }
    checkTokenOrder(compiler, src, scratch.path);
    for (const standard of ["c99", "c17"]) {
      for (const allocator of [
        "minimatch",
        "picomatch",
        "posix_fnmatch",
        "posix_glob",
      ].includes(name)
        ? [[], ["-DTREE_SITTER_REUSE_ALLOCATOR"]]
        : [[]]) {
        run(compiler, [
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
  if (!mode) run(llvm("clang-format"), ["--dry-run", "--Werror", ...sources]);
}

main(process.argv.slice(2));
