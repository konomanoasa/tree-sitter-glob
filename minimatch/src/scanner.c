#include "tokens.h"
#include "tree_sitter/alloc.h"
#include "tree_sitter/parser.h"
#include <stdint.h>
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

static bool take(TSLexer *lexer, const bool *valid, enum Token token) {
  advance(lexer);
  return emit(lexer, valid, token);
}

enum { END = -2 };

enum Scope { PATTERN, BALANCED, ARM };

typedef struct {
  int32_t c;
  enum Token kind;
  uint32_t end;
  uint32_t outer;
  bool suppressed;
  bool has_group_close;
  bool has_slash;
} Character;

typedef struct {
  TSLexer *lexer;
  Character *data;
  size_t length;
  size_t capacity;
  uint32_t open;
  uint32_t opens_read;
  uint32_t suppressed_opens;
  bool ended;
  bool failed;
} Preview;

static bool letter(int32_t c) {
  return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
}

static bool digit(int32_t c) {
  return c >= '0' && c <= '9';
}

static bool ext_operator(int32_t c) {
  return c == '@' || c == '*' || c == '?' || c == '!' || c == '+';
}

static bool integer(const Character **next) {
  if ((*next)->c == '-') ++*next;
  const Character *start = *next;
  while (digit((*next)->c)) ++*next;
  return *next != start;
}

static bool dots(const Character **next) {
  if ((*next)[0].c != '.' || (*next)[1].c != '.') return false;
  *next += 2;
  return true;
}

/* end must point to the '}' sentinel. */
static bool sequence(const Character *next, const Character *end) {
  if (letter(next->c)) {
    ++next;
    if (!dots(&next) || !letter(next->c)) return false;
    ++next;
  } else if (!integer(&next) || !dots(&next) || !integer(&next)) {
    return false;
  }
  if (next < end && (!dots(&next) || !integer(&next))) return false;
  return next == end;
}

static void close_brace(Preview *preview) {
  Character *brace = &preview->data[preview->open - 1];
  brace->end = (uint32_t)preview->length;
  if (
    brace->kind == LITERAL &&
    !brace->suppressed &&
    sequence(brace + 1, &preview->data[preview->length - 1])
  )
    brace->kind = SEQUENCE_OPEN;
  if (brace->kind != LITERAL) brace->has_slash = false;
  preview->open = brace->outer;
  if (preview->open) {
    Character *outer = &preview->data[preview->open - 1];
    outer->has_group_close |= brace->has_group_close;
    outer->has_slash |= brace->has_slash;
  }
}

static bool read(Preview *preview) {
  if (preview->ended || preview->lexer->eof(preview->lexer)) return false;
  if (preview->length == preview->capacity) {
    size_t capacity = 2 * preview->capacity + 32;
    Character *data = capacity > SIZE_MAX / sizeof(*data)
      ? NULL
      : ts_realloc(preview->data, capacity * sizeof(*data));
    if (!data) {
      preview->ended = preview->failed = true;
      return false;
    }
    preview->data = data;
    preview->capacity = capacity;
  }
  int32_t previous = preview->length ? preview->data[preview->length - 1].c : 0;
  int32_t c = take_scalar(preview->lexer);
  if (c < 0) {
    preview->ended = true;
    return false;
  }
  if (previous == '\\' && c != '/') c = 0;
  Character *item = &preview->data[preview->length++];
  *item = (Character){
    .c = c,
    .kind = LITERAL,
    .outer = preview->open,
  };
  if (c == '{') {
    ++preview->opens_read;
    item->suppressed = preview->opens_read <= preview->suppressed_opens ||
      previous == '$' ||
      (item->outer && preview->data[item->outer - 1].suppressed);
    preview->open = (uint32_t)preview->length;
  } else if (preview->open) {
    Character *brace = &preview->data[preview->open - 1];
    if (c == '}') close_brace(preview);
    else if (c == ')') brace->has_group_close = true;
    else if (c == '/') brace->has_slash = true;
    else if (c == ',' && !brace->suppressed) brace->kind = LIST_OPEN;
  }
  return true;
}

static int32_t at(Preview *preview, size_t i) {
  while (i >= preview->length)
    if (!read(preview)) return END;
  return preview->data[i].c;
}

