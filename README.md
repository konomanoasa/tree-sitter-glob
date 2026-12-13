# tree-sitter-glob

[![CI](https://github.com/konomanoasa/tree-sitter-glob/actions/workflows/ci.yaml/badge.svg)](https://github.com/konomanoasa/tree-sitter-glob/actions/workflows/ci.yaml)
[![crates.io](https://img.shields.io/crates/v/konomanoasa-tree-sitter-glob)](https://crates.io/crates/konomanoasa-tree-sitter-glob)
[![npm](https://img.shields.io/npm/v/@konomanoasa/tree-sitter-glob)](https://www.npmjs.com/package/@konomanoasa/tree-sitter-glob)
[![PyPI](https://img.shields.io/pypi/v/konomanoasa-tree-sitter-glob)](https://pypi.org/project/konomanoasa-tree-sitter-glob/)

[Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammars for glob patterns in
`minimatch` 11.0.11, `picomatch` 4.0.7, POSIX.1-2024, Python 3.15,
Python packaging (PEP 639), Rust’s `glob` 0.3.4 and `globset` 0.4.22 crates,
and TypeScript’s TSConfig.

## Installation

```sh
npm install @konomanoasa/tree-sitter-glob
```

## Grammars

| Grammar ID      | Dialect                          |
| --------------- | -------------------------------- |
| `minimatch`     | npm `minimatch`                  |
| `pep639_glob`   | PyPA license file patterns       |
| `picomatch`     | npm `picomatch`                  |
| `posix_fnmatch` | POSIX `fnmatch()`                |
| `posix_glob`    | POSIX `glob()`                   |
| `py_fnmatch`    | Python `fnmatch`                 |
| `py_glob`       | Python `glob`                    |
| `rs_glob`       | Rust `glob::Pattern`             |
| `rs_globset`    | Rust `globset::Glob`             |
| `tsc_glob`      | TSConfig `include` and `exclude` |

## Development

```sh
npm ci
npm test
```

## Specifications

- [Cargo workspace members](https://doc.rust-lang.org/cargo/reference/workspaces.html#the-members-and-exclude-fields)
- [minimatch 11.0.11](https://github.com/isaacs/minimatch/blob/v11.0.11/README.md) and the [`${` exception in brace-expansion 5.0.13](https://github.com/juliangruber/brace-expansion/blob/v5.0.13/README.md#api)
- [picomatch 4.0.7](https://github.com/micromatch/picomatch/blob/4.0.7/README.md)
- [POSIX.1-2024 fnmatch()](https://pubs.opengroup.org/onlinepubs/9799919799/functions/fnmatch.html), [pattern matching notation](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_14_01), and [bracket expressions](https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/V1_chap09.html#tag_09_03_05)
- [POSIX.1-2024 glob()](https://pubs.opengroup.org/onlinepubs/9799919799/functions/glob.html) and [patterns used for filename expansion](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_14_03)
- [PyPA glob pattern syntax](https://packaging.python.org/en/latest/specifications/glob-patterns/#valid-glob-patterns)
- [PyPA license files](https://packaging.python.org/en/latest/specifications/pyproject-toml/#license-files)
- [Python 3.15 fnmatch patterns](https://docs.python.org/3.15/library/fnmatch.html)
- [Python 3.15 glob pathnames](https://docs.python.org/3.15/library/glob.html)
- [Rust glob 0.3.4 pattern syntax](https://docs.rs/glob/0.3.4/glob/struct.Pattern.html)
- [Rust globset 0.4.22 pattern syntax](https://docs.rs/globset/0.4.22/globset/#syntax)
- [TSConfig include](https://www.typescriptlang.org/tsconfig/#include) and [exclude](https://www.typescriptlang.org/tsconfig/#exclude)
- [TypeScript path normalization](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-4.html#faster-path-normalization)

## Licenses

- [MIT](LICENSE)
- [Unicode License V3](LICENSE-UNICODE) (Unicode data)
