#include "tokens.h"
#include "tree_sitter/parser.h"

static bool separator(int32_t c) {
  return c == '/' || c == '\\';
}

static bool ordinary(TSLexer *lexer) {
  int32_t c = lexer->lookahead;
  return !lexer->eof(lexer) && c >= 0 && !separator(c) && c != '*' && c != '?';
}

void *tree_sitter_tsc_glob_external_scanner_create(void) {
  return NULL;
}

void tree_sitter_tsc_glob_external_scanner_destroy(void *payload) {
  (void)payload;
}

unsigned
tree_sitter_tsc_glob_external_scanner_serialize(void *payload, char *buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_tsc_glob_external_scanner_deserialize(
  void *payload,
  const char *buffer,
  unsigned length
) {
  (void)payload;
  (void)buffer;
  (void)length;
}

bool tree_sitter_tsc_glob_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid
) {
  (void)payload;
  if (valid[ERROR_SENTINEL]) return false;
  if (lexer->lookahead == '*' && valid[GLOBSTAR]) {
    lexer->advance(lexer, false);
    if (lexer->lookahead != '*') return false;
    lexer->advance(lexer, false);
    if (!separator(lexer->lookahead)) return false;
    lexer->result_symbol = GLOBSTAR;
    return true;
  }
  if (!valid[LITERAL] || !ordinary(lexer)) return false;
  do {
    lexer->advance(lexer, false);
  } while (ordinary(lexer));
  lexer->result_symbol = LITERAL;
  return true;
}
