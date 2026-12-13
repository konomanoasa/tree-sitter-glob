import { readFileSync, writeFileSync } from "node:fs";
import letters from "@unicode/unicode-18.0.0/General_Category/Letter/code-points.mjs";
import numbers from "@unicode/unicode-18.0.0/General_Category/Number/code-points.mjs";

import { propertyRanges } from "../unicode/ranges.js";

const output = new URL("../unicode/properties.json", import.meta.url);

function generateUnicode() {
  const version = "18.0.0";
  const data = {
    languages: {
      pep639_glob: {
        version,
        sources: [
          `https://www.unicode.org/Public/${version}/ucd/extracted/DerivedGeneralCategory.txt`,
        ],
        properties: {
          Letter: propertyRanges(letters),
          Number: propertyRanges(numbers),
        },
      },
    },
  };
  const json = JSON.stringify(data, null, 2).replace(
    /\[\n +([0-9]+),\n +([0-9]+)\n +\]/g,
    "[$1, $2]",
  );
  return `${json}\n`;
}

export function checkUnicode() {
  if (readFileSync(output, "utf8") !== generateUnicode())
    throw new Error("unicode/properties.json is stale. Run npm run generate.");
}

if (import.meta.main) writeFileSync(output, generateUnicode());
