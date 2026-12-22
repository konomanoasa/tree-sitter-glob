package tree_sitter_glob

// #cgo CFLAGS: -std=c17 -I${SRCDIR}/../../minimatch/src
// #include "../c/tree_sitter/tree-sitter-glob.h"
import "C"

import "unsafe"

func LanguageMinimatch() unsafe.Pointer {
	return unsafe.Pointer(C.tree_sitter_minimatch())
}

func LanguagePep639Glob() unsafe.Pointer {
	return unsafe.Pointer(C.tree_sitter_pep639_glob())
}

func LanguagePicomatch() unsafe.Pointer {
	return unsafe.Pointer(C.tree_sitter_picomatch())
}

func LanguagePosixFnmatch() unsafe.Pointer {
	return unsafe.Pointer(C.tree_sitter_posix_fnmatch())
}

func LanguagePosixGlob() unsafe.Pointer {
	return unsafe.Pointer(C.tree_sitter_posix_glob())
}

func LanguagePyFnmatch() unsafe.Pointer {
	return unsafe.Pointer(C.tree_sitter_py_fnmatch())
}

func LanguagePyGlob() unsafe.Pointer {
	return unsafe.Pointer(C.tree_sitter_py_glob())
}

func LanguageRsGlob() unsafe.Pointer {
	return unsafe.Pointer(C.tree_sitter_rs_glob())
}

func LanguageRsGlobset() unsafe.Pointer {
	return unsafe.Pointer(C.tree_sitter_rs_globset())
}
