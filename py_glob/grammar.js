function range($, start) {
  return seq(
    field("start", start),
    field("operator", $.range_operator),
    field("end", $.set_character),
  );
}

export default grammar({
  name: "py_glob",
  extras: () => [],
  externals: ($) => [
    $._literal,
    $.set_open,
    $._unmatched_open,
    $.set_negation,
    $.set_character,
    $.range_operator,
    $.globstar,
    $._error_sentinel,
  ],
  rules: {
    pattern: ($) =>
      seq(
        optional($.component),
        repeat(seq($.path_separator, optional($.component))),
      ),
    component: ($) =>
      choice(
        $.globstar,
        repeat1($._part),
        seq(
          repeat($._part),
          alias($._unmatched_literal, $.literal),
          repeat($._plain),
        ),
      ),
    path_separator: () => "/",
    _literal_run: ($) => prec.right(repeat1($._literal)),
    literal: ($) => prec.right($._literal_run),
    _unmatched_literal: ($) =>
      prec.right(
        seq(
          optional($._literal_run),
          $._unmatched_open,
          optional($._literal_run),
        ),
      ),
    _part: ($) => choice($._plain, $.bracket_expression),
    _plain: ($) => choice($.literal, $.wildcard, $.single_character),
    wildcard: () => "*",
    single_character: () => "?",
    bracket_expression: ($) =>
      seq(
        field("opening", $.set_open),
        optional(field("negation", $.set_negation)),
        choice(
          alias("]", $.set_character),
          alias($._initial_range, $.character_range),
          $._set_item,
        ),
        repeat($._set_item),
        field("closing", "]"),
      ),
    _set_item: ($) => choice($.set_character, $.character_range),
    character_range: ($) => range($, $.set_character),
    _initial_range: ($) => range($, alias("]", $.set_character)),
  },
});
