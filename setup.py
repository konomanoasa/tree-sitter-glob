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
                "filter_pattern/src/parser.c",
                "filter_pattern/src/scanner.c",
                "minimatch/src/parser.c",
                "minimatch/src/scanner.c",
                "pep639_glob/src/parser.c",
                "pep639_glob/src/scanner.c",
                "py_fnmatch/src/parser.c",
                "py_fnmatch/src/scanner.c",
                "py_glob/src/parser.c",
                "py_glob/src/scanner.c",
                "rs_glob/src/parser.c",
                "rs_glob/src/scanner.c",
                "rs_globset/src/parser.c",
                "rs_globset/src/scanner.c",
            ],
            include_dirs=[
                "filter_pattern/src",
                "minimatch/src",
                "pep639_glob/src",
                "py_fnmatch/src",
                "py_glob/src",
                "rs_glob/src",
                "rs_globset/src",
            ],
            depends=[
                "common/python/scanner.h",
                "common/rust/scanner.h",
                "common/scanner.h",
                "filter_pattern/src/tokens.h",
                "filter_pattern/src/tree_sitter/parser.h",
                "minimatch/src/tokens.h",
                "minimatch/src/tree_sitter/alloc.h",
                "minimatch/src/tree_sitter/parser.h",
                "pep639_glob/src/tokens.h",
                "pep639_glob/src/tree_sitter/parser.h",
                "py_fnmatch/src/tokens.h",
                "py_fnmatch/src/tree_sitter/parser.h",
                "py_glob/src/tokens.h",
                "py_glob/src/tree_sitter/parser.h",
                "rs_glob/src/tokens.h",
                "rs_glob/src/tree_sitter/parser.h",
                "rs_globset/src/tokens.h",
                "rs_globset/src/tree_sitter/parser.h",
            ],
            extra_compile_args=["/std:c17", "/utf-8"]
            if sys.platform == "win32"
            else ["-std=c17"],
        )
    ],
)
