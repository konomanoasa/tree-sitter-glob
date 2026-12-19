import { patternRules, patternTokens } from "../common/python/grammar.js";

export default grammar({
  name: "py_fnmatch",
  extras: () => [],
  externals: ($) => [...patternTokens($), $._error_sentinel],
  rules: {
    pattern: ($) =>
      seq(
        repeat($._part),
        optional(seq(alias($._unmatched_literal, $.literal), repeat($._plain))),
      ),
    ...patternRules,
  },
});
