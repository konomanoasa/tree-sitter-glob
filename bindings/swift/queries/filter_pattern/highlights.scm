(literal) @string.special.path

((set_character) @string.special.path
  (#not-eq? @string.special.path ""))

(escape) @string.escape

[
  (wildcard)
  (globstar)
] @character.special

(negation) @operator

(character_range
  operator: (range_operator) @operator)

(repetition
  quantifier: (quantifier) @operator)

(path_separator) @punctuation.delimiter

(set_open) @punctuation.bracket

(bracket_expression
  "]" @punctuation.bracket
  (#not-eq? @punctuation.bracket ""))
