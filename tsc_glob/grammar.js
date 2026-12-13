export default grammar({
  name: "tsc_glob",
  extras: () => [],
  externals: ($) => [$.literal, $.globstar, $._error_sentinel],
  rules: {
    pattern: ($) =>
      seq(
        optional($.component),
        repeat(seq($.path_separator, optional($.component))),
      ),
    component: ($) =>
      choice(
        $.globstar,
        repeat1(choice($.literal, $.wildcard, $.single_character)),
      ),
    path_separator: () => token(choice("/", "\\")),
    wildcard: () => "*",
    single_character: () => "?",
  },
});
