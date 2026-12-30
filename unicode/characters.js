import data from "./properties.json" with { type: "json" };
import { characterRanges, mergeRanges } from "./ranges.js";

const { version, properties } = data.languages.pep639_glob;
export const unicodeVersion = version;
export const pep639AlphanumericRanges = mergeRanges([
  ...properties.Letter,
  ...properties.Number,
]);
export const pep639Alphanumeric = characterRanges(pep639AlphanumericRanges);
