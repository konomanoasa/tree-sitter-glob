#include "tokens.h"
#include "tree_sitter/alloc.h"
#include "../../common/posix/scanner.h"

void *tree_sitter_posix_fnmatch_external_scanner_create(void) {
  return ts_calloc(1, sizeof(PosixScanner));
}

void tree_sitter_posix_fnmatch_external_scanner_destroy(void *payload) {
  ts_free(payload);
}

unsigned tree_sitter_posix_fnmatch_external_scanner_serialize(
  void *payload,
  char *buffer
) {
  return serialize_posix(payload, buffer);
}

void tree_sitter_posix_fnmatch_external_scanner_deserialize(
  void *payload,
  const char *buffer,
  unsigned length
) {
  deserialize_posix(payload, buffer, length);
}

bool tree_sitter_posix_fnmatch_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid
) {
  if (!payload || valid[ERROR_SENTINEL]) return false;
  return scan_posix(payload, lexer, valid);
}
