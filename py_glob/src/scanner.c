#include "tokens.h"
#include "../../common/python/scanner.h"

void *tree_sitter_py_glob_external_scanner_create(void) {
  return NULL;
}

void tree_sitter_py_glob_external_scanner_destroy(void *payload) {
  (void)payload;
}

unsigned
tree_sitter_py_glob_external_scanner_serialize(void *payload, char *buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_py_glob_external_scanner_deserialize(
  void *payload,
  const char *buffer,
  unsigned length
) {
  (void)payload;
  (void)buffer;
  (void)length;
}

bool tree_sitter_py_glob_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid
) {
  (void)payload;
  if (valid[ERROR_SENTINEL]) return false;
  if (lexer->lookahead == '*' && valid[GLOBSTAR]) {
    advance(lexer);
    if (lexer->lookahead != '*') return false;
    advance(lexer);
    return (lexer->lookahead == '/' || lexer->eof(lexer)) &&
      emit(lexer, valid, GLOBSTAR);
  }
  return scan_python(lexer, valid, PYTHON_PATHNAME);
}
