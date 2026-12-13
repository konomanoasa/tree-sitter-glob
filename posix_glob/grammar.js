import { patternRules, patternTokens } from "../common/posix/grammar.js";

export default grammar({
  name: "posix_glob",
  extras: () => [],
  externals: ($) => [...patternTokens($), $.path_separator, $._error_sentinel],
  rules: {
    pattern: ($) =>
      seq(
        optional($.component),
        repeat(seq($.path_separator, optional($.component))),
      ),
    component: ($) => repeat1($._part),
    ...patternRules,
  },
});
