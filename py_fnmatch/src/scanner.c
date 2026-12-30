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

static bool ordinary(TSLexer *lexer, bool in_suffix) {
  int32_t c = lexer->lookahead;
  return available(lexer) && c != '*' && c != '?' && (c != '[' || in_suffix);
}

static bool set_close_ahead(TSLexer *lexer) {
  if (lexer->lookahead == '!') advance(lexer);
  if (lexer->lookahead == ']') advance(lexer);
  while (available(lexer)) {
    if (lexer->lookahead == ']') return true;
    if (take_scalar(lexer) < 0) return false;
  }
  return false;
}

static bool scan_member(TSLexer *lexer, const bool *valid) {
  int32_t c = lexer->lookahead;
  if (c == ']' || take_scalar(lexer) < 0) return false;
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

static bool scan_pattern(TSLexer *lexer, const bool *valid) {
  if (!available(lexer)) return false;
  if (valid[SET_CHARACTER]) return scan_member(lexer, valid);
  bool in_suffix = !valid[SET_OPEN];
  if (lexer->lookahead == '[' && !in_suffix) {
    advance(lexer);
    lexer->mark_end(lexer);
    bool closed = set_close_ahead(lexer);
    return emit(lexer, valid, closed ? SET_OPEN : UNMATCHED_OPEN);
  }
  if (!ordinary(lexer, in_suffix)) return false;
  do {
    if (take_scalar(lexer) < 0) return false;
  } while (ordinary(lexer, in_suffix));
  return emit(lexer, valid, LITERAL);
}

void *tree_sitter_py_fnmatch_external_scanner_create(void) {
  return NULL;
}

void tree_sitter_py_fnmatch_external_scanner_destroy(void *payload) {
  (void)payload;
}

unsigned
tree_sitter_py_fnmatch_external_scanner_serialize(void *payload, char *buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_py_fnmatch_external_scanner_deserialize(
  void *payload,
  const char *buffer,
  unsigned length
) {
  (void)payload;
  (void)buffer;
  (void)length;
}

bool tree_sitter_py_fnmatch_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid
) {
  (void)payload;
  return !valid[ERROR_SENTINEL] && scan_pattern(lexer, valid);
}
