#include "tokens.h"
#include "tree_sitter/parser.h"
#include "tree_sitter/alloc.h"
#include <stdint.h>

static inline void advance(TSLexer *lexer) {
  lexer->advance(lexer, false);
}

static inline bool emit(TSLexer *lexer, const bool *valid, TSSymbol token) {
  if (!valid[token]) return false;
  lexer->result_symbol = token;
  return true;
}

static bool available(TSLexer *lexer) {
  return !lexer->eof(lexer) && lexer->lookahead >= 0;
}

static int32_t preview_character(TSLexer *lexer) {
  int32_t c = lexer->lookahead;
  advance(lexer);
  if (c != '\\') return c;
  if (available(lexer)) advance(lexer);
  return 0;
}

typedef struct {
  char c;
  uint32_t crossings;
} Delimiter;

typedef struct {
  Delimiter *data;
  size_t length;
  size_t capacity;
} Delimiters;

static bool push(Delimiters *delimiters, char c) {
  if (delimiters->length == delimiters->capacity) {
    size_t capacity = 2 * delimiters->capacity + 8;
    if (capacity > SIZE_MAX / sizeof(Delimiter)) return false;
    Delimiter *data =
      ts_realloc(delimiters->data, capacity * sizeof(Delimiter));
    if (!data) return false;
    delimiters->data = data;
    delimiters->capacity = capacity;
  }
  delimiters->data[delimiters->length++] = (Delimiter){.c = c};
  return true;
}

static bool skip_set(TSLexer *lexer, Delimiters *pending) {
  if (lexer->lookahead == '^') advance(lexer);
  if (lexer->lookahead == ']') advance(lexer);
  while (available(lexer)) {
    int32_t c = preview_character(lexer);
    if (c == ']') return true;
    if (pending && (c == '(' || c == ')' || c == '{' || c == '}' || c == '"'))
      push(pending, (char)c);
  }
  return false;
}

static bool closes_around_text(const Delimiters *closers) {
  uint32_t crossings = 0;
  char crossing = '\0';
  bool closed = false;
  for (size_t i = closers->length; i > 0; --i) {
    const Delimiter *closer = &closers->data[i - 1];
    closed = crossings > 0 && closer->c == crossing;
    if (closed) {
      --crossings;
    } else {
      crossings += closer->crossings;
      crossing = closer->c == ')' ? '}' : ')';
    }
  }
  return closed;
}

static bool closes(TSLexer *lexer, char close, bool *unclosed_inside) {
  Delimiters closers = {0};
  Delimiters pending = {0};
  size_t index = 0;
  bool quoted = false;
  if (!push(&closers, close)) return false;
  while (closers.length > 0 && (available(lexer) || index < pending.length)) {
    int32_t c = index < pending.length ? pending.data[index++].c
                                       : preview_character(lexer);
    if (c == '"') quoted = !quoted;
    if (quoted) continue;
    Delimiter *inner = &closers.data[closers.length - 1];
    if (c == '[') {
      if (skip_set(lexer, &pending)) pending.length = 0;
    } else if (c == '(' || c == '{') {
      push(&closers, c == '(' ? ')' : '}');
    } else if (c == inner->c) {
      --closers.length;
    } else if (c == ')' || c == '}') {
      ++inner->crossings;
    }
  }
  bool closed = closers.length == 0;
  if (!closed && closes_around_text(&closers)) closed = *unclosed_inside = true;
  ts_free(pending.data);
  ts_free(closers.data);
  return closed;
}

static bool scan_member(TSLexer *lexer, const bool *valid) {
  int32_t c = lexer->lookahead;
  if (c == ']' && !valid[INITIAL_CLOSE]) return false;
  advance(lexer);
  if (c == ']') return emit(lexer, valid, INITIAL_CLOSE);
  if (c == '^' && valid[SET_NEGATION]) return emit(lexer, valid, SET_NEGATION);
  if (
    c == '-' &&
    valid[RANGE_OPERATOR] &&
    available(lexer) &&
    lexer->lookahead != ']'
  )
    return emit(lexer, valid, RANGE_OPERATOR);
  return emit(lexer, valid, SET_CHARACTER);
}

static bool boundary(int32_t c, enum Token text) {
  return c == '/' ||
    (text == BRACE_LITERAL && (c == ',' || c == '}')) ||
    (text == GROUP_LITERAL && (c == '|' || c == ')'));
}

