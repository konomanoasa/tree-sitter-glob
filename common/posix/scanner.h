#ifndef TREE_SITTER_GLOB_POSIX_SCANNER_H
#define TREE_SITTER_GLOB_POSIX_SCANNER_H

#include "tree_sitter/parser.h"
#include <string.h>

static inline void advance(TSLexer *lexer) {
  lexer->advance(lexer, false);
}

static inline bool emit(TSLexer *lexer, const bool *valid, TSSymbol token) {
  if (!valid[token]) return false;
  lexer->result_symbol = token;
  return true;
}

static inline bool posix_separator(int32_t c) {
#ifdef POSIX_PATHNAME
  return c == '/';
#else
  (void)c;
  return false;
#endif
}

static inline bool component_end(TSLexer *lexer) {
  return posix_separator(lexer->lookahead) || lexer->eof(lexer);
}

static inline bool posix_character(int32_t c) {
  return c > 0 && !posix_separator(c);
}

static inline bool ordinary(int32_t c) {
  return posix_character(c) && c != '\\' && c != '*' && c != '?' && c != '[';
}

static inline bool letter(int32_t c) {
  return ('a' <= c && c <= 'z') || ('A' <= c && c <= 'Z');
}

static inline bool class_name(TSLexer *lexer) {
  if (!letter(lexer->lookahead)) return false;
  do {
    advance(lexer);
  } while (
    letter(lexer->lookahead) ||
    ('0' <= lexer->lookahead && lexer->lookahead <= '9')
  );
  return true;
}

static inline enum Token inner_open(int32_t marker) {
  switch (marker) {
    case ':':
      return CLASS_OPEN;
    case '.':
      return SYMBOL_OPEN;
    case '=':
      return EQUIVALENCE_OPEN;
    default:
      return SET_CHARACTER;
  }
}

typedef struct {
  uint32_t literal_opens;
  enum { UNKNOWN, NO_SYMBOL_END, NO_INNER_PAIR, NO_SET_CLOSE } suffix;
} PosixScanner;

static inline bool
collating_element(TSLexer *lexer, int32_t marker, uint32_t *closes) {
  bool nonempty = false;
  bool lone_hyphen = false;
  while (posix_character(lexer->lookahead)) {
    int32_t c = lexer->lookahead;
    if (c == ']') {
      if (marker == '=') return false;
      if (closes) ++*closes;
    }
    if (!closes && c == marker) lexer->mark_end(lexer);
    advance(lexer);
    if (c == marker && lexer->lookahead == ']')
      return nonempty && !(marker == '=' && lone_hyphen);
    lone_hyphen = !nonempty && c == '-';
    nonempty = true;
  }
  return false;
}

static inline bool
inner_item(TSLexer *lexer, int32_t marker, uint32_t *closes) {
  advance(lexer);
  if (marker == ':') {
    if (!class_name(lexer) || lexer->lookahead != ':') return false;
    advance(lexer);
    return lexer->lookahead == ']';
  }
  return collating_element(lexer, marker, closes);
}

static inline bool probe_set(TSLexer *lexer, PosixScanner *state) {
  if (lexer->lookahead == '!') advance(lexer);
  enum { FIRST, ENDPOINT, NEED_END, COMPLETE } position = FIRST;
  uint32_t closes = 0;
  bool same_suffix = true;
  while (posix_character(lexer->lookahead)) {
    int32_t c = lexer->lookahead;
    if (c == ']' && position != FIRST) return true;
    advance(lexer);
    if (c == '-' && position != FIRST && position != NEED_END) {
      if (lexer->lookahead == ']') return true;
      if (position != ENDPOINT) break;
      position = NEED_END;
      continue;
    }
    if (c == '[') {
      int32_t marker = lexer->lookahead;
      if (inner_open(marker) != SET_CHARACTER) {
        same_suffix = false;
        if (
          state->suffix == NO_INNER_PAIR ||
          (marker == '.' && state->suffix == NO_SYMBOL_END)
        )
          break;
        bool first_inner = closes == 0;
        if (!inner_item(lexer, marker, &closes)) {
          if (marker == '.' && first_inner && component_end(lexer))
            state->suffix = NO_SYMBOL_END;
          if (lexer->lookahead == ']') {
            ++closes;
            advance(lexer);
          }
          break;
        }
        ++closes;
        advance(lexer);
        if (marker != '.') {
          if (position == NEED_END) break;
          position = COMPLETE;
          continue;
        }
      } else if (same_suffix) {
        if (marker == '!' || marker == '-' || marker == ']')
          same_suffix = false;
        else ++state->literal_opens;
      }
    }
    position = position == NEED_END ? COMPLETE : ENDPOINT;
  }
  if (component_end(lexer) && closes < 2) {
    state->suffix = closes == 0 ? NO_SET_CLOSE : NO_INNER_PAIR;
    if (closes == 0) state->literal_opens = 0;
  }
  return false;
}

