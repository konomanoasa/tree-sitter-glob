#include "tokens.h"
#include "tree_sitter/parser.h"

static void advance(TSLexer *lexer) {
  lexer->advance(lexer, false);
}

static bool available(TSLexer *lexer) {
  return !lexer->eof(lexer) && lexer->lookahead >= 0;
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

static bool ordinary(TSLexer *lexer) {
  int32_t c = lexer->lookahead;
  return available(lexer) &&
    c != '/' &&
    c != '*' &&
    c != '?' &&
    c != '+' &&
    c != '[' &&
    c != '\\';
}

void *tree_sitter_filter_pattern_external_scanner_create(void) {
  return NULL;
}

void tree_sitter_filter_pattern_external_scanner_destroy(void *payload) {
  (void)payload;
}

unsigned tree_sitter_filter_pattern_external_scanner_serialize(
  void *payload,
  char *buffer
) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_filter_pattern_external_scanner_deserialize(
  void *payload,
  const char *buffer,
  unsigned length
) {
  (void)payload;
  (void)buffer;
  (void)length;
}

bool tree_sitter_filter_pattern_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid
) {
  (void)payload;
  if (valid[ERROR_SENTINEL]) return false;
  if (valid[NEGATION] && lexer->lookahead == '!') {
    advance(lexer);
    return emit(lexer, valid, NEGATION);
  }
  if (!valid[LITERAL]) return false;
  bool has_prefix = false;
  while (ordinary(lexer)) {
    if (take_scalar(lexer) < 0) break;
    if (has_prefix && (lexer->lookahead == '?' || lexer->lookahead == '+'))
      break;
    lexer->mark_end(lexer);
    has_prefix = true;
  }
  return has_prefix && emit(lexer, valid, LITERAL);
}
