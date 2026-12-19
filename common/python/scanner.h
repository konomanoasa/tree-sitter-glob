#ifndef TREE_SITTER_GLOB_PYTHON_SCANNER_H
#define TREE_SITTER_GLOB_PYTHON_SCANNER_H

#include "tree_sitter/parser.h"

static inline void advance(TSLexer *lexer) {
  lexer->advance(lexer, false);
}

static inline bool emit(TSLexer *lexer, const bool *valid, TSSymbol token) {
  if (!valid[token]) return false;
  lexer->result_symbol = token;
  return true;
}

enum PythonPattern { PYTHON_FILENAME, PYTHON_PATHNAME };

static inline bool
python_character(TSLexer *lexer, enum PythonPattern pattern) {
  return !lexer->eof(lexer) &&
    lexer->lookahead >= 0 &&
    (pattern == PYTHON_FILENAME || lexer->lookahead != '/');
}

static inline bool ordinary(TSLexer *lexer, enum PythonPattern pattern) {
  int32_t c = lexer->lookahead;
  return python_character(lexer, pattern) && c != '*' && c != '?' && c != '[';
}

static inline bool
python_set_close_ahead(TSLexer *lexer, enum PythonPattern pattern) {
  if (lexer->lookahead == '!') advance(lexer);
  if (lexer->lookahead == ']') advance(lexer);
  while (python_character(lexer, pattern)) {
    if (lexer->lookahead == ']') return true;
    advance(lexer);
  }
  return false;
}

static inline bool
scan_member(TSLexer *lexer, const bool *valid, enum PythonPattern pattern) {
  int32_t c = lexer->lookahead;
  if (c == ']') return false;
  advance(lexer);
  if (c == '!' && valid[SET_NEGATION]) return emit(lexer, valid, SET_NEGATION);
  if (
    c == '-' &&
    valid[RANGE_OPERATOR] &&
    python_character(lexer, pattern) &&
    lexer->lookahead != ']'
  )
    return emit(lexer, valid, RANGE_OPERATOR);
  return emit(lexer, valid, SET_CHARACTER);
}

static inline bool
scan_python(TSLexer *lexer, const bool *valid, enum PythonPattern pattern) {
  if (!python_character(lexer, pattern)) return false;
  if (valid[SET_CHARACTER]) return scan_member(lexer, valid, pattern);
  if (lexer->lookahead == '[') {
    advance(lexer);
    if (!valid[SET_OPEN]) return emit(lexer, valid, LITERAL);
    lexer->mark_end(lexer);
    bool closed = python_set_close_ahead(lexer, pattern);
    return emit(lexer, valid, closed ? SET_OPEN : UNMATCHED_OPEN);
  }
  if (!ordinary(lexer, pattern)) return false;
  do {
    advance(lexer);
  } while (ordinary(lexer, pattern));
  return emit(lexer, valid, LITERAL);
}

#endif
