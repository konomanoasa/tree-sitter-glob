use konomanoasa_tree_sitter_glob as grammar;
use tree_sitter::{Language, Parser, Query, QueryCursor, StreamingIterator};

fn assert_binding(
  name: &str,
  language: Language,
  node_types: &str,
  highlights: &str,
  source: &str,
  capture_name: &str,
  expected: &[(&str, &str)],
) {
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
    assert!(node_types.contains(&format!("\"{kind}\"")));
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

#[test]
fn minimatch_parses_and_highlights_a_pattern() {
  assert_binding(
    "minimatch",
    grammar::LANGUAGE_MINIMATCH.into(),
    grammar::NODE_TYPES_MINIMATCH,
    grammar::HIGHLIGHTS_QUERY_MINIMATCH,
    "dist/**/*.js",
    "character.special",
    &[("globstar", "**"), ("wildcard", "*")],
  );
}

#[test]
fn pep639_glob_parses_and_highlights_a_pattern() {
  assert_binding(
    "pep639_glob",
    grammar::LANGUAGE_PEP639_GLOB.into(),
    grammar::NODE_TYPES_PEP639_GLOB,
    grammar::HIGHLIGHTS_QUERY_PEP639_GLOB,
    "LICENSE*",
    "character.special",
    &[("wildcard", "*")],
  );
}

#[test]
fn picomatch_parses_and_highlights_a_pattern() {
  assert_binding(
    "picomatch",
    grammar::LANGUAGE_PICOMATCH.into(),
    grammar::NODE_TYPES_PICOMATCH,
    grammar::HIGHLIGHTS_QUERY_PICOMATCH,
    "!(tmp)/**",
    "operator",
    &[("extglob_operator", "!")],
  );
}

#[test]
fn posix_fnmatch_parses_and_highlights_a_pattern() {
  assert_binding(
    "posix_fnmatch",
    grammar::LANGUAGE_POSIX_FNMATCH.into(),
    grammar::NODE_TYPES_POSIX_FNMATCH,
    grammar::HIGHLIGHTS_QUERY_POSIX_FNMATCH,
    "[[:digit:][.ch.]]",
    "character.special",
    &[("class_name", "digit"), ("collating_element", "ch")],
  );
}

#[test]
fn posix_glob_parses_and_highlights_a_pattern() {
  assert_binding(
    "posix_glob",
    grammar::LANGUAGE_POSIX_GLOB.into(),
    grammar::NODE_TYPES_POSIX_GLOB,
    grammar::HIGHLIGHTS_QUERY_POSIX_GLOB,
    "src/[[:digit:]]",
    "character.special",
    &[("class_name", "digit")],
  );
}

#[test]
fn py_fnmatch_parses_and_highlights_a_pattern() {
  assert_binding(
    "py_fnmatch",
    grammar::LANGUAGE_PY_FNMATCH.into(),
    grammar::NODE_TYPES_PY_FNMATCH,
    grammar::HIGHLIGHTS_QUERY_PY_FNMATCH,
    "src/[/]",
    "string.special.path",
    &[("literal", "src/"), ("set_character", "/")],
  );
}

#[test]
fn py_glob_parses_and_highlights_a_pattern() {
  assert_binding(
    "py_glob",
    grammar::LANGUAGE_PY_GLOB.into(),
    grammar::NODE_TYPES_PY_GLOB,
    grammar::HIGHLIGHTS_QUERY_PY_GLOB,
    "../**/[!0-9].py",
    "operator",
    &[("set_negation", "!"), ("range_operator", "-")],
  );
}

#[test]
fn rs_glob_parses_and_highlights_a_pattern() {
  assert_binding(
    "rs_glob",
    grammar::LANGUAGE_RS_GLOB.into(),
    grammar::NODE_TYPES_RS_GLOB,
    grammar::HIGHLIGHTS_QUERY_RS_GLOB,
    "crates/[?]",
    "string.special.path",
    &[("literal", "crates"), ("set_character", "?")],
  );
}

#[test]
fn rs_globset_parses_and_highlights_a_pattern() {
  assert_binding(
    "rs_globset",
    grammar::LANGUAGE_RS_GLOBSET.into(),
    grammar::NODE_TYPES_RS_GLOBSET,
    grammar::HIGHLIGHTS_QUERY_RS_GLOBSET,
    "*.{rs,toml}",
    "punctuation.delimiter",
    &[("brace_separator", ",")],
  );
}
