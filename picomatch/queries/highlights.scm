[
  (literal)
  (set_character)
] @string.special.path

(escape) @string.escape

[
  (wildcard)
  (single_character)
  (globstar)
] @character.special

[
  (negation)
  (extglob_operator)
  (set_negation)
] @operator

(character_range
  (range_operator) @operator)

([
  (extglob
    "|" @operator)
  (group
    "|" @operator)
]
  (#not-eq? @operator ""))

(path_separator) @punctuation.delimiter

(brace_list
  (brace_separator) @punctuation.delimiter)

((quoted
  "\"" @punctuation.delimiter)
  (#not-eq? @punctuation.delimiter ""))

(set_open) @punctuation.bracket

([
  (bracket_expression
    "]" @punctuation.bracket)
  (brace_list
    [
      "{"
      "}"
    ] @punctuation.bracket)
  (group
    [
      "("
      ")"
    ] @punctuation.bracket)
  (extglob_open
    "(" @punctuation.bracket)
  (extglob
    ")" @punctuation.bracket)
]
  (#not-eq? @punctuation.bracket ""))
