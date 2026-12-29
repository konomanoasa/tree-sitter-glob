(literal) @string.special.path

((set_character) @string.special.path
  (#not-eq? @string.special.path ""))

([
  (wildcard)
  (single_character)
  (globstar)
] @character.special
  (#not-eq? @character.special ""))

(range_operator) @operator

(path_separator) @punctuation.delimiter

(set_open) @punctuation.bracket

(bracket_expression
  "]" @punctuation.bracket
  (#not-eq? @punctuation.bracket ""))
