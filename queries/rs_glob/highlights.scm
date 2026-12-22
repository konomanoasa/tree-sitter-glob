[
  (literal)
  (set_character)
] @string.special.path

[
  (wildcard)
  (single_character)
  (globstar)
] @character.special

[
  (set_negation)
  (range_operator)
] @operator

(path_separator) @punctuation.delimiter

(set_open) @punctuation.bracket

(bracket_expression
  "]" @punctuation.bracket
  (#not-eq? @punctuation.bracket ""))
