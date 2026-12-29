package tree_sitter_glob_test

import (
	"testing"

	grammar "github.com/konomanoasa/tree-sitter-glob/bindings/go"
	sitter "github.com/tree-sitter/go-tree-sitter"
)

func TestParseEmptyInput(t *testing.T) {
	for _, tc := range []struct {
		name     string
		language *sitter.Language
	}{
		{"filter_pattern", sitter.NewLanguage(grammar.LanguageFilterPattern())},
		{"minimatch", sitter.NewLanguage(grammar.LanguageMinimatch())},
		{"pep639_glob", sitter.NewLanguage(grammar.LanguagePep639Glob())},
		{"py_fnmatch", sitter.NewLanguage(grammar.LanguagePyFnmatch())},
		{"py_glob", sitter.NewLanguage(grammar.LanguagePyGlob())},
		{"rs_glob", sitter.NewLanguage(grammar.LanguageRsGlob())},
		{"rs_globset", sitter.NewLanguage(grammar.LanguageRsGlobset())},
	} {
		t.Run(tc.name, func(t *testing.T) {
			parser := sitter.NewParser()
			defer parser.Close()
			if err := parser.SetLanguage(tc.language); err != nil {
				t.Fatal(err)
			}
			tree := parser.Parse([]byte{}, nil)
			if tree == nil {
				t.Fatal("parser returned no tree")
			}
			defer tree.Close()
			if tree.RootNode() == nil {
				t.Fatal("tree has no root node")
			}
		})
	}
}
