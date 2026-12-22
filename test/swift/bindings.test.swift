import Foundation
import SwiftTreeSitter
import TreeSitterGlob
import XCTest

final class TreeSitterGlobTests: XCTestCase {
  func testMinimatchHighlightsCharacterSpecial() throws {
    try checkHighlights(
      Language(language: tree_sitter_minimatch()), source: "dist/**/*.js",
      resources: "TreeSitterMinimatchParser", capture: "character.special",
      ranges: [
        NSRange(location: 5, length: 2), NSRange(location: 8, length: 1),
      ])
  }

  func testPep639GlobHighlightsCharacterSpecial() throws {
    try checkHighlights(
      Language(language: tree_sitter_pep639_glob()), source: "LICENSE*",
      resources: "TreeSitterPep639GlobParser", capture: "character.special",
      ranges: [NSRange(location: 7, length: 1)])
  }

  func testPicomatchHighlightsOperator() throws {
    try checkHighlights(
      Language(language: tree_sitter_picomatch()), source: "!(tmp)/**",
      resources: "TreeSitterPicomatchParser", capture: "operator",
      ranges: [NSRange(location: 0, length: 1)])
  }

  func testPosixFnmatchHighlightsCharacterSpecial() throws {
    try checkHighlights(
      Language(language: tree_sitter_posix_fnmatch()),
      source: "[[:digit:][.ch.]]", resources: "TreeSitterPosixFnmatchParser",
      capture: "character.special",
      ranges: [
        NSRange(location: 3, length: 5), NSRange(location: 12, length: 2),
      ])
  }

  func testPosixGlobHighlightsCharacterSpecial() throws {
    try checkHighlights(
      Language(language: tree_sitter_posix_glob()), source: "src/[[:digit:]]",
      resources: "TreeSitterPosixGlobParser", capture: "character.special",
      ranges: [NSRange(location: 7, length: 5)])
  }

  func testPyFnmatchHighlightsStringSpecialPath() throws {
    try checkHighlights(
      Language(language: tree_sitter_py_fnmatch()), source: "src/[/]",
      resources: "TreeSitterPyFnmatchParser", capture: "string.special.path",
      ranges: [
        NSRange(location: 0, length: 4), NSRange(location: 5, length: 1),
      ])
  }

  func testPyGlobHighlightsOperator() throws {
    try checkHighlights(
      Language(language: tree_sitter_py_glob()), source: "../**/[!0-9].py",
      resources: "TreeSitterPyGlobParser", capture: "operator",
      ranges: [
        NSRange(location: 7, length: 1), NSRange(location: 9, length: 1),
      ])
  }

  func testRsGlobHighlightsStringSpecialPath() throws {
    try checkHighlights(
      Language(language: tree_sitter_rs_glob()), source: "crates/[?]",
      resources: "TreeSitterRsGlobParser", capture: "string.special.path",
      ranges: [
        NSRange(location: 0, length: 6), NSRange(location: 8, length: 1),
      ])
  }

  func testRsGlobsetHighlightsPunctuationDelimiter() throws {
    try checkHighlights(
      Language(language: tree_sitter_rs_globset()), source: "*.{rs,toml}",
      resources: "TreeSitterRsGlobsetParser", capture: "punctuation.delimiter",
      ranges: [NSRange(location: 5, length: 1)])
  }

  private func checkHighlights(
    _ language: Language, source: String, resources: String, capture: String,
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
      language: language, data: bundledHighlights(for: resources))
    let highlights = query.execute(in: tree).resolve(
      with: .init(string: source)
    ).highlights()
    let matches = highlights.filter { $0.name == capture }.map(\.range)
    XCTAssertEqual(matches, ranges)
  }

  private func bundledHighlights(for target: String) throws -> Data {
    #if os(macOS)
      let runner = Bundle(for: Self.self).bundleURL
    #else
      let runner = URL(fileURLWithPath: CommandLine.arguments[0])
        .resolvingSymlinksInPath()
    #endif
    let products = runner.deletingLastPathComponent()
    let entries = try FileManager.default.contentsOfDirectory(
      at: products, includingPropertiesForKeys: nil)
    let resources = try XCTUnwrap(
      entries.first {
        $0.deletingPathExtension().lastPathComponent.hasSuffix("_\(target)")
      },
      "Missing \(target) resources in \(products.path)")
    let root = Bundle(url: resources)?.resourceURL ?? resources
    return try Data(
      contentsOf: root.appendingPathComponent("queries/highlights.scm"))
  }
}
