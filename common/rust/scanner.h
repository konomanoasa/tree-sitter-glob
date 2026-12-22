#ifndef TREE_SITTER_GLOB_RUST_SCANNER_H
#define TREE_SITTER_GLOB_RUST_SCANNER_H

#include "../scanner.h"

static inline bool ordinary_path_character(TSLexer *lexer) {
  int32_t c = lexer->lookahead;
  return available(lexer) && c != '/' && c != '[' && c != '*' && c != '?';
}

static inline bool path_boundary(TSLexer *lexer) {
  return lexer->eof(lexer) || lexer->lookahead == '/';
}

#endif
