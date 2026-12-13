function range($, start) {
  return seq(
    field("start", start),
    field("operator", $.range_operator),
    field("end", $.set_character),
  );
}

export default grammar({
  name: "rs_glob",
  extras: () => [],
  externals: ($) => [
    $.literal,
    $.globstar,
    $.wildcard,
    $.set_negation,
    $._initial_close,
    $.set_character,
    $.range_operator,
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
        repeat1(
          choice(
            $.literal,
            $.wildcard,
            $.single_character,
            $.bracket_expression,
          ),
        ),
      ),
    path_separator: () => "/",
    single_character: () => "?",
    bracket_expression: ($) =>
      seq(
        field("opening", $.set_open),
        optional(field("negation", $.set_negation)),
        choice(
          alias($._initial_close, $.set_character),
          alias($._initial_range, $.character_range),
          $._set_item,
        ),
        repeat($._set_item),
        field("closing", "]"),
      ),
    set_open: () => "[",
    _set_item: ($) => choice($.set_character, $.character_range),
    character_range: ($) => range($, $.set_character),
    _initial_range: ($) => range($, alias($._initial_close, $.set_character)),
  },
});
