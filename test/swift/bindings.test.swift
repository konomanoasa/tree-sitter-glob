import Foundation
import SwiftTreeSitter
import TreeSitterGlob
import XCTest

final class TreeSitterGlobTests: XCTestCase {
  func testFilterPatternParsesEmptyInputAndRunsHighlights() throws {
    try checkLanguage(
      Language(language: tree_sitter_filter_pattern()),
      grammar: "filter_pattern")
  }

  func testMinimatchParsesEmptyInputAndRunsHighlights() throws {
    try checkLanguage(
      Language(language: tree_sitter_minimatch()), grammar: "minimatch")
  }

  func testPep639GlobParsesEmptyInputAndRunsHighlights() throws {
    try checkLanguage(
      Language(language: tree_sitter_pep639_glob()), grammar: "pep639_glob")
  }

  func testPyFnmatchParsesEmptyInputAndRunsHighlights() throws {
    try checkLanguage(
      Language(language: tree_sitter_py_fnmatch()), grammar: "py_fnmatch")
  }

  func testPyGlobParsesEmptyInputAndRunsHighlights() throws {
    try checkLanguage(
      Language(language: tree_sitter_py_glob()), grammar: "py_glob")
  }

  func testRsGlobParsesEmptyInputAndRunsHighlights() throws {
    try checkLanguage(
      Language(language: tree_sitter_rs_glob()), grammar: "rs_glob")
  }

  func testRsGlobsetParsesEmptyInputAndRunsHighlights() throws {
    try checkLanguage(
      Language(language: tree_sitter_rs_globset()), grammar: "rs_globset")
  }

  private func checkLanguage(_ language: Language, grammar: String) throws {
    let parser = Parser()
    try parser.setLanguage(language)
    let tree = try XCTUnwrap(parser.parse(""))
    _ = try XCTUnwrap(tree.rootNode)

    let query = try Query(
      language: language, data: bundledHighlights(for: grammar))
    for _ in query.execute(in: tree) {}
  }

  private func bundledHighlights(for grammar: String) throws -> Data {
    #if os(macOS)
      let runner = Bundle(for: Self.self).bundleURL
    #else
      let runner = URL(fileURLWithPath: CommandLine.arguments[0])
        .resolvingSymlinksInPath()
    #endif
    let products = runner.deletingLastPathComponent()
    let entries = try FileManager.default.contentsOfDirectory(
      at: products, includingPropertiesForKeys: nil)
    let target = "TreeSitterGlob"
    let resources = try XCTUnwrap(
      entries.first {
        $0.deletingPathExtension().lastPathComponent.hasSuffix("_\(target)")
      },
      "Missing \(target) resources in \(products.path)")
    let root = Bundle(url: resources)?.resourceURL ?? resources
    return try Data(
      contentsOf: root.appendingPathComponent(
        "queries/\(grammar)/highlights.scm"))
  }
}
