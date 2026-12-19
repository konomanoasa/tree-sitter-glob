# tree-sitter-glob

[![CI](https://github.com/konomanoasa/tree-sitter-glob/actions/workflows/ci.yaml/badge.svg)](https://github.com/konomanoasa/tree-sitter-glob/actions/workflows/ci.yaml)
[![crates.io](https://img.shields.io/crates/v/konomanoasa-tree-sitter-glob)](https://crates.io/crates/konomanoasa-tree-sitter-glob)
[![npm](https://img.shields.io/npm/v/@konomanoasa/tree-sitter-glob)](https://www.npmjs.com/package/@konomanoasa/tree-sitter-glob)
[![PyPI](https://img.shields.io/pypi/v/konomanoasa-tree-sitter-glob)](https://pypi.org/project/konomanoasa-tree-sitter-glob/)

[Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammars for
glob patterns.

## Installation

```sh
npm install @konomanoasa/tree-sitter-glob
```

## Grammars

| Grammar ID      | Dialect                                          |
| --------------- | ------------------------------------------------ |
| `minimatch`     | npm `minimatch` 11.0.18                          |
| `pep639_glob`   | Python packaging license file patterns (PEP 639) |
| `picomatch`     | npm `picomatch` 4.0.7                            |
| `posix_fnmatch` | POSIX.1-2024 `fnmatch()`                         |
| `posix_glob`    | POSIX.1-2024 `glob()`                            |
| `py_fnmatch`    | Python 3.15.3 `fnmatch`                          |
| `py_glob`       | Python 3.15.3 `glob`                             |
| `rs_glob`       | Rust `glob` 0.3.4 (`glob::Pattern`)              |
| `rs_globset`    | Rust `globset` 0.4.22 (`globset::Glob`)          |

## Development

```sh
npm ci
npm test
```

## Specifications

- [minimatch 11.0.18](https://github.com/isaacs/minimatch/blob/v11.0.18/README.md)
- [brace-expansion 5.1.6 `${` exception](https://github.com/juliangruber/brace-expansion/blob/v5.1.6/README.md#api)
- [picomatch 4.0.7](https://github.com/micromatch/picomatch/blob/4.0.7/README.md)
- [POSIX.1-2024 fnmatch()](https://pubs.opengroup.org/onlinepubs/9799919799/functions/fnmatch.html)
- [POSIX.1-2024 glob()](https://pubs.opengroup.org/onlinepubs/9799919799/functions/glob.html)
- [POSIX.1-2024 pattern matching notation](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_14)
- [POSIX.1-2024 bracket expressions](https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/V1_chap09.html#tag_09_03_05)
- [POSIX.1-2024 regular expression lexical conventions](https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/V1_chap09.html#tag_09_05_01)
- [POSIX.1-2024 regular expression and bracket expression grammar](https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/V1_chap09.html#tag_09_05_02)
- [POSIX.1-2024 character class names](https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/V1_chap07.html#tag_07_03_01)
- [PyPA glob pattern syntax](https://packaging.python.org/en/latest/specifications/glob-patterns/#valid-glob-patterns)
- [Python 3.15 fnmatch patterns](https://docs.python.org/3.15/library/fnmatch.html)
- [Python 3.15 glob pathnames](https://docs.python.org/3.15/library/glob.html)
- [Rust glob 0.3.4 pattern syntax](https://docs.rs/glob/0.3.4/glob/struct.Pattern.html)
- [Rust globset 0.4.22 pattern syntax](https://docs.rs/globset/0.4.22/globset/#syntax)

## Licenses

- [MIT](LICENSE)
- [Unicode License V3](LICENSE-UNICODE) (Unicode data)
