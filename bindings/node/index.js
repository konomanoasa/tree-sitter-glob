import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import load from "node-gyp-build";

const binding = load(fileURLToPath(new URL("../..", import.meta.url)));

function read(path) {
  return readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
}

function language(name) {
  const result = binding[name];
  result.nodeTypeInfo = JSON.parse(read(`${name}/src/node-types.json`));
  result.HIGHLIGHTS_QUERY = read(`${name}/queries/highlights.scm`);
  return result;
}

export const filter_pattern = language("filter_pattern");
export const minimatch = language("minimatch");
export const pep639_glob = language("pep639_glob");
export const py_fnmatch = language("py_fnmatch");
export const py_glob = language("py_glob");
export const rs_glob = language("rs_glob");
export const rs_globset = language("rs_globset");
