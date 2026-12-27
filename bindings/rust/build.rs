use std::path::Path;

fn main() {
  let mut build = cc::Build::new();
  build.std("c17");
  if build.get_compiler().is_like_msvc() {
    build.flag("-utf-8");
  }

  let grammars = [
    ("filter_pattern/src", "tree-sitter-filter-pattern"),
    ("minimatch/src", "tree-sitter-minimatch"),
    ("pep639_glob/src", "tree-sitter-pep639-glob"),
    ("py_fnmatch/src", "tree-sitter-py-fnmatch"),
    ("py_glob/src", "tree-sitter-py-glob"),
    ("rs_glob/src", "tree-sitter-rs-glob"),
    ("rs_globset/src", "tree-sitter-rs-globset"),
  ];
  let headers = [
    "common/python/scanner.h",
    "common/rust/scanner.h",
    "common/scanner.h",
  ];
  for path in grammars
    .iter()
    .map(|&(directory, _)| directory)
    .chain(headers)
  {
    println!("cargo::rerun-if-changed={path}");
  }

  for (directory, library) in grammars {
    let directory = Path::new(directory);
    build
      .clone()
      .include(directory)
      .files([directory.join("parser.c"), directory.join("scanner.c")])
      .compile(library);
  }
}