static Character unit(Preview *preview, size_t i, enum Scope scope) {
  const Character none = {.kind = LITERAL};
  if (preview->data[i].suppressed && scope == PATTERN) return none;
  while (!preview->data[i].end)
    if (!read(preview)) return none;
  Character brace = preview->data[i];
  return brace.kind != LITERAL || scope != PATTERN ? brace : none;
}

static enum Token brace_kind(Preview *preview, enum Scope scope) {
  while (read(preview)) {
    const Character *brace = preview->data;
    if (scope != PATTERN && brace->kind == LIST_OPEN) return LIST_OPEN;
    if (brace->end) return brace->kind == LITERAL ? BALANCED_OPEN : brace->kind;
  }
  return LITERAL;
}

static bool is_class_name(const char *name) {
  static const char *const names[] = {
    "alnum",
    "alpha",
    "ascii",
    "blank",
    "cntrl",
    "digit",
    "graph",
    "lower",
    "print",
    "punct",
    "space",
    "upper",
    "word",
    "xdigit",
  };
  for (size_t i = 0; i < sizeof(names) / sizeof(*names); ++i)
    if (strcmp(names[i], name) == 0) return true;
  return false;
}

static size_t class_end(Preview *preview, size_t colon) {
  if (at(preview, colon) != ':') return 0;
  char name[sizeof("xdigit")];
  size_t length = 0;
  size_t i = colon + 1;
  while (letter(at(preview, i)) && length < sizeof(name) - 1)
    name[length++] = (char)at(preview, i++);
  name[length] = '\0';
  if (at(preview, i) != ':' || at(preview, i + 1) != ']') return 0;
  return is_class_name(name) ? i + 2 : 0;
}

static bool stops(int32_t c, enum Scope scope) {
  return c == END ||
    c == '/' ||
    (scope == ARM && c == ',') ||
    (scope != PATTERN && c == '}');
}

static bool close_set(Preview *preview, size_t *i, enum Scope scope) {
  if (at(preview, *i) == '!' || at(preview, *i) == '^') ++*i;
  if (at(preview, *i) == ']') ++*i;
  for (;;) {
    int32_t c = at(preview, (*i)++);
    if (stops(c, scope)) return false;
    if (c == ']') return true;
    if (c == '[') {
      size_t end = class_end(preview, *i);
      if (end) *i = end;
    } else if (c == '{') {
      Character brace = unit(preview, *i - 1, scope);
      if (brace.has_slash) return false;
      if (brace.end) *i = brace.end;
    }
  }
}

static void
skip_set(Preview *preview, size_t *i, size_t *no_set_until, enum Scope scope) {
  if (*i < *no_set_until) return;
  size_t end = *i;
  if (close_set(preview, &end, scope)) *i = end;
  else *no_set_until = end;
}

typedef struct {
  size_t entry_depth;
  size_t best_depth;
  size_t no_set_until;
  enum Scope scope;
} BraceFrame;

static bool crossing_close(Preview *preview, size_t end, enum Scope scope) {
  size_t count = 1;
  for (size_t i = 0; i < end; ++i) count += preview->data[i].c == '{';
  BraceFrame *frames = ts_calloc(count, sizeof(*frames));
  if (!frames) {
    preview->failed = true;
    return false;
  }
  BraceFrame *frame = frames;
  frame->scope = scope;
  size_t depth = 1;
  for (size_t i = 0; depth > 0 && i < end;) {
    int32_t c = at(preview, i++);
    if (c == '[') {
      skip_set(preview, &i, &frame->no_set_until, frame->scope);
    } else if (c == '{') {
      Character brace = unit(preview, i - 1, frame->scope);
      if (brace.end) {
        *++frame = (BraceFrame){
          .entry_depth = depth,
          .best_depth = SIZE_MAX,
          .scope = brace.kind == LIST_OPEN ? ARM : BALANCED,
        };
      }
    } else if (c == ',' && frame->scope == ARM) {
      if (depth < frame->best_depth) frame->best_depth = depth;
      depth = frame->entry_depth;
    } else if (c == '}' && frame > frames) {
      if (frame->best_depth < depth) depth = frame->best_depth;
      --frame;
    } else if (c == '/') {
      depth = SIZE_MAX;
    } else if (ext_operator(c) && at(preview, i) == '(') {
      if (depth != SIZE_MAX) ++depth;
      ++i;
    } else if (c == ')' && depth != SIZE_MAX) {
      --depth;
    }
  }
  ts_free(frames);
  return depth == 0;
}

