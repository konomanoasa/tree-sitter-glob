package tree_sitter_glob_test

import (
	"testing"

	grammar "github.com/konomanoasa/tree-sitter-glob/bindings/go"
	sitter "github.com/tree-sitter/go-tree-sitter"
)

func TestLanguagesParseGlobPatterns(t *testing.T) {
	for _, tc := range []struct {
		name     string
		language *sitter.Language
		source   string
		start    uint
		kind     string
		text     string
	}{
		{"minimatch", sitter.NewLanguage(grammar.LanguageMinimatch()), "dist/**/*.js", 5, "globstar", "**"},
		{"pep639_glob", sitter.NewLanguage(grammar.LanguagePep639Glob()), "LICENSE*", 7, "wildcard", "*"},
		{"picomatch", sitter.NewLanguage(grammar.LanguagePicomatch()), "!(tmp)/**", 0, "extglob_operator", "!"},
		{"posix_fnmatch", sitter.NewLanguage(grammar.LanguagePosixFnmatch()), "[[:digit:][.ch.]]", 12, "collating_element", "ch"},
		{"posix_glob", sitter.NewLanguage(grammar.LanguagePosixGlob()), "src/[[:digit:]]", 7, "class_name", "digit"},
		{"py_fnmatch", sitter.NewLanguage(grammar.LanguagePyFnmatch()), "src/[/]", 5, "set_character", "/"},
		{"py_glob", sitter.NewLanguage(grammar.LanguagePyGlob()), "../**/[!0-9].py", 7, "set_negation", "!"},
		{"rs_glob", sitter.NewLanguage(grammar.LanguageRsGlob()), "crates/[?]", 8, "set_character", "?"},
		{"rs_globset", sitter.NewLanguage(grammar.LanguageRsGlobset()), "*.{rs,toml}", 5, "brace_separator", ","},
	} {
		t.Run(tc.name, func(t *testing.T) {
			parser := sitter.NewParser()
			defer parser.Close()
			if err := parser.SetLanguage(tc.language); err != nil {
				t.Fatal(err)
			}
			source := []byte(tc.source)
			tree := parser.Parse(source, nil)
			if tree == nil {
				t.Fatal("parser returned no tree")
			}
			defer tree.Close()
			root := tree.RootNode()
			if root.Kind() != "pattern" || root.HasError() || root.Utf8Text(source) != tc.source {
				t.Fatalf("expected a complete pattern, got %s", root.ToSexp())
			}
			node := root.DescendantForByteRange(tc.start, tc.start+uint(len(tc.text)))
			if node == nil || node.Kind() != tc.kind || node.Utf8Text(source) != tc.text {
				t.Fatalf("expected %s %q, got %s", tc.kind, tc.text, root.ToSexp())
			}
		})
	}
}
