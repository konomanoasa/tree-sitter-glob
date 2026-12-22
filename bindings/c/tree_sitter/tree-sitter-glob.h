#ifndef TREE_SITTER_GLOB_H_
#define TREE_SITTER_GLOB_H_

typedef struct TSLanguage TSLanguage;

#ifdef __cplusplus
extern "C" {
#endif

const TSLanguage *tree_sitter_minimatch(void);
const TSLanguage *tree_sitter_pep639_glob(void);
const TSLanguage *tree_sitter_picomatch(void);
const TSLanguage *tree_sitter_posix_fnmatch(void);
const TSLanguage *tree_sitter_posix_glob(void);
const TSLanguage *tree_sitter_py_fnmatch(void);
const TSLanguage *tree_sitter_py_glob(void);
const TSLanguage *tree_sitter_rs_glob(void);
const TSLanguage *tree_sitter_rs_globset(void);

#ifdef __cplusplus
}
#endif

#endif