static enum Token group(Preview *preview, enum Scope scope) {
  size_t depth = 1;
  size_t no_set_until = 0;
  bool crosses = false;
  size_t i = 0;
  for (;;) {
    int32_t c = at(preview, i++);
    if (stops(c, scope)) {
      --i;
      break;
    }
    if (c == '{') {
      Character brace = unit(preview, i - 1, scope);
      crosses |= brace.has_group_close;
      if (brace.end) i = brace.end;
      if (brace.has_slash) break;
    } else if (c == '[') {
      skip_set(preview, &i, &no_set_until, scope);
    } else if (ext_operator(c) && at(preview, i) == '(') {
      ++depth;
      ++i;
    } else if (c == ')' && --depth == 0) {
      return EXTGLOB_OPERATOR;
    }
  }
  return crosses && crossing_close(preview, i, scope) ? EXTGLOB_PREFIX
                                                      : LITERAL;
}

static bool text(int32_t c, enum Scope scope, bool nested) {
  switch (c) {
    case '}':
      return scope == PATTERN;
    case ',':
      return scope != ARM;
    case '|':
    case ')':
      return !nested;
    case '/':
    case '*':
    case '?':
    case '{':
    case '[':
    case '\\':
    case '$':
      return false;
    default:
      return c >= 0;
  }
}

static bool scan_set_member(
  Preview *preview,
  TSLexer *lexer,
  const bool *valid,
  enum Scope scope
) {
  int32_t c = lexer->lookahead;
  if (c == ']' || stops(c, scope) || take_scalar(lexer) < 0) return false;
  if ((c == '!' || c == '^') && valid[SET_NEGATION])
    return emit(lexer, valid, SET_NEGATION);
  lexer->mark_end(lexer);
  if (c == '[' && valid[CLASS_OPEN] && class_end(preview, 0))
    return emit(lexer, valid, CLASS_OPEN);
  if (c == '-') {
    int32_t end = at(preview, 0);
    bool member = end < 0 ||
      end == ']' ||
      stops(end, scope) ||
      (end == '[' && class_end(preview, 1)) ||
      (end == '{' && unit(preview, 0, scope).end);
    if (!member && valid[RANGE_OPERATOR])
      return emit(lexer, valid, RANGE_OPERATOR);
  }
  return emit(lexer, valid, SET_CHARACTER);
}

static bool scan_comment(TSLexer *lexer, const bool *valid) {
  do {
    if (take_scalar(lexer) < 0) return false;
  } while (available(lexer));
  return emit(lexer, valid, COMMENT_TEXT);
}

static bool scan_escape(TSLexer *lexer, const bool *valid, enum Token literal) {
  advance(lexer);
  if (lexer->lookahead == '/' || !available(lexer))
    return emit(lexer, valid, literal);
  return take_scalar(lexer) >= 0 && emit(lexer, valid, ESCAPE);
}

static bool scan_dollar(
  Preview *preview,
  TSLexer *lexer,
  const bool *valid,
  enum Token literal
) {
  advance(lexer);
  if (!preview->suppressed_opens && lexer->lookahead == '{') {
    lexer->mark_end(lexer);
    do {
      if (!read(preview)) break;
    } while (preview->open);
    preview->suppressed_opens = preview->opens_read;
  }
  return emit(lexer, valid, literal);
}

static bool scan_brace(
  Preview *preview,
  TSLexer *lexer,
  const bool *valid,
  enum Scope scope,
  enum Token literal
) {
  if (preview->suppressed_opens) {
    --preview->suppressed_opens;
    return take(lexer, valid, valid[BALANCED_OPEN] ? BALANCED_OPEN : literal);
  }
  if (!read(preview)) return false;
  lexer->mark_end(lexer);
  enum Token kind = brace_kind(preview, scope);
  return emit(lexer, valid, valid[kind] ? kind : literal);
}

static bool scan_set_open(
  Preview *preview,
  TSLexer *lexer,
  const bool *valid,
  enum Scope scope
) {
  advance(lexer);
  lexer->mark_end(lexer);
  size_t end = 0;
  if (!close_set(preview, &end, scope)) return emit(lexer, valid, LITERAL);
  return emit(lexer, valid, scope == ARM ? ARM_SET_OPEN : SET_OPEN);
}

