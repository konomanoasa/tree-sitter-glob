#include "tokens.h"
#include "tree_sitter/alloc.h"
#define POSIX_PATHNAME
#include "../../common/posix/scanner.h"

void *tree_sitter_posix_glob_external_scanner_create(void) {
  return ts_calloc(1, sizeof(PosixScanner));
}

void tree_sitter_posix_glob_external_scanner_destroy(void *payload) {
  ts_free(payload);
}

unsigned
tree_sitter_posix_glob_external_scanner_serialize(void *payload, char *buffer) {
  return serialize_posix(payload, buffer);
}

void tree_sitter_posix_glob_external_scanner_deserialize(
  void *payload,
  const char *buffer,
  unsigned length
) {
  deserialize_posix(payload, buffer, length);
}

bool tree_sitter_posix_glob_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid
) {
  if (!payload || valid[ERROR_SENTINEL]) return false;
  if (lexer->lookahead == '/') {
    advance(lexer);
    *(PosixScanner *)payload = (PosixScanner){0};
    return emit(lexer, valid, PATH_SEPARATOR);
  }
  return scan_posix(payload, lexer, valid);
}
