[
  (literal)
  (set_character)
] @string.special.path

[
  (wildcard)
  (single_character)
] @character.special

[
  (set_negation)
  (range_operator)
] @operator

(set_open) @punctuation.bracket

(bracket_expression
  "]" @punctuation.bracket
  (#not-eq? @punctuation.bracket ""))
