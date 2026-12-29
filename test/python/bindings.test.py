import unittest
from importlib.resources import files
from types import CapsuleType

import tree_sitter_glob as grammar
from tree_sitter import Language, Parser, Query, QueryCursor


class BindingsTest(unittest.TestCase):
    def test_parse_empty_input_and_run_highlights(self):
        for name, factory, highlights in [
            (
                "filter_pattern",
                grammar.language_filter_pattern,
                grammar.HIGHLIGHTS_QUERY_FILTER_PATTERN,
            ),
            (
                "minimatch",
                grammar.language_minimatch,
                grammar.HIGHLIGHTS_QUERY_MINIMATCH,
            ),
            (
                "pep639_glob",
                grammar.language_pep639_glob,
                grammar.HIGHLIGHTS_QUERY_PEP639_GLOB,
            ),
            (
                "py_fnmatch",
                grammar.language_py_fnmatch,
                grammar.HIGHLIGHTS_QUERY_PY_FNMATCH,
            ),
            (
                "py_glob",
                grammar.language_py_glob,
                grammar.HIGHLIGHTS_QUERY_PY_GLOB,
            ),
            (
                "rs_glob",
                grammar.language_rs_glob,
                grammar.HIGHLIGHTS_QUERY_RS_GLOB,
            ),
            (
                "rs_globset",
                grammar.language_rs_globset,
                grammar.HIGHLIGHTS_QUERY_RS_GLOBSET,
            ),
        ]:
            with self.subTest(name=name):
                capsule = factory()
                self.assertIsInstance(capsule, CapsuleType)
                language = Language(capsule)
                self.assertEqual(language.name, name)
                root = Parser(language).parse(b"").root_node
                self.assertIsNotNone(root)
                query = Query(language, highlights)
                QueryCursor(query).captures(root)

    def test_package_contains_python_type_files(self):
        package = files(grammar)
        for filename in ("binding.pyi", "py.typed"):
            with self.subTest(filename=filename):
                self.assertTrue(package.joinpath(filename).is_file())


if __name__ == "__main__":
    unittest.main()
