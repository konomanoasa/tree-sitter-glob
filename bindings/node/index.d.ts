import type { Language } from "tree-sitter";

type Grammar = Language & {
  HIGHLIGHTS_QUERY: string;
};

export declare const minimatch: Grammar;
export declare const pep639_glob: Grammar;
export declare const picomatch: Grammar;
export declare const posix_fnmatch: Grammar;
export declare const posix_glob: Grammar;
export declare const py_fnmatch: Grammar;
export declare const py_glob: Grammar;
export declare const rs_glob: Grammar;
export declare const rs_globset: Grammar;
export declare const tsc_glob: Grammar;
