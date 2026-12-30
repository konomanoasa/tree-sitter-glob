#include "tokens.h"
#include "tree_sitter/parser.h"

static void advance(TSLexer *lexer) {
  lexer->advance(lexer, false);
}

static int32_t take_scalar(TSLexer *lexer) {
  int32_t first = lexer->lookahead;
  advance(lexer);
  if (first < 0xd800 || first > 0xdfff) return first;
  int32_t low = lexer->lookahead;
  if (first > 0xdbff || low < 0xdc00 || low > 0xdfff) return -1;
  advance(lexer);
  return 0x10000 + ((first - 0xd800) << 10) + (low - 0xdc00);
}

static bool emit(TSLexer *lexer, const bool *valid, TSSymbol token) {
  if (!valid[token]) return false;
  lexer->result_symbol = token;
  return true;
}

static bool supplementary_start(int32_t c) {
  return c > 0xffff || (c >= 0xd800 && c <= 0xdbff);
}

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

static bool scan_literal(TSLexer *lexer, const bool *valid) {
  bool supplementary = false;
  while (true) {
    int32_t c = lexer->lookahead;
    if (supplementary) lexer->mark_end(lexer);
    if (supplementary_start(c)) {
      if (!literal_character(take_scalar(lexer))) break;
      supplementary = true;
    } else if (literal_character(c)) {
      advance(lexer);
    } else {
      if (c >= 0x80) advance(lexer);
      break;
    }
  }
  return supplementary && emit(lexer, valid, LITERAL);
}

static bool scan_globstar(TSLexer *lexer, const bool *valid) {
  advance(lexer);
  if (lexer->lookahead != '*') return false;
  advance(lexer);
  return (lexer->lookahead == '/' || lexer->eof(lexer)) &&
    emit(lexer, valid, GLOBSTAR);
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
  if (valid[ERROR_SENTINEL]) return false;
  if (valid[SUPPLEMENTARY_SET_CHARACTER])
    return supplementary_start(lexer->lookahead) &&
      literal_character(take_scalar(lexer)) &&
      emit(lexer, valid, SUPPLEMENTARY_SET_CHARACTER);
  if (lexer->lookahead == '*')
    return valid[GLOBSTAR] && scan_globstar(lexer, valid);
  return scan_literal(lexer, valid);
}
