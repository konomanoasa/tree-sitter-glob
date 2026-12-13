import { patternRules, patternTokens } from "../common/posix/grammar.js";

export default grammar({
  name: "posix_fnmatch",
  extras: () => [],
  externals: ($) => [...patternTokens($), $._error_sentinel],
  rules: {
    pattern: ($) => repeat($._part),
    ...patternRules,
  },
});
