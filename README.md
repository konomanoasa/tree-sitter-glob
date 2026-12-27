# tree-sitter-glob

[![CI](https://github.com/konomanoasa/tree-sitter-glob/actions/workflows/ci.yaml/badge.svg)](https://github.com/konomanoasa/tree-sitter-glob/actions/workflows/ci.yaml)
[![crates.io](https://img.shields.io/crates/v/konomanoasa-tree-sitter-glob?color=ea7233)](https://crates.io/crates/konomanoasa-tree-sitter-glob)
[![npm](https://img.shields.io/npm/v/@konomanoasa/tree-sitter-glob?color=ea7233)](https://www.npmjs.com/package/@konomanoasa/tree-sitter-glob)
[![pkg.go.dev](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fpkg.go.dev%2Fv1%2Fmodule%2Fgithub.com%2Fkonomanoasa%2Ftree-sitter-glob&query=%24.version&label=pkg.go.dev&color=ea7233)](https://pkg.go.dev/github.com/konomanoasa/tree-sitter-glob/bindings/go)
[![PyPI](https://img.shields.io/pypi/v/konomanoasa-tree-sitter-glob?color=ea7233)](https://pypi.org/project/konomanoasa-tree-sitter-glob/)
[![Swift Package Index](https://img.shields.io/github/v/tag/konomanoasa/tree-sitter-glob?sort=semver&label=swift%20package%20index&color=ea7233)](https://swiftpackageindex.com/konomanoasa/tree-sitter-glob)

[Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammars for
glob patterns.

## Installation

```sh
npm install @konomanoasa/tree-sitter-glob
```

## Grammars

| Grammar ID       | Dialect                       |
| ---------------- | ----------------------------- |
| `filter_pattern` | GitHub Actions filter pattern |
| `minimatch`      | npm `minimatch`               |
| `pep639_glob`    | PyPA glob                     |
| `py_fnmatch`     | Python `fnmatch` module       |
| `py_glob`        | Python `glob` module          |
| `rs_glob`        | Rust `glob` crate             |
| `rs_globset`     | Rust `globset` crate          |

## Development

```sh
npm ci
npm test
```

## Specifications

- [GitHub Actions filter patterns](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#filter-pattern-cheat-sheet)
- [GitHub Actions workflow name filters](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onworkflow_runworkflows)
- [minimatch 11.0.19](https://github.com/isaacs/minimatch/blob/v11.0.19/README.md)
- [brace-expansion 5.1.6 API](https://github.com/juliangruber/brace-expansion/blob/v5.1.6/README.md#api)
- [PyPA glob pattern syntax](https://packaging.python.org/en/latest/specifications/glob-patterns/#valid-glob-patterns)
- [Python 3.15.3 fnmatch patterns](https://docs.python.org/release/3.15.3/library/fnmatch.html)
- [Python 3.15.3 glob pathnames](https://docs.python.org/release/3.15.3/library/glob.html)
- [Rust glob 0.3.4 pattern syntax](https://docs.rs/glob/0.3.4/glob/struct.Pattern.html)
- [Rust globset 0.4.22 pattern syntax](https://docs.rs/globset/0.4.22/globset/#syntax)

## Licenses

- [MIT](LICENSE)
- [Unicode License V3](LICENSE-UNICODE)
