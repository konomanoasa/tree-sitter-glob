#include "tokens.h"
#include "tree_sitter/parser.h"

static bool literal_character(int32_t c) {
  if (c == ' ' || c == '-' || c == '.' || c == '_') return true;
  size_t low = 0;
  size_t high = sizeof(alphanumeric_ranges) / sizeof(*alphanumeric_ranges);
  while (low < high) {
    size_t middle = low + (high - low) / 2;
    if (c < alphanumeric_ranges[middle].first) high = middle;
    else if (c > alphanumeric_ranges[middle].last) low = middle + 1;
    else return true;
  }
  return false;
}

void *tree_sitter_pep639_glob_external_scanner_create(void) {
  return NULL;
}

void tree_sitter_pep639_glob_external_scanner_destroy(void *payload) {
  (void)payload;
}

unsigned tree_sitter_pep639_glob_external_scanner_serialize(
  void *payload,
  char *buffer
) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_pep639_glob_external_scanner_deserialize(
  void *payload,
  const char *buffer,
  unsigned length
) {
  (void)payload;
  (void)buffer;
  (void)length;
}

bool tree_sitter_pep639_glob_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid
) {
  (void)payload;
  if (lexer->lookahead != '*') {
    while (literal_character(lexer->lookahead)) lexer->advance(lexer, false);
    if (lexer->lookahead >= 0x80) lexer->advance(lexer, false);
    return false;
  }
  if (valid[ERROR_SENTINEL] || !valid[GLOBSTAR]) return false;
  lexer->advance(lexer, false);
  if (lexer->lookahead != '*') return false;
  lexer->advance(lexer, false);
  if (lexer->lookahead != '/' && !lexer->eof(lexer)) return false;
  lexer->result_symbol = GLOBSTAR;
  return true;
}
