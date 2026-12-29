use konomanoasa_tree_sitter_glob as grammar;
use tree_sitter::{Language, Parser, Query, QueryCursor, StreamingIterator};

fn check_language(
  name: &str,
  language: Language,
  node_types: &str,
  highlights: &str,
) {
  let mut parser = Parser::new();
  parser.set_language(&language).unwrap();
  assert_eq!(language.name(), Some(name));
  let tree = parser.parse("", None).unwrap();
  let root = tree.root_node();
  assert!(!node_types.trim().is_empty());

  let query = Query::new(&language, highlights).unwrap();
  let mut cursor = QueryCursor::new();
  let mut matches = cursor.matches(&query, root, b"".as_slice());
  while matches.next().is_some() {}
}

#[test]
fn filter_pattern_parses_empty_input_and_runs_highlights() {
  check_language(
    "filter_pattern",
    grammar::LANGUAGE_FILTER_PATTERN.into(),
    grammar::NODE_TYPES_FILTER_PATTERN,
    grammar::HIGHLIGHTS_QUERY_FILTER_PATTERN,
  );
}

#[test]
fn minimatch_parses_empty_input_and_runs_highlights() {
  check_language(
    "minimatch",
    grammar::LANGUAGE_MINIMATCH.into(),
    grammar::NODE_TYPES_MINIMATCH,
    grammar::HIGHLIGHTS_QUERY_MINIMATCH,
  );
}

#[test]
fn pep639_glob_parses_empty_input_and_runs_highlights() {
  check_language(
    "pep639_glob",
    grammar::LANGUAGE_PEP639_GLOB.into(),
    grammar::NODE_TYPES_PEP639_GLOB,
    grammar::HIGHLIGHTS_QUERY_PEP639_GLOB,
  );
}

#[test]
fn py_fnmatch_parses_empty_input_and_runs_highlights() {
  check_language(
    "py_fnmatch",
    grammar::LANGUAGE_PY_FNMATCH.into(),
    grammar::NODE_TYPES_PY_FNMATCH,
    grammar::HIGHLIGHTS_QUERY_PY_FNMATCH,
  );
}

#[test]
fn py_glob_parses_empty_input_and_runs_highlights() {
  check_language(
    "py_glob",
    grammar::LANGUAGE_PY_GLOB.into(),
    grammar::NODE_TYPES_PY_GLOB,
    grammar::HIGHLIGHTS_QUERY_PY_GLOB,
  );
}

#[test]
fn rs_glob_parses_empty_input_and_runs_highlights() {
  check_language(
    "rs_glob",
    grammar::LANGUAGE_RS_GLOB.into(),
    grammar::NODE_TYPES_RS_GLOB,
    grammar::HIGHLIGHTS_QUERY_RS_GLOB,
  );
}

#[test]
fn rs_globset_parses_empty_input_and_runs_highlights() {
  check_language(
    "rs_globset",
    grammar::LANGUAGE_RS_GLOBSET.into(),
    grammar::NODE_TYPES_RS_GLOBSET,
    grammar::HIGHLIGHTS_QUERY_RS_GLOBSET,
  );
}