static bool operator_prefix(int32_t c) {
  return c == '!' || c == '@' || c == '+';
}

static bool scan_text(TSLexer *lexer, const bool *valid, enum Token text) {
  while (available(lexer)) {
    int32_t c = lexer->lookahead;
    if (
      boundary(c, text) ||
      c == '*' ||
      c == '?' ||
      c == '[' ||
      c == '{' ||
      c == '(' ||
      c == '"' ||
      c == '\\'
    )
      break;
    if (operator_prefix(c)) {
      lexer->mark_end(lexer);
      advance(lexer);
      if (lexer->lookahead == '(') return emit(lexer, valid, text);
    } else {
      advance(lexer);
    }
  }
  lexer->mark_end(lexer);
  return emit(lexer, valid, text);
}

static bool scan_open(
  TSLexer *lexer,
  const bool *valid,
  bool *unclosed_inside,
  enum Token text,
  enum Token open
) {
  lexer->mark_end(lexer);
  if (open == EXTGLOB_OPERATOR) advance(lexer);
  bool closed = (text != LITERAL && !*unclosed_inside) ||
    closes(lexer, open == BRACE_OPEN ? '}' : ')', unclosed_inside);
  return emit(lexer, valid, closed ? open : text);
}

void *tree_sitter_picomatch_external_scanner_create(void) {
  return ts_calloc(1, sizeof(bool));
}

void tree_sitter_picomatch_external_scanner_destroy(void *payload) {
  ts_free(payload);
}

unsigned
tree_sitter_picomatch_external_scanner_serialize(void *payload, char *buffer) {
  const bool *unclosed_inside = payload;
  if (!unclosed_inside || !*unclosed_inside) return 0;
  buffer[0] = 1;
  return 1;
}

void tree_sitter_picomatch_external_scanner_deserialize(
  void *payload,
  const char *buffer,
  unsigned length
) {
  bool *unclosed_inside = payload;
  if (unclosed_inside) *unclosed_inside = length == 1 && buffer[0] == 1;
}

bool tree_sitter_picomatch_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid
) {
  bool *unclosed_inside = payload;
  if (!unclosed_inside || valid[ERROR_SENTINEL] || !available(lexer))
    return false;
  if (valid[LITERAL]) *unclosed_inside = false;
  int32_t c = lexer->lookahead;
  enum Token text = valid[BRACE_LITERAL] ? BRACE_LITERAL
    : valid[GROUP_LITERAL]               ? GROUP_LITERAL
                                         : LITERAL;
  if (c == '\\') {
    advance(lexer);
    if (!available(lexer)) return emit(lexer, valid, text);
    advance(lexer);
    return emit(lexer, valid, ESCAPE);
  }
  if (valid[SET_CHARACTER]) return scan_member(lexer, valid);
  if (valid[QUOTED_TEXT]) {
    if (c == '"') return false;
    do {
      advance(lexer);
    } while (
      available(lexer) && lexer->lookahead != '"' && lexer->lookahead != '\\'
    );
    return emit(lexer, valid, QUOTED_TEXT);
  }
  if (boundary(c, text) || c == '"') return false;
  advance(lexer);
  if (c == '[') {
    lexer->mark_end(lexer);
    return emit(lexer, valid, skip_set(lexer, NULL) ? SET_OPEN : text);
  }
  if (c == '*' || c == '?' || operator_prefix(c)) {
    if (lexer->lookahead == '(')
      return scan_open(lexer, valid, unclosed_inside, text, EXTGLOB_OPERATOR);
    if (c == '!' && valid[NEGATION]) return emit(lexer, valid, NEGATION);
    if (c == '*' && valid[GLOBSTAR] && lexer->lookahead == '*') {
      lexer->mark_end(lexer);
      advance(lexer);
      if (lexer->eof(lexer) || boundary(lexer->lookahead, text)) {
        lexer->mark_end(lexer);
        return emit(lexer, valid, GLOBSTAR);
      }
    }
    if (c == '*') return emit(lexer, valid, WILDCARD);
    if (c == '?') return emit(lexer, valid, SINGLE_CHARACTER);
  }
  if (c == '(')
    return scan_open(lexer, valid, unclosed_inside, text, GROUP_OPEN);
  if (c == '{')
    return scan_open(lexer, valid, unclosed_inside, text, BRACE_OPEN);
  return scan_text(lexer, valid, text);
}
