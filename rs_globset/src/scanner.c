#include "tokens.h"
#include "tree_sitter/parser.h"
#include <string.h>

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

static bool is_posix_class_name(const char *name) {
  static const char *const names[] = {
    "alnum",
    "alpha",
    "blank",
    "cntrl",
    "digit",
    "graph",
    "lower",
    "print",
    "punct",
    "space",
    "upper",
    "xdigit",
  };
  for (size_t i = 0; i < sizeof(names) / sizeof(*names); ++i)
    if (strcmp(names[i], name) == 0) return true;
  return false;
}

static bool class_tail(TSLexer *lexer) {
  if (lexer->lookahead != ':') return false;
  advance(lexer);
  char name[sizeof("xdigit")];
  size_t length = 0;
  while (
    length < sizeof(name) - 1 &&
    lexer->lookahead >= 'a' &&
    lexer->lookahead <= 'z'
  ) {
    name[length++] = (char)lexer->lookahead;
    advance(lexer);
  }
  name[length] = '\0';
  if (lexer->lookahead != ':' || !is_posix_class_name(name)) return false;
  advance(lexer);
  return lexer->lookahead == ']';
}

static bool has_range_end(TSLexer *lexer) {
  advance(lexer);
  if (!available(lexer) || lexer->lookahead == ']') return false;
  int32_t c = take_scalar(lexer);
  if (c == '[') return !class_tail(lexer);
  if (c == '\\') return available(lexer) && take_scalar(lexer) >= 0;
  return c >= 0;
}

static bool scan_member(TSLexer *lexer, const bool *valid) {
  int32_t c = lexer->lookahead;
  bool initial_close = c == ']' && valid[INITIAL_CLOSE];
  if (c == ']' && !initial_close) return false;
  c = take_scalar(lexer);
  if (c < 0) return false;
  if (c == '!' && valid[SET_NEGATION]) return emit(lexer, valid, SET_NEGATION);
  bool escaped = c == '\\';
  if (escaped && (!available(lexer) || take_scalar(lexer) < 0)) return false;
  lexer->mark_end(lexer);
  if (c == '[' && lexer->lookahead == ':' && valid[CLASS_OPEN])
    return emit(lexer, valid, class_tail(lexer) ? CLASS_OPEN : SET_CHARACTER);
  if (valid[RANGE_CHARACTER] && lexer->lookahead == '-' && has_range_end(lexer))
    return emit(lexer, valid, escaped ? RANGE_ESCAPE : RANGE_CHARACTER);
  if (initial_close) return emit(lexer, valid, INITIAL_CLOSE);
  return emit(lexer, valid, escaped ? ESCAPE : SET_CHARACTER);
}

static bool ordinary(TSLexer *lexer, bool in_arm) {
  int32_t c = lexer->lookahead;
  return ordinary_path_character(lexer) &&
    c != '{' &&
    c != '}' &&
    c != '\\' &&
    !(in_arm && c == ',');
}

void *tree_sitter_rs_globset_external_scanner_create(void) {
  return NULL;
}

void tree_sitter_rs_globset_external_scanner_destroy(void *payload) {
  (void)payload;
}

unsigned
tree_sitter_rs_globset_external_scanner_serialize(void *payload, char *buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_rs_globset_external_scanner_deserialize(
  void *payload,
  const char *buffer,
  unsigned length
) {
  (void)payload;
  (void)buffer;
  (void)length;
}

bool tree_sitter_rs_globset_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid
) {
  (void)payload;
  if (valid[ERROR_SENTINEL] || !available(lexer)) return false;
  if (valid[SET_CHARACTER]) return scan_member(lexer, valid);
  bool in_arm = valid[ARM_LITERAL];
  if (lexer->lookahead == '*' && valid[GLOBSTAR]) {
    advance(lexer);
    if (lexer->lookahead != '*') return false;
    advance(lexer);
    return (path_boundary(lexer) ||
             (in_arm &&
               (lexer->lookahead == ',' || lexer->lookahead == '}'))) &&
      emit(lexer, valid, GLOBSTAR);
  }
  if (lexer->lookahead == '\\') {
    advance(lexer);
    return available(lexer) &&
      take_scalar(lexer) >= 0 &&
      emit(lexer, valid, ESCAPE);
  }
  if (!ordinary(lexer, in_arm)) return false;
  do {
    if (take_scalar(lexer) < 0) return false;
  } while (ordinary(lexer, in_arm));
  return emit(lexer, valid, in_arm ? ARM_LITERAL : LITERAL);
}
