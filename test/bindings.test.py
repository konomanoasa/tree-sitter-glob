import unittest
from importlib.resources import files
from types import CapsuleType

import tree_sitter_glob as grammar
from tree_sitter import Language, Parser, Query, QueryCursor


class BindingsTest(unittest.TestCase):
    def test_each_grammar_exports_its_parser_and_highlights(self):
        cases = [
            (
                "minimatch",
                grammar.language_minimatch,
                grammar.HIGHLIGHTS_QUERY_MINIMATCH,
                b"dist/**/*.js",
                "character.special",
                [("globstar", b"**"), ("wildcard", b"*")],
            ),
            (
                "pep639_glob",
                grammar.language_pep639_glob,
                grammar.HIGHLIGHTS_QUERY_PEP639_GLOB,
                b"LICENSE*",
                "character.special",
                [("wildcard", b"*")],
            ),
            (
                "picomatch",
                grammar.language_picomatch,
                grammar.HIGHLIGHTS_QUERY_PICOMATCH,
                b"!(tmp)/**",
                "operator",
                [("extglob_open", b"!(")],
            ),
            (
                "posix_fnmatch",
                grammar.language_posix_fnmatch,
                grammar.HIGHLIGHTS_QUERY_POSIX_FNMATCH,
                b"[[:digit:][.ch.]]",
                "character.special",
                [("class_name", b"digit"), ("collating_element", b"ch")],
            ),
            (
                "posix_glob",
                grammar.language_posix_glob,
                grammar.HIGHLIGHTS_QUERY_POSIX_GLOB,
                b"src/[[:digit:]]",
                "character.special",
                [("class_name", b"digit")],
            ),
            (
                "py_fnmatch",
                grammar.language_py_fnmatch,
                grammar.HIGHLIGHTS_QUERY_PY_FNMATCH,
                b"src/[/]",
                "string.special.path",
                [("literal", b"src/"), ("set_character", b"/")],
            ),
            (
                "py_glob",
                grammar.language_py_glob,
                grammar.HIGHLIGHTS_QUERY_PY_GLOB,
                b"../**/[!0-9].py",
                "operator",
                [("set_negation", b"!"), ("range_operator", b"-")],
            ),
            (
                "rs_glob",
                grammar.language_rs_glob,
                grammar.HIGHLIGHTS_QUERY_RS_GLOB,
                b"crates/[?]",
                "string.special.path",
                [("literal", b"crates"), ("set_character", b"?")],
            ),
            (
                "rs_globset",
                grammar.language_rs_globset,
                grammar.HIGHLIGHTS_QUERY_RS_GLOBSET,
                b"*.{rs,toml}",
                "punctuation.delimiter",
                [("brace_separator", b",")],
            ),
            (
                "tsc_glob",
                grammar.language_tsc_glob,
                grammar.HIGHLIGHTS_QUERY_TSC_GLOB,
                b"[id]?.ts",
                "string.special.path",
                [("literal", b"[id]"), ("literal", b".ts")],
            ),
        ]
        for name, capsule, highlights, source, capture, expected in cases:
            with self.subTest(language=name):
                value = capsule()
                self.assertIsInstance(value, CapsuleType)
                language = Language(value)
                self.assertEqual(language.name, name)
                root = Parser(language).parse(source).root_node
                self.assertEqual(root.type, "pattern")
                self.assertEqual(root.text, source)
                self.assertFalse(root.has_error)
                query = Query(language, highlights)
                nodes = QueryCursor(query).captures(root)[capture]
                self.assertEqual(
                    [
                        (node.type, node.text)
                        for node in sorted(nodes, key=lambda n: n.start_byte)
                    ],
                    expected,
                )

    def test_package_exposes_types_for_the_language_capsule(self):
        package = files(grammar)
        for name in ("binding.pyi", "py.typed"):
            with self.subTest(name=name):
                self.assertTrue(package.joinpath(name).is_file())


if __name__ == "__main__":
    unittest.main()
