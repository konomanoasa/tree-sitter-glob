#ifndef TREE_SITTER_GLOB_SCANNER_H
#define TREE_SITTER_GLOB_SCANNER_H

#include "tree_sitter/parser.h"

static inline void advance(TSLexer *lexer) {
  lexer->advance(lexer, false);
}

static inline bool available(TSLexer *lexer) {
  return !lexer->eof(lexer) && lexer->lookahead >= 0;
}

static inline int32_t take_scalar(TSLexer *lexer) {
  int32_t first = lexer->lookahead;
  advance(lexer);
  if (first < 0xd800 || first > 0xdfff) return first;
  int32_t low = lexer->lookahead;
  if (first > 0xdbff || low < 0xdc00 || low > 0xdfff) return -1;
  advance(lexer);
  return 0x10000 + ((first - 0xd800) << 10) + (low - 0xdc00);
}

static inline bool emit(TSLexer *lexer, const bool *valid, TSSymbol token) {
  if (!valid[token]) return false;
  lexer->result_symbol = token;
  return true;
}

#endif