static bool
scan_text(TSLexer *lexer, const bool *valid, enum Scope scope, bool nested) {
  while (!lexer->eof(lexer) && text(lexer->lookahead, scope, nested)) {
    bool prefix = ext_operator(lexer->lookahead);
    if (prefix) lexer->mark_end(lexer);
    if (take_scalar(lexer) < 0) return false;
    if (prefix && lexer->lookahead == '(') return emit(lexer, valid, LITERAL);
  }
  lexer->mark_end(lexer);
  return emit(lexer, valid, LITERAL);
}

static bool scan_operator(
  Preview *preview,
  TSLexer *lexer,
  const bool *valid,
  enum Scope scope,
  bool nested
) {
  int32_t c = lexer->lookahead;
  advance(lexer);
  lexer->mark_end(lexer);
  if (lexer->lookahead == '(') {
    advance(lexer);
    return emit(
      lexer,
      valid,
      nested ? EXTGLOB_OPERATOR : group(preview, scope)
    );
  }
  if (c == '*' && lexer->lookahead == '*' && valid[GLOBSTAR]) {
    advance(lexer);
    if (lexer->lookahead == '/' || lexer->eof(lexer)) {
      lexer->mark_end(lexer);
      return emit(lexer, valid, GLOBSTAR);
    }
  }
  if (c == '*') return emit(lexer, valid, WILDCARD);
  if (c == '?') return emit(lexer, valid, SINGLE_CHARACTER);
  return scan_text(lexer, valid, scope, nested);
}

static bool scan(Preview *preview, TSLexer *lexer, const bool *valid) {
  int32_t c = lexer->lookahead;
  if (valid[ERROR_SENTINEL] || !available(lexer)) return false;
  if (valid[COMMENT_TEXT]) return scan_comment(lexer, valid);
  if (valid[COMMENT_MARKER] && c == '#')
    return take(lexer, valid, COMMENT_MARKER);
  if (valid[NEGATION] && c == '!') return take(lexer, valid, NEGATION);
  if (valid[BRACE_SEPARATOR] && c == ',')
    return take(lexer, valid, BRACE_SEPARATOR);
  bool member = valid[SET_CHARACTER];
  enum Token literal = member ? SET_CHARACTER : LITERAL;
  if (!valid[literal]) return false;
  enum Scope scope = valid[BRACE_SEPARATOR] || valid[ARM_SET_OPEN] ? ARM
    : valid[BALANCED_OPEN]                                         ? BALANCED
                                                                   : PATTERN;
  if (c == '\\') return scan_escape(lexer, valid, literal);
  if (c == '$') return scan_dollar(preview, lexer, valid, literal);
  if (c == '{' && (preview->suppressed_opens || valid[LIST_OPEN]))
    return scan_brace(preview, lexer, valid, scope, literal);
  if (member) return scan_set_member(preview, lexer, valid, scope);
  if (c == '[') return scan_set_open(preview, lexer, valid, scope);
  bool nested = !valid[EXTGLOB_PREFIX];
  if (ext_operator(c))
    return scan_operator(preview, lexer, valid, scope, nested);
  return text(c, scope, nested) && scan_text(lexer, valid, scope, nested);
}

void *tree_sitter_minimatch_external_scanner_create(void) {
  return ts_calloc(1, sizeof(Preview));
}
void tree_sitter_minimatch_external_scanner_destroy(void *payload) {
  Preview *preview = payload;
  if (preview) ts_free(preview->data);
  ts_free(preview);
}
unsigned
tree_sitter_minimatch_external_scanner_serialize(void *payload, char *buffer) {
  const Preview *preview = payload;
  if (!preview || !preview->suppressed_opens) return 0;
  memcpy(buffer, &preview->suppressed_opens, sizeof(uint32_t));
  return sizeof(uint32_t);
}
void tree_sitter_minimatch_external_scanner_deserialize(
  void *payload,
  const char *buffer,
  unsigned length
) {
  Preview *preview = payload;
  if (!preview) return;
  preview->suppressed_opens = 0;
  if (length == sizeof(uint32_t))
    memcpy(&preview->suppressed_opens, buffer, sizeof(uint32_t));
}
bool tree_sitter_minimatch_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid
) {
  Preview *preview = payload;
  if (!preview) return false;
  uint32_t suppressed_opens = preview->suppressed_opens;
  *preview = (Preview){
    .lexer = lexer,
    .data = preview->data,
    .capacity = preview->capacity,
    .suppressed_opens = suppressed_opens,
  };
  if (scan(preview, lexer, valid) && !preview->failed) return true;
  preview->suppressed_opens = suppressed_opens;
  return false;
}
