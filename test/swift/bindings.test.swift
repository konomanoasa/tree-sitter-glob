import Foundation
import SwiftTreeSitter
import TreeSitterGlob
import XCTest

final class TreeSitterGlobTests: XCTestCase {
  func testFilterPatternHighlightsQuantifier() throws {
    try checkHighlights(
      Language(language: tree_sitter_filter_pattern()), source: "v2+",
      grammar: "filter_pattern", capture: "operator",
      ranges: [NSRange(location: 2, length: 1)])
  }

  func testMinimatchHighlightsCharacterSpecial() throws {
    try checkHighlights(
      Language(language: tree_sitter_minimatch()), source: "dist/**/*.js",
      grammar: "minimatch", capture: "character.special",
      ranges: [
        NSRange(location: 5, length: 2), NSRange(location: 8, length: 1),
      ])
  }

  func testPep639GlobHighlightsCharacterSpecial() throws {
    try checkHighlights(
      Language(language: tree_sitter_pep639_glob()), source: "LICENSE*",
      grammar: "pep639_glob", capture: "character.special",
      ranges: [NSRange(location: 7, length: 1)])
  }

  func testPyFnmatchHighlightsStringSpecialPath() throws {
    try checkHighlights(
      Language(language: tree_sitter_py_fnmatch()), source: "src/[/]",
      grammar: "py_fnmatch", capture: "string.special.path",
      ranges: [
        NSRange(location: 0, length: 4), NSRange(location: 5, length: 1),
      ])
  }

  func testPyGlobHighlightsOperator() throws {
    try checkHighlights(
      Language(language: tree_sitter_py_glob()), source: "../**/[!0-9].py",
      grammar: "py_glob", capture: "operator",
      ranges: [
        NSRange(location: 7, length: 1), NSRange(location: 9, length: 1),
      ])
  }

  func testRsGlobHighlightsStringSpecialPath() throws {
    try checkHighlights(
      Language(language: tree_sitter_rs_glob()), source: "crates/[?]",
      grammar: "rs_glob", capture: "string.special.path",
      ranges: [
        NSRange(location: 0, length: 6), NSRange(location: 8, length: 1),
      ])
  }

  func testRsGlobsetHighlightsPunctuationDelimiter() throws {
    try checkHighlights(
      Language(language: tree_sitter_rs_globset()), source: "*.{rs,toml}",
      grammar: "rs_globset", capture: "punctuation.delimiter",
      ranges: [NSRange(location: 5, length: 1)])
  }

  private func checkHighlights(
    _ language: Language, source: String, grammar: String, capture: String,
    ranges: [NSRange]
  ) throws {
    let parser = Parser()
    try parser.setLanguage(language)
    let tree = try XCTUnwrap(parser.parse(source))
    let root = try XCTUnwrap(tree.rootNode)
    XCTAssertEqual(root.nodeType, "pattern")
    XCTAssertFalse(root.hasError)
    XCTAssertEqual(root.range, NSRange(location: 0, length: source.utf16.count))

    let query = try Query(
      language: language, data: bundledHighlights(for: grammar))
    let highlights = query.execute(in: tree).resolve(
      with: .init(string: source)
    ).highlights()
    let matches = highlights.filter { $0.name == capture }.map(\.range)
    XCTAssertEqual(matches, ranges)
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
