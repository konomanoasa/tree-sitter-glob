import sys
from pathlib import Path

from setuptools import Extension, setup

Path("dist/metadata").mkdir(parents=True, exist_ok=True)

setup(
    options={
        "build": {"build_base": "dist/build"},
        "egg_info": {"egg_base": "dist/metadata"},
    },
    ext_modules=[
        Extension(
            "tree_sitter_glob.binding",
            sources=[
                "bindings/python/binding.c",
                "minimatch/src/parser.c",
                "minimatch/src/scanner.c",
                "pep639_glob/src/parser.c",
                "pep639_glob/src/scanner.c",
                "picomatch/src/parser.c",
                "picomatch/src/scanner.c",
                "posix_fnmatch/src/parser.c",
                "posix_fnmatch/src/scanner.c",
                "posix_glob/src/parser.c",
                "posix_glob/src/scanner.c",
                "py_fnmatch/src/parser.c",
                "py_fnmatch/src/scanner.c",
                "py_glob/src/parser.c",
                "py_glob/src/scanner.c",
                "rs_glob/src/parser.c",
                "rs_glob/src/scanner.c",
                "rs_globset/src/parser.c",
                "rs_globset/src/scanner.c",
                "tsc_glob/src/parser.c",
                "tsc_glob/src/scanner.c",
            ],
            include_dirs=[
                "minimatch/src",
                "pep639_glob/src",
                "picomatch/src",
                "posix_fnmatch/src",
                "posix_glob/src",
                "py_fnmatch/src",
                "py_glob/src",
                "rs_glob/src",
                "rs_globset/src",
                "tsc_glob/src",
            ],
            depends=[
                "common/posix/scanner.h",
                "common/python/scanner.h",
                "common/rust/scanner.h",
                "minimatch/src/tokens.h",
                "minimatch/src/tree_sitter/alloc.h",
                "minimatch/src/tree_sitter/parser.h",
                "pep639_glob/src/tokens.h",
                "pep639_glob/src/tree_sitter/parser.h",
                "picomatch/src/tokens.h",
                "picomatch/src/tree_sitter/alloc.h",
                "picomatch/src/tree_sitter/parser.h",
                "posix_fnmatch/src/tokens.h",
                "posix_fnmatch/src/tree_sitter/alloc.h",
                "posix_fnmatch/src/tree_sitter/parser.h",
                "posix_glob/src/tokens.h",
                "posix_glob/src/tree_sitter/alloc.h",
                "posix_glob/src/tree_sitter/parser.h",
                "py_fnmatch/src/tokens.h",
                "py_fnmatch/src/tree_sitter/parser.h",
                "py_glob/src/tokens.h",
                "py_glob/src/tree_sitter/parser.h",
                "rs_glob/src/tokens.h",
                "rs_glob/src/tree_sitter/parser.h",
                "rs_globset/src/tokens.h",
                "rs_globset/src/tree_sitter/parser.h",
                "tsc_glob/src/tokens.h",
                "tsc_glob/src/tree_sitter/parser.h",
            ],
            extra_compile_args=["/std:c17", "/utf-8"]
            if sys.platform == "win32"
            else ["-std=c17"],
        )
    ],
)
