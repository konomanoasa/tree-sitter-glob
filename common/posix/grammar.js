function range($, start) {
  return seq(
    field("start", start),
    field("operator", $.range_operator),
    field("end", $._endpoint),
  );
}

export function patternTokens($) {
  return [
    $._literal,
    $.escape,
    $.set_open,
    $.set_negation,
    $.set_character,
    $.range_operator,
    $._class_open,
    $._symbol_open,
    $._equivalence_open,
    $.class_name,
    $._symbol_element,
    $._equivalence_element,
  ];
}

export const patternRules = {
  literal: ($) => prec.right(repeat1($._literal)),
  _part: ($) =>
    choice(
      $.literal,
      $.escape,
      $.wildcard,
      $.single_character,
      $.bracket_expression,
    ),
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
  _set_item: ($) =>
    choice(
      $._endpoint,
      $.character_range,
      $.character_class,
      $.equivalence_class,
    ),
  _endpoint: ($) => choice($.set_character, $.collating_symbol),
  character_range: ($) => range($, $._endpoint),
  _initial_range: ($) => range($, alias("]", $.set_character)),
  character_class: ($) =>
    seq(alias($._class_open, "["), ":", field("name", $.class_name), ":", "]"),
  collating_symbol: ($) =>
    seq(
      alias($._symbol_open, "["),
      ".",
      field("element", alias($._symbol_element, $.collating_element)),
      ".",
      "]",
    ),
  equivalence_class: ($) =>
    seq(
      alias($._equivalence_open, "["),
      "=",
      field("element", alias($._equivalence_element, $.collating_element)),
      "=",
      "]",
    ),
};
