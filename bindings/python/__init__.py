from importlib.resources import files

from .binding import (
    language_filter_pattern,
    language_minimatch,
    language_pep639_glob,
    language_py_fnmatch,
    language_py_glob,
    language_rs_glob,
    language_rs_globset,
)

_queries = files(__package__).joinpath("queries")
HIGHLIGHTS_QUERY_FILTER_PATTERN: str = _queries.joinpath(
    "filter_pattern/highlights.scm"
).read_text("utf-8")
HIGHLIGHTS_QUERY_MINIMATCH: str = _queries.joinpath(
    "minimatch/highlights.scm"
).read_text("utf-8")
HIGHLIGHTS_QUERY_PEP639_GLOB: str = _queries.joinpath(
    "pep639_glob/highlights.scm"
).read_text("utf-8")
HIGHLIGHTS_QUERY_PY_FNMATCH: str = _queries.joinpath(
    "py_fnmatch/highlights.scm"
).read_text("utf-8")
HIGHLIGHTS_QUERY_PY_GLOB: str = _queries.joinpath(
    "py_glob/highlights.scm"
).read_text("utf-8")
HIGHLIGHTS_QUERY_RS_GLOB: str = _queries.joinpath(
    "rs_glob/highlights.scm"
).read_text("utf-8")
HIGHLIGHTS_QUERY_RS_GLOBSET: str = _queries.joinpath(
    "rs_globset/highlights.scm"
).read_text("utf-8")

__all__ = [
    "HIGHLIGHTS_QUERY_FILTER_PATTERN",
    "HIGHLIGHTS_QUERY_MINIMATCH",
    "HIGHLIGHTS_QUERY_PEP639_GLOB",
    "HIGHLIGHTS_QUERY_PY_FNMATCH",
    "HIGHLIGHTS_QUERY_PY_GLOB",
    "HIGHLIGHTS_QUERY_RS_GLOB",
    "HIGHLIGHTS_QUERY_RS_GLOBSET",
    "language_filter_pattern",
    "language_minimatch",
    "language_pep639_glob",
    "language_py_fnmatch",
    "language_py_glob",
    "language_rs_glob",
    "language_rs_globset",
]
