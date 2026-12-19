const scopes = ["pattern", "arm", "balanced"];

function nameIn(scope, rule) {
  return scope === "pattern" ? rule : `_${scope}_${rule}`;
}

function inScope($, scope, rule) {
  const symbol = $[nameIn(scope, rule)];
  return scope === "pattern" ? symbol : alias(symbol, $[rule]);
}

function path($, first, subsequent = first) {
  const tail = seq($.path_separator, optional(subsequent));
  return choice(first, seq(optional(first), repeat1(tail)));
}

function parts($, scope, insideExtglob = false) {
  return choice(
    $.literal,
    $.escape,
    $.wildcard,
    $.single_character,
    inScope($, scope, "bracket_expression"),
    $.brace_list,
    $.brace_sequence,
    inScope($, scope, "extglob"),
    ...(scope === "pattern" ? [] : [$.literal_braces]),
    ...(insideExtglob ? [] : [$.extglob_prefix]),
  );
}

function range($, start) {
  return seq(
    field("start", start),
    field("operator", $.range_operator),
    field("end", $._endpoint),
  );
}

function arm(alternative) {
  return optional(field("alternative", alternative));
}

function list($, alternative, next) {
  return seq(
    field("opening", alias($._list_open, "{")),
    arm(alternative),
    repeat1(next),
    field("closing", "}"),
  );
}

function scopedRules(scope) {
  const next = `_next_${scope}_extglob_arm`;
  return {
    [nameIn(scope, "extglob")]: ($) =>
      seq(
        field("opening", $.extglob_open),
        arm(inScope($, scope, "extglob_alternative")),
        repeat($[next]),
        field("closing", ")"),
      ),
    [next]: ($) => seq("|", arm(inScope($, scope, "extglob_alternative"))),
    [nameIn(scope, "extglob_alternative")]: ($) =>
      repeat1(parts($, scope, true)),
    [nameIn(scope, "bracket_expression")]: ($) => {
      const part = scope === "pattern" ? $._set_part : $._nested_set_part;
      return seq(
        field(
          "opening",
          scope === "arm" ? alias($._arm_set_open, $.set_open) : $.set_open,
        ),
        optional(field("negation", $.set_negation)),
        choice(
          alias($._initial_close, $.set_character),
          alias($._initial_range, $.character_range),
          part,
        ),
        repeat(part),
        field("closing", "]"),
      );
    },
  };
}

export default grammar({
  name: "minimatch",
  extras: () => [],
  externals: ($) => [
    $.comment_marker,
    $.comment_text,
    $.negation,
    $._literal,
    $.escape,
    $.globstar,
    $._list_open,
    $._sequence_open,
    $.brace_separator,
    $._extglob_prefix,
    $.extglob_operator,
    $.set_open,
    $._arm_set_open,
    $.set_negation,
    $._initial_close,
    $.set_character,
    $.range_operator,
    $._class_open,
    $._balanced_open,
    $._error_sentinel,
  ],
  rules: {
    pattern: ($) =>
      choice(
        $.comment,
        seq(
          optional(field("negation", $.negation)),
          optional(path($, $.component)),
        ),
      ),
    comment: ($) => seq($.comment_marker, optional($.comment_text)),
    component: ($) => choice($.globstar, repeat1(parts($, "pattern"))),
    literal: ($) => prec.right(repeat1($._literal)),
    extglob_open: ($) => seq($.extglob_operator, "("),
    path_separator: () => "/",
    wildcard: () => "*",
    single_character: () => "?",

    brace_list: ($) => list($, $.brace_alternative, $._next_brace_arm),
    _next_brace_arm: ($) => seq($.brace_separator, arm($.brace_alternative)),
    brace_alternative: ($) =>
      path(
        $,
        alias($._arm_head, $.component),
        alias($._arm_component, $.component),
      ),
    _arm_head: ($) => repeat1(parts($, "arm")),
    _arm_component: ($) => choice($.globstar, $._arm_head),
    literal_braces: ($) =>
      seq(
        alias($._balanced_open, $.literal),
        optional(
          path(
            $,
            alias($._balanced_head, $.component),
            alias($._balanced_component, $.component),
          ),
        ),
        alias("}", $.literal),
      ),
    _balanced_head: ($) => repeat1(parts($, "balanced")),
    _balanced_component: ($) => choice($.globstar, $._balanced_head),
    brace_sequence: ($) =>
      seq(
        field("opening", alias($._sequence_open, "{")),
        field("start", choice($.integer, $.letter)),
        field("operator", ".."),
        field("end", choice($.integer, $.letter)),
        optional(seq("..", field("step", $.integer))),
        field("closing", "}"),
      ),
    integer: ($) => seq(optional("-"), $.digits),
    digits: () => /[0-9]+/,
    extglob_prefix: ($) => seq($._extglob_prefix, $._prefix_paren),
    _prefix_paren: () => /\(/,
    letter: () => /[a-zA-Z]/,

    ...Object.assign({}, ...scopes.map(scopedRules)),
    _set_part: ($) =>
      choice(
        $._endpoint,
        $.character_range,
        $.character_class,
        $.brace_sequence,
        alias($._set_brace_list, $.brace_list),
      ),
    _nested_set_part: ($) =>
      choice($._set_part, alias($._set_balanced_literals, $.literal_braces)),
    _endpoint: ($) => choice($.set_character, $.escape),
    character_range: ($) => range($, $._endpoint),
    _initial_range: ($) => range($, alias($._initial_close, $.set_character)),
    character_class: ($) =>
      seq(
        alias($._class_open, "["),
        ":",
        field("name", $.class_name),
        ":",
        "]",
      ),
    class_name: () => /[a-z]+/,
    _set_brace_list: ($) =>
      list($, alias($._set_arm, $.brace_alternative), $._next_set_arm),
    _next_set_arm: ($) =>
      seq($.brace_separator, arm(alias($._set_arm, $.brace_alternative))),
    _set_arm_part: ($) =>
      choice($._nested_set_part, alias("]", $.set_character), $.path_separator),
    _set_arm: ($) => repeat1($._set_arm_part),
    _set_balanced_literals: ($) =>
      seq(
        alias($._balanced_open, $.set_character),
        repeat(choice($._set_arm_part, alias(",", $.set_character))),
        alias("}", $.set_character),
      ),
  },
});
