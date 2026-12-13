[
  (literal)
  (set_character)
] @string.special.path

(path_separator) @punctuation.delimiter

(escape) @string.escape

[
  (wildcard)
  (single_character)
] @character.special

(character_class
  (class_name) @character.special)

[
  (collating_symbol
    (collating_element) @character.special)
  (equivalence_class
    (collating_element) @character.special)
]

(set_negation) @operator

(character_range
  (range_operator) @operator)

([
  (character_class
    ":" @punctuation.delimiter)
  (collating_symbol
    "." @punctuation.delimiter)
  (equivalence_class
    "=" @punctuation.delimiter)
]
  (#not-eq? @punctuation.delimiter ""))

(set_open) @punctuation.bracket

([
  (bracket_expression
    "]" @punctuation.bracket)
  (character_class
    [
      "["
      "]"
    ] @punctuation.bracket)
  (collating_symbol
    [
      "["
      "]"
    ] @punctuation.bracket)
  (equivalence_class
    [
      "["
      "]"
    ] @punctuation.bracket)
]
  (#not-eq? @punctuation.bracket ""))
