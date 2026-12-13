from importlib.resources import files

from .binding import (
    language_minimatch,
    language_pep639_glob,
    language_picomatch,
    language_posix_fnmatch,
    language_posix_glob,
    language_py_fnmatch,
    language_py_glob,
    language_rs_glob,
    language_rs_globset,
    language_tsc_glob,
)

HIGHLIGHTS_QUERY_MINIMATCH: str = (
    files(__package__)
    .joinpath("queries_minimatch/highlights.scm")
    .read_text("utf-8")
)
HIGHLIGHTS_QUERY_PEP639_GLOB: str = (
    files(__package__)
    .joinpath("queries_pep639_glob/highlights.scm")
    .read_text("utf-8")
)
HIGHLIGHTS_QUERY_PICOMATCH: str = (
    files(__package__)
    .joinpath("queries_picomatch/highlights.scm")
    .read_text("utf-8")
)
HIGHLIGHTS_QUERY_POSIX_FNMATCH: str = (
    files(__package__)
    .joinpath("queries_posix_fnmatch/highlights.scm")
    .read_text("utf-8")
)
HIGHLIGHTS_QUERY_POSIX_GLOB: str = (
    files(__package__)
    .joinpath("queries_posix_glob/highlights.scm")
    .read_text("utf-8")
)
HIGHLIGHTS_QUERY_PY_FNMATCH: str = (
    files(__package__)
    .joinpath("queries_py_fnmatch/highlights.scm")
    .read_text("utf-8")
)
HIGHLIGHTS_QUERY_PY_GLOB: str = (
    files(__package__)
    .joinpath("queries_py_glob/highlights.scm")
    .read_text("utf-8")
)
HIGHLIGHTS_QUERY_RS_GLOB: str = (
    files(__package__)
    .joinpath("queries_rs_glob/highlights.scm")
    .read_text("utf-8")
)
HIGHLIGHTS_QUERY_RS_GLOBSET: str = (
    files(__package__)
    .joinpath("queries_rs_globset/highlights.scm")
    .read_text("utf-8")
)
HIGHLIGHTS_QUERY_TSC_GLOB: str = (
    files(__package__)
    .joinpath("queries_tsc_glob/highlights.scm")
    .read_text("utf-8")
)

__all__ = [
    "HIGHLIGHTS_QUERY_MINIMATCH",
    "HIGHLIGHTS_QUERY_PEP639_GLOB",
    "HIGHLIGHTS_QUERY_PICOMATCH",
    "HIGHLIGHTS_QUERY_POSIX_FNMATCH",
    "HIGHLIGHTS_QUERY_POSIX_GLOB",
    "HIGHLIGHTS_QUERY_PY_FNMATCH",
    "HIGHLIGHTS_QUERY_PY_GLOB",
    "HIGHLIGHTS_QUERY_RS_GLOB",
    "HIGHLIGHTS_QUERY_RS_GLOBSET",
    "HIGHLIGHTS_QUERY_TSC_GLOB",
    "language_minimatch",
    "language_pep639_glob",
    "language_picomatch",
    "language_posix_fnmatch",
    "language_posix_glob",
    "language_py_fnmatch",
    "language_py_glob",
    "language_rs_glob",
    "language_rs_globset",
    "language_tsc_glob",
]
