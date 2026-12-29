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

static bool ordinary_path_character(TSLexer *lexer) {
  int32_t c = lexer->lookahead;
  return available(lexer) && c != '/' && c != '[' && c != '*' && c != '?';
}

static bool path_boundary(TSLexer *lexer) {
  return lexer->eof(lexer) || lexer->lookahead == '/';
}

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
