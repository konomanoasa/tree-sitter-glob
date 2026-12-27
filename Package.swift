// swift-tools-version: 6.0

import PackageDescription

let package = Package(
  name: "TreeSitterGlob",
  products: [
    .library(name: "TreeSitterGlob", targets: ["TreeSitterGlob"])
  ],
  dependencies: [
    .package(
      url: "https://github.com/tree-sitter/swift-tree-sitter", exact: "0.10.0")
  ],
  targets: [
    .target(
      name: "TreeSitterGlob",
      path: ".",
      sources: [
        "filter_pattern/src/parser.c", "filter_pattern/src/scanner.c",
        "minimatch/src/parser.c", "minimatch/src/scanner.c",
        "pep639_glob/src/parser.c", "pep639_glob/src/scanner.c",
        "py_fnmatch/src/parser.c", "py_fnmatch/src/scanner.c",
        "py_glob/src/parser.c", "py_glob/src/scanner.c",
        "rs_glob/src/parser.c", "rs_glob/src/scanner.c",
        "rs_globset/src/parser.c", "rs_globset/src/scanner.c",
      ],
      resources: [.copy("queries")],
      publicHeadersPath: "bindings/swift",
      cSettings: [.headerSearchPath("minimatch/src")]
    ),
    .testTarget(
      name: "TreeSitterGlobTests",
      dependencies: [
        "TreeSitterGlob",
        .product(name: "SwiftTreeSitter", package: "swift-tree-sitter"),
      ],
      path: "test/swift",
      exclude: ["build.test.js"]
    ),
  ],
  cLanguageStandard: .c17
)
