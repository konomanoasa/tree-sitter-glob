use konomanoasa_tree_sitter_glob as grammar;
use tree_sitter::{Parser, Query, QueryCursor, StreamingIterator};

#[test]
fn each_language_exports_its_parser_node_types_and_highlights() {
  for (name, language, nodes, highlights, source, capture_name, expected) in [
    (
      "minimatch",
      grammar::LANGUAGE_MINIMATCH,
      grammar::NODE_TYPES_MINIMATCH,
      grammar::HIGHLIGHTS_QUERY_MINIMATCH,
      "dist/**/*.js",
      "character.special",
      [("globstar", "**"), ("wildcard", "*")].as_slice(),
    ),
    (
      "pep639_glob",
      grammar::LANGUAGE_PEP639_GLOB,
      grammar::NODE_TYPES_PEP639_GLOB,
      grammar::HIGHLIGHTS_QUERY_PEP639_GLOB,
      "LICENSE*",
      "character.special",
      [("wildcard", "*")].as_slice(),
    ),
    (
      "picomatch",
      grammar::LANGUAGE_PICOMATCH,
      grammar::NODE_TYPES_PICOMATCH,
      grammar::HIGHLIGHTS_QUERY_PICOMATCH,
      "!(tmp)/**",
      "operator",
      [("extglob_open", "!(")].as_slice(),
    ),
    (
      "posix_fnmatch",
      grammar::LANGUAGE_POSIX_FNMATCH,
      grammar::NODE_TYPES_POSIX_FNMATCH,
      grammar::HIGHLIGHTS_QUERY_POSIX_FNMATCH,
      "[[:digit:][.ch.]]",
      "character.special",
      [("class_name", "digit"), ("collating_element", "ch")].as_slice(),
    ),
    (
      "posix_glob",
      grammar::LANGUAGE_POSIX_GLOB,
      grammar::NODE_TYPES_POSIX_GLOB,
      grammar::HIGHLIGHTS_QUERY_POSIX_GLOB,
      "src/[[:digit:]]",
      "character.special",
      [("class_name", "digit")].as_slice(),
    ),
    (
      "py_fnmatch",
      grammar::LANGUAGE_PY_FNMATCH,
      grammar::NODE_TYPES_PY_FNMATCH,
      grammar::HIGHLIGHTS_QUERY_PY_FNMATCH,
      "src/[/]",
      "string.special.path",
      [("literal", "src/"), ("set_character", "/")].as_slice(),
    ),
    (
      "py_glob",
      grammar::LANGUAGE_PY_GLOB,
      grammar::NODE_TYPES_PY_GLOB,
      grammar::HIGHLIGHTS_QUERY_PY_GLOB,
      "../**/[!0-9].py",
      "operator",
      [("set_negation", "!"), ("range_operator", "-")].as_slice(),
    ),
    (
      "rs_glob",
      grammar::LANGUAGE_RS_GLOB,
      grammar::NODE_TYPES_RS_GLOB,
      grammar::HIGHLIGHTS_QUERY_RS_GLOB,
      "crates/[?]",
      "string.special.path",
      [("literal", "crates"), ("set_character", "?")].as_slice(),
    ),
    (
      "rs_globset",
      grammar::LANGUAGE_RS_GLOBSET,
      grammar::NODE_TYPES_RS_GLOBSET,
      grammar::HIGHLIGHTS_QUERY_RS_GLOBSET,
      "*.{rs,toml}",
      "punctuation.delimiter",
      [("brace_separator", ",")].as_slice(),
    ),
    (
      "tsc_glob",
      grammar::LANGUAGE_TSC_GLOB,
      grammar::NODE_TYPES_TSC_GLOB,
      grammar::HIGHLIGHTS_QUERY_TSC_GLOB,
      "[id]?.ts",
      "string.special.path",
      [("literal", "[id]"), ("literal", ".ts")].as_slice(),
    ),
  ] {
    let language = language.into();
    let mut parser = Parser::new();
    parser.set_language(&language).unwrap();
    assert_eq!(language.name(), Some(name));
    let source = source.as_bytes();
    let tree = parser.parse(source, None).unwrap();
    let root = tree.root_node();
    assert_eq!(root.kind(), "pattern");
    assert!(!root.has_error());
    assert_eq!(root.byte_range(), 0..source.len());
    for (kind, _) in expected {
      assert!(nodes.contains(&format!("\"{kind}\"")));
    }
    let query = Query::new(&language, highlights).unwrap();
    let mut cursor = QueryCursor::new();
    let mut captures = cursor.captures(&query, root, source);
    let mut actual = Vec::new();
    while let Some((matched, index)) = captures.next() {
      let capture = matched.captures()[*index];
      if query.capture_names()[capture.index as usize] == capture_name {
        let node = capture.node;
        actual.push((node.kind(), node.utf8_text(source).unwrap()));
      }
    }
    assert_eq!(actual, expected);
  }
}
