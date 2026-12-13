#if defined(TEST_PEP639_GLOB)
#include "../pep639_glob/src/scanner.c"
#elif defined(TEST_PICOMATCH)
#include "../picomatch/src/scanner.c"
#elif defined(TEST_POSIX_FNMATCH)
#include "../posix_fnmatch/src/scanner.c"
#elif defined(TEST_POSIX_GLOB)
#include "../posix_glob/src/scanner.c"
#elif defined(TEST_PY_FNMATCH)
#include "../py_fnmatch/src/scanner.c"
#elif defined(TEST_PY_GLOB)
#include "../py_glob/src/scanner.c"
#elif defined(TEST_RS_GLOB)
#include "../rs_glob/src/scanner.c"
#elif defined(TEST_RS_GLOBSET)
#include "../rs_globset/src/scanner.c"
#elif defined(TEST_TSC_GLOB)
#include "../tsc_glob/src/scanner.c"
#else
#include "../minimatch/src/scanner.c"
#endif
#include <assert.h>
#include <string.h>

#ifdef TREE_SITTER_REUSE_ALLOCATOR
#include <stdlib.h>
void *(*ts_current_malloc)(size_t) = malloc;
void *(*ts_current_calloc)(size_t, size_t) = calloc;
void *(*ts_current_realloc)(void *, size_t) = realloc;
void (*ts_current_free)(void *) = free;
#endif

typedef struct {
  TSLexer lexer;
  const char *input;
  size_t length;
  size_t offset;
  size_t end;
} Input;

static void mock_advance(TSLexer *lexer, bool skip) {
  (void)skip;
  Input *input = (Input *)lexer;
  assert(input->offset < input->length);
  ++input->offset;
  lexer->lookahead =
    input->offset < input->length ? input->input[input->offset] : 0;
}

static void mock_mark_end(TSLexer *lexer) {
  Input *input = (Input *)lexer;
  input->end = input->offset;
}

static bool mock_eof(const TSLexer *lexer) {
  const Input *input = (const Input *)lexer;
  return input->offset == input->length;
}

static Input source_with_length(const char *text, size_t length) {
  return (
    Input
  ){.lexer =
      {.advance = mock_advance,
        .mark_end = mock_mark_end,
        .eof = mock_eof,
        .lookahead = text[0]},
    .input = text,
    .length = length};
}

static Input source(const char *text) {
  return source_with_length(text, strlen(text));
}

#if defined(TREE_SITTER_REUSE_ALLOCATOR) && \
  (defined(TEST_MINIMATCH) || defined(TEST_PICOMATCH))
static unsigned allocations;

static void *limited_realloc(void *data, size_t size) {
  if (allocations == 0) return NULL;
  --allocations;
  return realloc(data, size);
}
#endif

