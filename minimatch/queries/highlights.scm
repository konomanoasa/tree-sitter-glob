[
  (comment_marker)
  (comment_text)
] @comment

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

(brace_sequence
  [
    (letter) @string.special.path
    (integer
      [
        "-"
        (digits)
      ] @number)
    ".." @operator
  ])

(character_class
  [
    (class_name) @character.special
    ":" @punctuation.delimiter
  ])

[
  (negation)
  (set_negation)
  (range_operator)
] @operator

(extglob_open
  (extglob_operator) @operator)

(extglob
  "|" @operator)

(path_separator) @punctuation.delimiter

((brace_list
  (brace_separator) @punctuation.delimiter)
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
  (brace_list
    [
      "{"
      "}"
    ] @punctuation.bracket)
  (brace_sequence
    [
      "{"
      "}"
    ] @punctuation.bracket)
  (extglob_open
    "(" @punctuation.bracket)
  (extglob
    ")" @punctuation.bracket)
]
  (#not-eq? @punctuation.bracket ""))
