import data from "./properties.json" with { type: "json" };
import { characterRanges } from "./ranges.js";

const { Letter, Number: numbers } = data.languages.pep639_glob.properties;
export const pep639Alphanumeric = characterRanges([...Letter, ...numbers]);
