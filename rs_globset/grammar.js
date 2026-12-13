function path($, component) {
  return choice(
    component,
    seq(
      optional(component),
      repeat1(seq($.path_separator, optional(component))),
    ),
  );
}

function component($, literal) {
  return choice(
    $.globstar,
    repeat1(
      choice(
        literal,
        $.wildcard,
        $.single_character,
        $.escape,
        $.bracket_expression,
        $.brace_list,
      ),
    ),
  );
}

function arm(alternative) {
  return optional(field("alternative", alternative));
}

export default grammar({
  name: "rs_globset",
  extras: () => [],
  externals: ($) => [
    $.literal,
    $._arm_literal,
    $.globstar,
    $.escape,
    $.set_negation,
    $._initial_close,
    $.set_character,
    $._class_open,
    $._range_character,
    $._range_escape,
    $._error_sentinel,
  ],
  rules: {
    pattern: ($) => optional(path($, $.component)),
    component: ($) => component($, $.literal),
    path_separator: () => "/",
    wildcard: () => "*",
    single_character: () => "?",
    brace_list: ($) =>
      seq(
        field("opening", "{"),
        arm($.brace_alternative),
        repeat($._next_arm),
        field("closing", "}"),
      ),
    _next_arm: ($) => seq($.brace_separator, arm($.brace_alternative)),
    brace_separator: () => ",",
    brace_alternative: ($) => path($, alias($._arm_component, $.component)),
    _arm_component: ($) => component($, alias($._arm_literal, $.literal)),
    bracket_expression: ($) =>
      seq(
        field("opening", $.set_open),
        optional(field("negation", $.set_negation)),
        choice(alias($._initial_close, $.set_character), $._set_item),
        repeat($._set_item),
        field("closing", "]"),
      ),
    set_open: () => "[",
    _set_item: ($) =>
      choice($.set_character, $.escape, $.character_range, $.character_class),
    character_class: ($) =>
      seq(
        alias($._class_open, "["),
        ":",
        field("name", $.class_name),
        ":",
        "]",
      ),
    class_name: () => /[a-z]+/,
    character_range: ($) =>
      seq(
        field(
          "start",
          choice(
            alias($._range_character, $.set_character),
            alias($._range_escape, $.escape),
          ),
        ),
        field("operator", $.range_operator),
        field("end", choice($.set_character, $.escape)),
      ),
    range_operator: () => "-",
  },
});
