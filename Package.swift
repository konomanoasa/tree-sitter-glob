// swift-tools-version: 6.0

import Foundation
import PackageDescription

let testFiles = try FileManager.default.contentsOfDirectory(
  atPath: "\(Context.packageDirectory)/test/swift")

let parsers = [
  (name: "TreeSitterMinimatchParser", path: "minimatch"),
  (name: "TreeSitterPep639GlobParser", path: "pep639_glob"),
  (name: "TreeSitterPicomatchParser", path: "picomatch"),
  (name: "TreeSitterPosixFnmatchParser", path: "posix_fnmatch"),
  (name: "TreeSitterPosixGlobParser", path: "posix_glob"),
  (name: "TreeSitterPyFnmatchParser", path: "py_fnmatch"),
  (name: "TreeSitterPyGlobParser", path: "py_glob"),
  (name: "TreeSitterRsGlobParser", path: "rs_glob"),
  (name: "TreeSitterRsGlobsetParser", path: "rs_globset"),
]

let parserTargets = parsers.map {
  Target.target(
    name: $0.name,
    path: $0.path,
    sources: ["src/parser.c"],
    resources: [.copy("queries")],
    publicHeadersPath: "src/tree_sitter"
  )
}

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
      dependencies: parsers.map { .target(name: $0.name) },
      path: ".",
      sources: parsers.map { "\($0.path)/src/scanner.c" },
      publicHeadersPath: "bindings/swift",
      cSettings: [.headerSearchPath("minimatch/src")]
    )
  ] + parserTargets + [
    .testTarget(
      name: "TreeSitterGlobTests",
      dependencies: [
        "TreeSitterGlob",
        .product(name: "SwiftTreeSitter", package: "swift-tree-sitter"),
      ],
      path: "test/swift",
      exclude: testFiles.filter { $0.hasSuffix(".js") }
    )
  ],
  cLanguageStandard: .c17
)
