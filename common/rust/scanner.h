#ifndef TREE_SITTER_GLOB_RUST_SCANNER_H
#define TREE_SITTER_GLOB_RUST_SCANNER_H

#include "tree_sitter/parser.h"

static inline void advance(TSLexer *lexer) {
  lexer->advance(lexer, false);
}

static inline bool emit(TSLexer *lexer, const bool *valid, TSSymbol token) {
  if (!valid[token]) return false;
  lexer->result_symbol = token;
  return true;
}

static inline bool available(TSLexer *lexer) {
  return !lexer->eof(lexer) && lexer->lookahead >= 0;
}

static inline bool ordinary_path_character(TSLexer *lexer) {
  int32_t c = lexer->lookahead;
  return available(lexer) && c != '/' && c != '[' && c != '*' && c != '?';
}

static inline bool path_boundary(TSLexer *lexer) {
  return lexer->eof(lexer) || lexer->lookahead == '/';
}

#endif