static inline bool literal_open(PosixScanner *state) {
  if (state->suffix == NO_SET_CLOSE) return true;
  if (!state->literal_opens) return false;
  --state->literal_opens;
  return true;
}

static inline bool text(TSLexer *lexer, PosixScanner *state) {
  return lexer->lookahead == '[' ? literal_open(state)
                                 : ordinary(lexer->lookahead);
}

static inline bool scan_member(TSLexer *lexer, const bool *valid) {
  int32_t c = lexer->lookahead;
  if (c == ']') return false;
  advance(lexer);
  if (c == '[') return emit(lexer, valid, inner_open(lexer->lookahead));
  if (c == '!' && valid[SET_NEGATION]) return emit(lexer, valid, SET_NEGATION);
  if (
    c == '-' &&
    valid[RANGE_OPERATOR] &&
    posix_character(lexer->lookahead) &&
    lexer->lookahead != ']'
  )
    return emit(lexer, valid, RANGE_OPERATOR);
  return emit(lexer, valid, SET_CHARACTER);
}

static inline unsigned serialize_posix(void *payload, char *buffer) {
  const PosixScanner *state = payload;
  if (!state || (!state->literal_opens && state->suffix == UNKNOWN)) return 0;
  memcpy(buffer, &state->literal_opens, sizeof(uint32_t));
  buffer[sizeof(uint32_t)] = (char)state->suffix;
  return sizeof(uint32_t) + 1;
}

static inline void
deserialize_posix(void *payload, const char *buffer, unsigned length) {
  PosixScanner *state = payload;
  if (!state) return;
  *state = (PosixScanner){0};
  if (length != sizeof(uint32_t) + 1) return;
  memcpy(&state->literal_opens, buffer, sizeof(uint32_t));
  state->suffix = buffer[sizeof(uint32_t)];
}

static inline bool
scan_posix(PosixScanner *state, TSLexer *lexer, const bool *valid) {
  if (lexer->lookahead <= 0) return false;
  if (valid[CLASS_NAME])
    return class_name(lexer) && emit(lexer, valid, CLASS_NAME);
  if (valid[SYMBOL_ELEMENT] || valid[EQUIVALENCE_ELEMENT]) {
    bool symbol = valid[SYMBOL_ELEMENT];
    return collating_element(lexer, symbol ? '.' : '=', NULL) &&
      emit(lexer, valid, symbol ? SYMBOL_ELEMENT : EQUIVALENCE_ELEMENT);
  }
  if (valid[SET_CHARACTER]) return scan_member(lexer, valid);
  if (lexer->lookahead == '\\') {
    advance(lexer);
    if (component_end(lexer)) return emit(lexer, valid, LITERAL);
    if (lexer->lookahead <= 0) return false;
    if (lexer->lookahead == '[' && state->literal_opens) --state->literal_opens;
    advance(lexer);
    return emit(lexer, valid, ESCAPE);
  }
  if (!text(lexer, state)) {
    if (lexer->lookahead != '[') return false;
    advance(lexer);
    lexer->mark_end(lexer);
    if (!probe_set(lexer, state)) return emit(lexer, valid, LITERAL);
    state->literal_opens = 0;
    return emit(lexer, valid, SET_OPEN);
  }
  do {
    advance(lexer);
  } while (text(lexer, state));
  return emit(lexer, valid, LITERAL);
}

#endif
