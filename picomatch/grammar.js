function path($, component) {
  return choice(
    component,
    seq(
      optional(component),
      repeat1(seq($.path_separator, optional(component))),
    ),
  );
}

function component($, text) {
  return choice(
    $.globstar,
    repeat1(
      choice(
        text,
        $.wildcard,
        $.single_character,
        $.escape,
        $.quoted,
        $.bracket_expression,
        $.brace_list,
        $.literal_braces,
        $.extglob,
        $.group,
      ),
    ),
  );
}

function arm(alternative) {
  return optional(field("alternative", alternative));
}

function range($, start) {
  return seq(
    field("start", start),
    field("operator", $.range_operator),
    field("end", $._endpoint),
  );
}

export default grammar({
  name: "picomatch",
  extras: () => [],
  externals: ($) => [
    $.negation,
    $._literal,
    $._brace_literal,
    $._group_literal,
    $._quoted_text,
    $.escape,
    $.globstar,
    $._brace_open,
    $._group_open,
    $.extglob_operator,
    $.set_open,
    $.set_negation,
    $._initial_close,
    $.set_character,
    $.range_operator,
    $._error_sentinel,
  ],
  rules: {
    pattern: ($) =>
      seq(
        repeat(field("negation", $.negation)),
        optional(path($, $.component)),
      ),
    component: ($) => component($, $.literal),
    group_literal: ($) => prec.right(repeat1($._group_literal)),
    brace_literal: ($) => prec.right(repeat1($._brace_literal)),
    literal: ($) => prec.right(repeat1($._literal)),
    extglob_open: ($) => seq($.extglob_operator, "("),
    path_separator: () => "/",
    wildcard: () => "*",
    single_character: () => "?",
    quoted: ($) =>
      seq(
        field("opening", '"'),
        repeat(choice(alias($._quoted_text, $.literal), $.escape)),
        field("closing", '"'),
      ),

    brace_list: ($) =>
      seq(
        field("opening", alias($._brace_open, "{")),
        arm($.brace_alternative),
        repeat1($._next_brace_arm),
        field("closing", "}"),
      ),
    _next_brace_arm: ($) => seq($.brace_separator, arm($.brace_alternative)),
    brace_separator: () => ",",
    brace_alternative: ($) => $._brace_path,
    _brace_path: ($) => path($, alias($._brace_component, $.component)),
    _brace_component: ($) => component($, alias($.brace_literal, $.literal)),
    literal_braces: ($) =>
      seq(
        alias($._brace_open, $.literal),
        optional($._brace_path),
        alias("}", $.literal),
      ),

    extglob: ($) =>
      seq(
        field("opening", $.extglob_open),
        arm($.extglob_alternative),
        repeat($._next_extglob_arm),
        field("closing", ")"),
      ),
    _next_extglob_arm: ($) => seq("|", arm($.extglob_alternative)),
    group: ($) =>
      seq(
        field("opening", alias($._group_open, "(")),
        arm(alias($.extglob_alternative, $.group_alternative)),
        repeat($._next_group_arm),
        field("closing", ")"),
      ),
    _next_group_arm: ($) =>
      seq("|", arm(alias($.extglob_alternative, $.group_alternative))),
    extglob_alternative: ($) => path($, alias($._group_component, $.component)),
    _group_component: ($) => component($, alias($.group_literal, $.literal)),

    bracket_expression: ($) =>
      seq(
        field("opening", $.set_open),
        optional(field("negation", $.set_negation)),
        choice(
          alias($._initial_close, $.set_character),
          alias($._initial_range, $.character_range),
          $._member,
        ),
        repeat($._member),
        field("closing", "]"),
      ),
    _member: ($) => choice($._endpoint, $.character_range),
    _endpoint: ($) => choice($.set_character, $.escape),
    character_range: ($) => range($, $._endpoint),
    _initial_range: ($) => range($, alias($._initial_close, $.set_character)),
  },
});
