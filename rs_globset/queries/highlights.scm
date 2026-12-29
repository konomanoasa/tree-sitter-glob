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

(character_class
  (class_name) @character.special)

(set_negation) @operator

(character_range
  (range_operator) @operator)

(path_separator) @punctuation.delimiter

(brace_list
  (brace_separator) @punctuation.delimiter)

(character_class
  ":" @punctuation.delimiter)

(set_open) @punctuation.bracket

([
  (brace_list
    [
      "{"
      "}"
    ] @punctuation.bracket)
  (bracket_expression
    "]" @punctuation.bracket)
  (character_class
    [
      "["
      "]"
    ] @punctuation.bracket)
]
  (#not-eq? @punctuation.bracket ""))
