import { patternRules, patternTokens } from "../common/python/grammar.js";

export default grammar({
  name: "py_glob",
  extras: () => [],
  externals: ($) => [...patternTokens($), $.globstar, $._error_sentinel],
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
    ...patternRules,
  },
});