#if defined(TEST_PEP639_GLOB)
static void
globstar_requires_a_whole_component_after_restoring_the_scanner(void) {
  void *scanner = tree_sitter_pep639_glob_external_scanner_create();
  const bool component[TOKEN_COUNT] = {[GLOBSTAR] = true};
  Input input = source("**/x");
  assert(tree_sitter_pep639_glob_external_scanner_scan(
    scanner,
    &input.lexer,
    component
  ));
  assert(input.lexer.result_symbol == GLOBSTAR && input.offset == 2);
  char state[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  unsigned size =
    tree_sitter_pep639_glob_external_scanner_serialize(scanner, state);
  assert(size == 0);
  tree_sitter_pep639_glob_external_scanner_destroy(scanner);
  scanner = tree_sitter_pep639_glob_external_scanner_create();
  tree_sitter_pep639_glob_external_scanner_deserialize(scanner, state, size);
  input = source("**x");
  assert(!tree_sitter_pep639_glob_external_scanner_scan(
    scanner,
    &input.lexer,
    component
  ));
  tree_sitter_pep639_glob_external_scanner_destroy(scanner);
}
#elif defined(TEST_PICOMATCH)
static void nested_delimiters_leave_the_extglob_opener_at_two_bytes(void) {
  const bool valid[TOKEN_COUNT] = {
    [EXTGLOB_OPEN] = true,
    [NEGATION] = true,
    [LITERAL] = true,
  };
  void *scanner = tree_sitter_picomatch_external_scanner_create();
  Input input = source("!({a,b}|[)]|\")\")suffix");
  assert(
    tree_sitter_picomatch_external_scanner_scan(scanner, &input.lexer, valid)
  );
  assert(input.lexer.result_symbol == EXTGLOB_OPEN && input.end == 2);
  assert(input.offset == input.length - strlen("suffix"));
  char state[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  unsigned size =
    tree_sitter_picomatch_external_scanner_serialize(scanner, state);
  assert(size == 0);
  tree_sitter_picomatch_external_scanner_destroy(scanner);
  scanner = tree_sitter_picomatch_external_scanner_create();
  tree_sitter_picomatch_external_scanner_deserialize(scanner, state, size);
  input = source("!([)]|\")\"");
  assert(
    tree_sitter_picomatch_external_scanner_scan(scanner, &input.lexer, valid)
  );
  assert(input.lexer.result_symbol == LITERAL && input.end == 2);
  tree_sitter_picomatch_external_scanner_destroy(scanner);
}

static void restored_scanner_checks_openers_beside_an_unclosed_one(void) {
  const bool path[TOKEN_COUNT] = {[GROUP_OPEN] = true, [LITERAL] = true};
  const bool alternative[TOKEN_COUNT] =
    {[BRACE_OPEN] = true, [GROUP_OPEN] = true, [GROUP_LITERAL] = true};
  void *scanner = tree_sitter_picomatch_external_scanner_create();
  Input input = source("({(a))");
  assert(
    tree_sitter_picomatch_external_scanner_scan(scanner, &input.lexer, path)
  );
  assert(input.lexer.result_symbol == GROUP_OPEN && input.end == 1);
  assert(input.offset == input.length);
  char state[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  unsigned size =
    tree_sitter_picomatch_external_scanner_serialize(scanner, state);
  assert(size == 1);
  tree_sitter_picomatch_external_scanner_destroy(scanner);
  scanner = tree_sitter_picomatch_external_scanner_create();
  tree_sitter_picomatch_external_scanner_deserialize(scanner, state, size);
  input = source("{(a))");
  assert(tree_sitter_picomatch_external_scanner_scan(
    scanner,
    &input.lexer,
    alternative
  ));
  assert(input.lexer.result_symbol == GROUP_LITERAL && input.end == 1);
  input = source("(a))");
  assert(tree_sitter_picomatch_external_scanner_scan(
    scanner,
    &input.lexer,
    alternative
  ));
  assert(input.lexer.result_symbol == GROUP_OPEN && input.end == 1);
  input = source("a");
  assert(
    tree_sitter_picomatch_external_scanner_scan(scanner, &input.lexer, path)
  );
  assert(tree_sitter_picomatch_external_scanner_serialize(scanner, state) == 0);
  tree_sitter_picomatch_external_scanner_destroy(scanner);
}

#ifdef TREE_SITTER_REUSE_ALLOCATOR
static void failed_allocations_leave_the_scanner_usable(void) {
  const bool path[TOKEN_COUNT] = {[GROUP_OPEN] = true, [LITERAL] = true};
  const char *patterns[] = {"((((((((((((((((", "([(((((((((((((((("};
  void *scanner = tree_sitter_picomatch_external_scanner_create();
  for (size_t i = 0; i < sizeof(patterns) / sizeof(*patterns); ++i) {
    for (unsigned limit = 0; limit < 4; ++limit) {
      allocations = limit;
      ts_current_realloc = limited_realloc;
      Input input = source(patterns[i]);
      tree_sitter_picomatch_external_scanner_scan(scanner, &input.lexer, path);
      ts_current_realloc = realloc;
      input = source("(a)");
      assert(
        tree_sitter_picomatch_external_scanner_scan(scanner, &input.lexer, path)
      );
      assert(input.lexer.result_symbol == GROUP_OPEN && input.end == 1);
    }
  }
  tree_sitter_picomatch_external_scanner_destroy(scanner);
}
#endif
#elif defined(TEST_POSIX_FNMATCH)
static void posix_set_lookahead_preserves_later_candidates(void) {
  const bool part[TOKEN_COUNT] = {
    [LITERAL] = true,
    [SET_OPEN] = true,
  };
  void *scanner = tree_sitter_posix_fnmatch_external_scanner_create();
  Input input = source("[!][:X2:]/]x");
  assert(
    tree_sitter_posix_fnmatch_external_scanner_scan(scanner, &input.lexer, part)
  );
  assert(input.lexer.result_symbol == SET_OPEN);
  assert(input.end == 1 && input.offset == 10);
  input = source("[[[:digit:]");
  assert(
    tree_sitter_posix_fnmatch_external_scanner_scan(scanner, &input.lexer, part)
  );
  assert(input.lexer.result_symbol == LITERAL && input.end == 1);
  assert(input.offset == input.length);
  char state[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  unsigned size =
    tree_sitter_posix_fnmatch_external_scanner_serialize(scanner, state);
  assert(size > 0 && size <= sizeof(state));
  tree_sitter_posix_fnmatch_external_scanner_destroy(scanner);
  scanner = tree_sitter_posix_fnmatch_external_scanner_create();
  tree_sitter_posix_fnmatch_external_scanner_deserialize(scanner, state, size);
  input = source("[[:digit:]");
  assert(
    tree_sitter_posix_fnmatch_external_scanner_scan(scanner, &input.lexer, part)
  );
  assert(input.lexer.result_symbol == LITERAL && input.offset == 1);
  input = source("[:digit:]");
  assert(
    tree_sitter_posix_fnmatch_external_scanner_scan(scanner, &input.lexer, part)
  );
  assert(input.lexer.result_symbol == SET_OPEN && input.end == 1);
  tree_sitter_posix_fnmatch_external_scanner_deserialize(scanner, NULL, 0);
  input = source("[[:digit:]]");
  assert(
    tree_sitter_posix_fnmatch_external_scanner_scan(scanner, &input.lexer, part)
  );
  assert(input.lexer.result_symbol == SET_OPEN && input.offset == 10);
  tree_sitter_posix_fnmatch_external_scanner_destroy(scanner);
}

static void posix_escape_distinguishes_eof_from_nul(void) {
  const bool part[TOKEN_COUNT] = {[LITERAL] = true, [ESCAPE] = true};
  void *scanner = tree_sitter_posix_fnmatch_external_scanner_create();
  Input input = source("\\");
  assert(
    tree_sitter_posix_fnmatch_external_scanner_scan(scanner, &input.lexer, part)
  );
  assert(input.lexer.result_symbol == LITERAL && input.offset == 1);
  input = source_with_length("\\\0*", 3);
  assert(!tree_sitter_posix_fnmatch_external_scanner_scan(
    scanner,
    &input.lexer,
    part
  ));
  assert(input.offset == 1);
  tree_sitter_posix_fnmatch_external_scanner_destroy(scanner);
}
#elif defined(TEST_POSIX_GLOB)
static void posix_glob_limits_lookahead_to_the_current_component(void) {
  const bool part[TOKEN_COUNT] = {
    [LITERAL] = true,
    [SET_OPEN] = true,
    [PATH_SEPARATOR] = true,
  };
  const char *patterns[] = {
    "[a/[b]",
    "[a-/[b]",
    "[[:di/[b]",
    "[[.ab/[b]",
    "[[=ab/[b]",
    "[[[:digit:]/[b]",
  };
  for (size_t i = 0; i < sizeof(patterns) / sizeof(*patterns); ++i) {
    void *scanner = tree_sitter_posix_glob_external_scanner_create();
    Input input = source(patterns[i]);
    assert(
      tree_sitter_posix_glob_external_scanner_scan(scanner, &input.lexer, part)
    );
    assert(input.lexer.result_symbol == LITERAL && input.end == 1);
    assert(input.offset == strcspn(patterns[i], "/"));
    char state[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
    unsigned size =
      tree_sitter_posix_glob_external_scanner_serialize(scanner, state);
    assert(size == 5);
    tree_sitter_posix_glob_external_scanner_deserialize(scanner, state, size);
    input = source("/[b]");
    assert(
      tree_sitter_posix_glob_external_scanner_scan(scanner, &input.lexer, part)
    );
    assert(input.lexer.result_symbol == PATH_SEPARATOR && input.offset == 1);
    size = tree_sitter_posix_glob_external_scanner_serialize(scanner, state);
    assert(size == 0);
    tree_sitter_posix_glob_external_scanner_deserialize(scanner, state, size);
    input = source("[b]");
    assert(
      tree_sitter_posix_glob_external_scanner_scan(scanner, &input.lexer, part)
    );
    assert(input.lexer.result_symbol == SET_OPEN && input.end == 1);
    tree_sitter_posix_glob_external_scanner_destroy(scanner);
  }
}

static void posix_glob_distinguishes_component_end_from_nul(void) {
  const bool part[TOKEN_COUNT] = {[LITERAL] = true, [ESCAPE] = true};
  void *scanner = tree_sitter_posix_glob_external_scanner_create();
  Input input = source("\\/a");
  assert(
    tree_sitter_posix_glob_external_scanner_scan(scanner, &input.lexer, part)
  );
  assert(input.lexer.result_symbol == LITERAL && input.offset == 1);
  input = source_with_length("\\\0/a", 4);
  assert(
    !tree_sitter_posix_glob_external_scanner_scan(scanner, &input.lexer, part)
  );
  assert(input.offset == 1);
  tree_sitter_posix_glob_external_scanner_destroy(scanner);
}
#elif defined(TEST_PY_FNMATCH)
static void fnmatch_set_lookahead_crosses_nul_and_slashes_once(void) {
  const bool part[TOKEN_COUNT] = {
    [LITERAL] = true,
    [SET_OPEN] = true,
    [UNMATCHED_OPEN] = true,
  };
  void *scanner = tree_sitter_py_fnmatch_external_scanner_create();
  Input input = source_with_length("[!]\0/]x", 7);
  assert(
    tree_sitter_py_fnmatch_external_scanner_scan(scanner, &input.lexer, part)
  );
  assert(input.lexer.result_symbol == SET_OPEN);
  assert(input.end == 1 && input.offset == 5);
  char state[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  unsigned size =
    tree_sitter_py_fnmatch_external_scanner_serialize(scanner, state);
  assert(size == 0);
  tree_sitter_py_fnmatch_external_scanner_destroy(scanner);
  scanner = tree_sitter_py_fnmatch_external_scanner_create();
  tree_sitter_py_fnmatch_external_scanner_deserialize(scanner, state, size);
  input = source("[a/[?");
  assert(
    tree_sitter_py_fnmatch_external_scanner_scan(scanner, &input.lexer, part)
  );
  assert(input.lexer.result_symbol == UNMATCHED_OPEN);
  assert(input.end == 1 && input.offset == input.length);
  const bool suffix[TOKEN_COUNT] = {[LITERAL] = true};
  input = source("[?");
  assert(
    tree_sitter_py_fnmatch_external_scanner_scan(scanner, &input.lexer, suffix)
  );
  assert(input.lexer.result_symbol == LITERAL && input.offset == 1);
  tree_sitter_py_fnmatch_external_scanner_destroy(scanner);
}
#elif defined(TEST_PY_GLOB)
static void
set_lookahead_crosses_nul_but_stops_at_the_component_boundary(void) {
  const bool part[TOKEN_COUNT] = {
    [LITERAL] = true,
    [SET_OPEN] = true,
    [UNMATCHED_OPEN] = true,
  };
  void *scanner = tree_sitter_py_glob_external_scanner_create();
  Input input = source_with_length("[!\0?]", 5);
  assert(
    tree_sitter_py_glob_external_scanner_scan(scanner, &input.lexer, part)
  );
  assert(input.lexer.result_symbol == SET_OPEN);
  assert(input.end == 1 && input.offset == 4);
  char state[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  unsigned size =
    tree_sitter_py_glob_external_scanner_serialize(scanner, state);
  assert(size == 0);
  tree_sitter_py_glob_external_scanner_destroy(scanner);
  scanner = tree_sitter_py_glob_external_scanner_create();
  tree_sitter_py_glob_external_scanner_deserialize(scanner, state, size);
  input = source("[!]/x]");
  assert(
    tree_sitter_py_glob_external_scanner_scan(scanner, &input.lexer, part)
  );
  assert(input.lexer.result_symbol == UNMATCHED_OPEN);
  assert(input.end == 1 && input.offset == 3);
  const bool suffix[TOKEN_COUNT] = {[LITERAL] = true};
  input = source("[abc");
  assert(
    tree_sitter_py_glob_external_scanner_scan(scanner, &input.lexer, suffix)
  );
  assert(input.lexer.result_symbol == LITERAL && input.offset == 1);
  tree_sitter_py_glob_external_scanner_destroy(scanner);
}
#elif defined(TEST_RS_GLOB)
static void restored_scanner_uses_only_the_current_grammar_context(void) {
  void *scanner = tree_sitter_rs_glob_external_scanner_create();
  const bool component[TOKEN_COUNT] = {[GLOBSTAR] = true, [WILDCARD] = true};
  Input input = source("**/");
  assert(
    tree_sitter_rs_glob_external_scanner_scan(scanner, &input.lexer, component)
  );
  assert(input.lexer.result_symbol == GLOBSTAR && input.offset == 2);
  char state[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  unsigned size =
    tree_sitter_rs_glob_external_scanner_serialize(scanner, state);
  assert(size == 0);
  tree_sitter_rs_glob_external_scanner_destroy(scanner);
  scanner = tree_sitter_rs_glob_external_scanner_create();
  tree_sitter_rs_glob_external_scanner_deserialize(scanner, state, size);
  const bool suffix[TOKEN_COUNT] = {[WILDCARD] = true};
  input = source("**/");
  assert(
    !tree_sitter_rs_glob_external_scanner_scan(scanner, &input.lexer, suffix)
  );
  input = source("*x");
  assert(
    tree_sitter_rs_glob_external_scanner_scan(scanner, &input.lexer, suffix)
  );
  assert(input.lexer.result_symbol == WILDCARD && input.offset == 1);
  input = source("");
  assert(
    !tree_sitter_rs_glob_external_scanner_scan(scanner, &input.lexer, component)
  );
  tree_sitter_rs_glob_external_scanner_destroy(scanner);
}
#elif defined(TEST_RS_GLOBSET)
static void range_and_class_lookahead_leave_only_the_opener_in_the_token(void) {
  const bool member[TOKEN_COUNT] = {
    [SET_CHARACTER] = true,
    [CLASS_OPEN] = true,
    [RANGE_CHARACTER] = true,
  };
  void *scanner = tree_sitter_rs_globset_external_scanner_create();
  Input input = source("z-a]");
  assert(
    !tree_sitter_rs_globset_external_scanner_scan(scanner, &input.lexer, member)
  );
  input = source("a-z]");
  assert(
    tree_sitter_rs_globset_external_scanner_scan(scanner, &input.lexer, member)
  );
  assert(input.lexer.result_symbol == RANGE_CHARACTER && input.end == 1);
  char state[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  unsigned size =
    tree_sitter_rs_globset_external_scanner_serialize(scanner, state);
  assert(size == 0);
  tree_sitter_rs_globset_external_scanner_destroy(scanner);
  scanner = tree_sitter_rs_globset_external_scanner_create();
  tree_sitter_rs_globset_external_scanner_deserialize(scanner, state, size);
  input = source("[:xdigit:]]");
  assert(
    tree_sitter_rs_globset_external_scanner_scan(scanner, &input.lexer, member)
  );
  assert(input.lexer.result_symbol == CLASS_OPEN && input.end == 1);
  tree_sitter_rs_globset_external_scanner_destroy(scanner);
}
#elif defined(TEST_TSC_GLOB)
static void globstar_leaves_the_separator_and_literal_reads_through_nul(void) {
  void *scanner = tree_sitter_tsc_glob_external_scanner_create();
  const bool valid[TOKEN_COUNT] = {[GLOBSTAR] = true, [LITERAL] = true};
  Input input = source("**\\dir");
  assert(
    tree_sitter_tsc_glob_external_scanner_scan(scanner, &input.lexer, valid)
  );
  assert(input.lexer.result_symbol == GLOBSTAR && input.offset == 2);
  assert(input.lexer.lookahead == '\\');

  char state[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  unsigned size =
    tree_sitter_tsc_glob_external_scanner_serialize(scanner, state);
  assert(size == 0);
  tree_sitter_tsc_glob_external_scanner_destroy(scanner);
  scanner = tree_sitter_tsc_glob_external_scanner_create();
  tree_sitter_tsc_glob_external_scanner_deserialize(scanner, state, size);
  input = source_with_length("\0x?", 3);
  assert(
    tree_sitter_tsc_glob_external_scanner_scan(scanner, &input.lexer, valid)
  );
  assert(input.lexer.result_symbol == LITERAL && input.offset == 2);
  assert(input.lexer.lookahead == '?');
  tree_sitter_tsc_glob_external_scanner_destroy(scanner);
}
#else
static void restored_dollar_state_suppresses_only_enclosed_openers(void) {
  const bool valid[TOKEN_COUNT] = {[LITERAL] = true, [LIST_OPEN] = true};
  void *scanner = tree_sitter_minimatch_external_scanner_create();
  Input input = source("\x24{a,{b,c}}{d,e}");
  assert(
    tree_sitter_minimatch_external_scanner_scan(scanner, &input.lexer, valid)
  );
  assert(input.lexer.result_symbol == LITERAL && input.end == 1);
  char state[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  unsigned size =
    tree_sitter_minimatch_external_scanner_serialize(scanner, state);
  assert(size == sizeof(uint32_t));
  tree_sitter_minimatch_external_scanner_destroy(scanner);

  scanner = tree_sitter_minimatch_external_scanner_create();
  tree_sitter_minimatch_external_scanner_deserialize(scanner, state, size);
  input = source("{a,{b,c}}{d,e}");
  assert(
    tree_sitter_minimatch_external_scanner_scan(scanner, &input.lexer, valid)
  );
  assert(input.lexer.result_symbol == LITERAL && input.offset == 1);
  input = source("{b,c}}{d,e}");
  assert(
    tree_sitter_minimatch_external_scanner_scan(scanner, &input.lexer, valid)
  );
  assert(input.lexer.result_symbol == LITERAL && input.offset == 1);
  assert(tree_sitter_minimatch_external_scanner_serialize(scanner, state) == 0);
  input = source("{d,e}");
  assert(
    tree_sitter_minimatch_external_scanner_scan(scanner, &input.lexer, valid)
  );
  assert(input.lexer.result_symbol == LIST_OPEN && input.end == 1);
  tree_sitter_minimatch_external_scanner_destroy(scanner);
}

static void group_previews_leave_only_the_opener_in_the_token(void) {
  enum { BODY_LENGTH = 2048 };
  char text[BODY_LENGTH + 4] = "@(";
  memset(text + 2, 'x', BODY_LENGTH);
  text[BODY_LENGTH + 2] = ')';
  const bool valid[TOKEN_COUNT] =
    {[EXTGLOB_OPEN] = true, [EXTGLOB_PREFIX] = true, [LITERAL] = true};
  void *scanner = tree_sitter_minimatch_external_scanner_create();
  Input input = source(text);
  assert(
    tree_sitter_minimatch_external_scanner_scan(scanner, &input.lexer, valid)
  );
  assert(input.lexer.result_symbol == EXTGLOB_OPEN && input.end == 2);
  input = source("@({[)],{x/),y)}}");
  assert(
    tree_sitter_minimatch_external_scanner_scan(scanner, &input.lexer, valid)
  );
  assert(input.lexer.result_symbol == EXTGLOB_PREFIX && input.end == 2);
  char state[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  assert(tree_sitter_minimatch_external_scanner_serialize(scanner, state) == 0);
  input = source("@(x");
  assert(
    tree_sitter_minimatch_external_scanner_scan(scanner, &input.lexer, valid)
  );
  assert(input.lexer.result_symbol == LITERAL && input.end == 2);
  tree_sitter_minimatch_external_scanner_destroy(scanner);
}

#ifdef TREE_SITTER_REUSE_ALLOCATOR
static void failed_allocations_reject_the_token(void) {
  const bool valid[TOKEN_COUNT] = {[LITERAL] = true, [LIST_OPEN] = true};
  char text[201] = "";
  memset(text, '{', sizeof(text) - 1);
  for (unsigned limit = 0; limit < 3; ++limit) {
    void *scanner = tree_sitter_minimatch_external_scanner_create();
    allocations = limit;
    ts_current_realloc = limited_realloc;
    Input input = source(text);
    assert(
      !tree_sitter_minimatch_external_scanner_scan(scanner, &input.lexer, valid)
    );
    ts_current_realloc = realloc;
    input = source("{a,b}");
    assert(
      tree_sitter_minimatch_external_scanner_scan(scanner, &input.lexer, valid)
    );
    assert(input.lexer.result_symbol == LIST_OPEN && input.end == 1);
    tree_sitter_minimatch_external_scanner_destroy(scanner);
  }
}
#endif
#endif

int main(void) {
#if defined(TEST_PEP639_GLOB)
  globstar_requires_a_whole_component_after_restoring_the_scanner();
#elif defined(TEST_PICOMATCH)
  nested_delimiters_leave_the_extglob_opener_at_two_bytes();
  restored_scanner_checks_openers_beside_an_unclosed_one();
#ifdef TREE_SITTER_REUSE_ALLOCATOR
  failed_allocations_leave_the_scanner_usable();
#endif
#elif defined(TEST_POSIX_FNMATCH)
  posix_set_lookahead_preserves_later_candidates();
  posix_escape_distinguishes_eof_from_nul();
#elif defined(TEST_POSIX_GLOB)
  posix_glob_limits_lookahead_to_the_current_component();
  posix_glob_distinguishes_component_end_from_nul();
#elif defined(TEST_PY_FNMATCH)
  fnmatch_set_lookahead_crosses_nul_and_slashes_once();
#elif defined(TEST_PY_GLOB)
  set_lookahead_crosses_nul_but_stops_at_the_component_boundary();
#elif defined(TEST_RS_GLOB)
  restored_scanner_uses_only_the_current_grammar_context();
#elif defined(TEST_RS_GLOBSET)
  range_and_class_lookahead_leave_only_the_opener_in_the_token();
#elif defined(TEST_TSC_GLOB)
  globstar_leaves_the_separator_and_literal_reads_through_nul();
#else
  restored_dollar_state_suppresses_only_enclosed_openers();
  group_previews_leave_only_the_opener_in_the_token();
#ifdef TREE_SITTER_REUSE_ALLOCATOR
  failed_allocations_reject_the_token();
#endif
#endif
  return 0;
}
