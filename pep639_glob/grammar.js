import { pep639Alphanumeric } from "../unicode/characters.js";

function setCharacter($) {
  return alias(
    choice($._bmp_set_character, $._supplementary_set_character, $._hyphen),
    $.set_character,
  );
}

export default grammar({
  name: "pep639_glob",
  extras: () => [],
  externals: ($) => [
    $.literal,
    $._supplementary_set_character,
    $.globstar,
    $._error_sentinel,
  ],
  rules: {
    pattern: ($) =>
      seq($.component, repeat(seq($.path_separator, optional($.component)))),
    component: ($) =>
      choice(
        $.globstar,
        seq(alias("..", $.literal), $._operator, repeat($._part)),
        repeat1($._part),
      ),
    _part: ($) => choice($.literal, $._operator),
    _operator: ($) =>
      choice($.wildcard, $.single_character, $.bracket_expression),
    literal: () => new RegExp(`[${pep639Alphanumeric} ._-]+`, "u"),
    path_separator: () => "/",
    wildcard: () => "*",
    single_character: () => "?",
    bracket_expression: ($) =>
      seq(
        field("opening", $.set_open),
        repeat1($._set_item),
        field("closing", "]"),
      ),
    set_open: () => "[",
    _set_item: ($) =>
      choice(setCharacter($), $._member_and_hyphen, $.character_range),
    _bmp_set_character: () => new RegExp(`[${pep639Alphanumeric} ._]`, "u"),
    _hyphen: () => /-/,
    character_range: ($) =>
      prec.right(
        2,
        seq(
          field("start", setCharacter($)),
          field("operator", alias($._hyphen, $.range_operator)),
          field("end", setCharacter($)),
        ),
      ),
    _member_and_hyphen: ($) =>
      prec.right(1, seq(setCharacter($), alias($._hyphen, $.set_character))),
  },
});
