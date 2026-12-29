use tree_sitter_language::LanguageFn;

unsafe extern "C" {
  fn tree_sitter_filter_pattern() -> *const ();
  fn tree_sitter_minimatch() -> *const ();
  fn tree_sitter_pep639_glob() -> *const ();
  fn tree_sitter_py_fnmatch() -> *const ();
  fn tree_sitter_py_glob() -> *const ();
  fn tree_sitter_rs_glob() -> *const ();
  fn tree_sitter_rs_globset() -> *const ();
}

pub const LANGUAGE_FILTER_PATTERN: LanguageFn =
  unsafe { LanguageFn::from_raw(tree_sitter_filter_pattern) };
pub const NODE_TYPES_FILTER_PATTERN: &str =
  include_str!("../../filter_pattern/src/node-types.json");
pub const HIGHLIGHTS_QUERY_FILTER_PATTERN: &str =
  include_str!("../../filter_pattern/queries/highlights.scm");

pub const LANGUAGE_MINIMATCH: LanguageFn =
  unsafe { LanguageFn::from_raw(tree_sitter_minimatch) };
pub const NODE_TYPES_MINIMATCH: &str =
  include_str!("../../minimatch/src/node-types.json");
pub const HIGHLIGHTS_QUERY_MINIMATCH: &str =
  include_str!("../../minimatch/queries/highlights.scm");

pub const LANGUAGE_PEP639_GLOB: LanguageFn =
  unsafe { LanguageFn::from_raw(tree_sitter_pep639_glob) };
pub const NODE_TYPES_PEP639_GLOB: &str =
  include_str!("../../pep639_glob/src/node-types.json");
pub const HIGHLIGHTS_QUERY_PEP639_GLOB: &str =
  include_str!("../../pep639_glob/queries/highlights.scm");

pub const LANGUAGE_PY_FNMATCH: LanguageFn =
  unsafe { LanguageFn::from_raw(tree_sitter_py_fnmatch) };
pub const NODE_TYPES_PY_FNMATCH: &str =
  include_str!("../../py_fnmatch/src/node-types.json");
pub const HIGHLIGHTS_QUERY_PY_FNMATCH: &str =
  include_str!("../../py_fnmatch/queries/highlights.scm");

pub const LANGUAGE_PY_GLOB: LanguageFn =
  unsafe { LanguageFn::from_raw(tree_sitter_py_glob) };
pub const NODE_TYPES_PY_GLOB: &str =
  include_str!("../../py_glob/src/node-types.json");
pub const HIGHLIGHTS_QUERY_PY_GLOB: &str =
  include_str!("../../py_glob/queries/highlights.scm");

pub const LANGUAGE_RS_GLOB: LanguageFn =
  unsafe { LanguageFn::from_raw(tree_sitter_rs_glob) };
pub const NODE_TYPES_RS_GLOB: &str =
  include_str!("../../rs_glob/src/node-types.json");
pub const HIGHLIGHTS_QUERY_RS_GLOB: &str =
  include_str!("../../rs_glob/queries/highlights.scm");

pub const LANGUAGE_RS_GLOBSET: LanguageFn =
  unsafe { LanguageFn::from_raw(tree_sitter_rs_globset) };
pub const NODE_TYPES_RS_GLOBSET: &str =
  include_str!("../../rs_globset/src/node-types.json");
pub const HIGHLIGHTS_QUERY_RS_GLOBSET: &str =
  include_str!("../../rs_globset/queries/highlights.scm");
