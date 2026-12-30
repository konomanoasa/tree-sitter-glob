function range($, characters) {
  return seq(
    field("start", alias(characters, $.set_character)),
    field("operator", $.range_operator),
    field("end", alias(characters, $.set_character)),
  );
}

export default grammar({
  name: "filter_pattern",
  extras: () => [],
  externals: ($) => [$.negation, $.literal, $._error_sentinel],
  rules: {
    pattern: ($) =>
      seq(
        optional(field("negation", $.negation)),
        optional($.component),
        repeat(seq($.path_separator, optional($.component))),
      ),
    component: ($) =>
      repeat1(choice($.wildcard, $.globstar, $._atom, $.repetition)),
    _atom: ($) => choice($.literal, $.bracket_expression, $.escape),
    repetition: ($) =>
      seq(field("operand", $._atom), field("quantifier", $.quantifier)),
    quantifier: () => /[?+]/,
    wildcard: () => "*",
    globstar: () => "**",
    path_separator: () => "/",
    escape: () => token(seq("\\", choice("*", "?", "+", "[", "]", "!", "\\"))),
    bracket_expression: ($) =>
      seq(
        field("opening", $.set_open),
        repeat1(
          choice(
            alias(choice($._digit, $._lower, $._upper), $.set_character),
            $.character_range,
          ),
        ),
        field("closing", "]"),
      ),
    set_open: () => "[",
    _digit: () => /[0-9]/,
    _lower: () => /[a-z]/,
    _upper: () => /[A-Z]/,
    character_range: ($) =>
      choice(range($, $._digit), range($, $._lower), range($, $._upper)),
    range_operator: () => "-",
  },
});
