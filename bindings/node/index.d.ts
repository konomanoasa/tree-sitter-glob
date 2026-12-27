import type { Language } from "tree-sitter";

type Grammar = Language & {
  HIGHLIGHTS_QUERY: string;
};

export declare const filter_pattern: Grammar;
export declare const minimatch: Grammar;
export declare const pep639_glob: Grammar;
export declare const py_fnmatch: Grammar;
export declare const py_glob: Grammar;
export declare const rs_glob: Grammar;
export declare const rs_globset: Grammar;
