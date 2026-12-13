use tree_sitter_language::LanguageFn;

unsafe extern "C" {
  fn tree_sitter_minimatch() -> *const ();
  fn tree_sitter_pep639_glob() -> *const ();
  fn tree_sitter_picomatch() -> *const ();
  fn tree_sitter_posix_fnmatch() -> *const ();
  fn tree_sitter_posix_glob() -> *const ();
  fn tree_sitter_py_fnmatch() -> *const ();
  fn tree_sitter_py_glob() -> *const ();
  fn tree_sitter_rs_glob() -> *const ();
  fn tree_sitter_rs_globset() -> *const ();
  fn tree_sitter_tsc_glob() -> *const ();
}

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

pub const LANGUAGE_PICOMATCH: LanguageFn =
  unsafe { LanguageFn::from_raw(tree_sitter_picomatch) };
pub const NODE_TYPES_PICOMATCH: &str =
  include_str!("../../picomatch/src/node-types.json");
pub const HIGHLIGHTS_QUERY_PICOMATCH: &str =
  include_str!("../../picomatch/queries/highlights.scm");

pub const LANGUAGE_POSIX_FNMATCH: LanguageFn =
  unsafe { LanguageFn::from_raw(tree_sitter_posix_fnmatch) };
pub const NODE_TYPES_POSIX_FNMATCH: &str =
  include_str!("../../posix_fnmatch/src/node-types.json");
pub const HIGHLIGHTS_QUERY_POSIX_FNMATCH: &str =
  include_str!("../../posix_fnmatch/queries/highlights.scm");

pub const LANGUAGE_POSIX_GLOB: LanguageFn =
  unsafe { LanguageFn::from_raw(tree_sitter_posix_glob) };
pub const NODE_TYPES_POSIX_GLOB: &str =
  include_str!("../../posix_glob/src/node-types.json");
pub const HIGHLIGHTS_QUERY_POSIX_GLOB: &str =
  include_str!("../../posix_glob/queries/highlights.scm");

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

pub const LANGUAGE_TSC_GLOB: LanguageFn =
  unsafe { LanguageFn::from_raw(tree_sitter_tsc_glob) };
pub const NODE_TYPES_TSC_GLOB: &str =
  include_str!("../../tsc_glob/src/node-types.json");
pub const HIGHLIGHTS_QUERY_TSC_GLOB: &str =
  include_str!("../../tsc_glob/queries/highlights.scm");
