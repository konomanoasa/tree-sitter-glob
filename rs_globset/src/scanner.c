#include "../../common/rust/scanner.h"
#include "tokens.h"
#include <string.h>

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

static int32_t range_end(TSLexer *lexer) {
  advance(lexer);
  int32_t c = lexer->lookahead;
  if (!available(lexer) || c == ']') return -1;
  advance(lexer);
  if (c == '[' && class_tail(lexer)) return -1;
  if (c != '\\') return c;
  if (!available(lexer)) return -1;
  c = lexer->lookahead;
  advance(lexer);
  return c;
}

static bool scan_member(TSLexer *lexer, const bool *valid) {
  int32_t c = lexer->lookahead;
  bool initial_close = c == ']' && valid[INITIAL_CLOSE];
  if (c == ']' && !initial_close) return false;
  advance(lexer);
  if (c == '!' && valid[SET_NEGATION]) return emit(lexer, valid, SET_NEGATION);
  bool escaped = c == '\\';
  if (escaped) {
    if (!available(lexer)) return false;
    c = lexer->lookahead;
    advance(lexer);
  }
  lexer->mark_end(lexer);
  if (!escaped && c == '[' && lexer->lookahead == ':' && valid[CLASS_OPEN])
    return emit(lexer, valid, class_tail(lexer) ? CLASS_OPEN : SET_CHARACTER);
  if (valid[RANGE_CHARACTER] && lexer->lookahead == '-') {
    int32_t end = range_end(lexer);
    enum Token start = escaped ? RANGE_ESCAPE : RANGE_CHARACTER;
    if (end >= 0) return end >= c && emit(lexer, valid, start);
  }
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
    if (!available(lexer)) return false;
    advance(lexer);
    return emit(lexer, valid, ESCAPE);
  }
  if (!ordinary(lexer, in_arm)) return false;
  do {
    advance(lexer);
  } while (ordinary(lexer, in_arm));
  return emit(lexer, valid, in_arm ? ARM_LITERAL : LITERAL);
}
