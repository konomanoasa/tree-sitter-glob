import data from "./properties.json" with { type: "json" };
import { characterRanges } from "./ranges.js";

const { version, properties } = data.languages.pep639_glob;
const alphanumeric = [...properties.Letter, ...properties.Number];
export const unicodeVersion = version;
export const pep639Alphanumeric = characterRanges(alphanumeric);
export const pep639AlphanumericRanges = alphanumeric.toSorted(
  ([a], [b]) => a - b,
);
