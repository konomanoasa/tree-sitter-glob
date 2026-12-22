#include "../../common/rust/scanner.h"
#include "tokens.h"

static bool scan_stars(TSLexer *lexer, const bool *valid) {
  advance(lexer);
  if (lexer->lookahead != '*') return emit(lexer, valid, WILDCARD);
  advance(lexer);
  return path_boundary(lexer) && emit(lexer, valid, GLOBSTAR);
}

static bool scan_member(TSLexer *lexer, const bool *valid) {
  int32_t c = lexer->lookahead;
  if (c == ']' && !valid[INITIAL_CLOSE]) return false;
  if (take_scalar(lexer) < 0) return false;
  if (c == ']') return emit(lexer, valid, INITIAL_CLOSE);
  if (c == '!' && valid[SET_NEGATION]) return emit(lexer, valid, SET_NEGATION);
  if (
    c == '-' &&
    valid[RANGE_OPERATOR] &&
    available(lexer) &&
    lexer->lookahead != ']'
  )
    return emit(lexer, valid, RANGE_OPERATOR);
  return emit(lexer, valid, SET_CHARACTER);
}

void *tree_sitter_rs_glob_external_scanner_create(void) {
  return NULL;
}

void tree_sitter_rs_glob_external_scanner_destroy(void *payload) {
  (void)payload;
}

unsigned
tree_sitter_rs_glob_external_scanner_serialize(void *payload, char *buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_rs_glob_external_scanner_deserialize(
  void *payload,
  const char *buffer,
  unsigned length
) {
  (void)payload;
  (void)buffer;
  (void)length;
}

bool tree_sitter_rs_glob_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid
) {
  (void)payload;
  if (valid[ERROR_SENTINEL] || !available(lexer)) return false;
  if (valid[SET_CHARACTER]) return scan_member(lexer, valid);
  if (lexer->lookahead == '*') return scan_stars(lexer, valid);
  if (!ordinary_path_character(lexer)) return false;
  do {
    if (take_scalar(lexer) < 0) return false;
  } while (ordinary_path_character(lexer));
  return emit(lexer, valid, LITERAL);
}
