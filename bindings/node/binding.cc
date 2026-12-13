#include <napi.h>

struct TSLanguage;
extern "C" const TSLanguage *tree_sitter_minimatch();
extern "C" const TSLanguage *tree_sitter_pep639_glob();
extern "C" const TSLanguage *tree_sitter_picomatch();
extern "C" const TSLanguage *tree_sitter_posix_fnmatch();
extern "C" const TSLanguage *tree_sitter_posix_glob();
extern "C" const TSLanguage *tree_sitter_py_fnmatch();
extern "C" const TSLanguage *tree_sitter_py_glob();
extern "C" const TSLanguage *tree_sitter_rs_glob();
extern "C" const TSLanguage *tree_sitter_rs_globset();
extern "C" const TSLanguage *tree_sitter_tsc_glob();

namespace {

constexpr napi_type_tag language_type_tag = {
  0x8AF2E5212AD58ABF,
  0xD5006CAD83ABBA16
};

struct Grammar {
  const char *name;
  const TSLanguage *(*language)();
};

constexpr Grammar grammars[] = {
  {"minimatch", tree_sitter_minimatch},
  {"pep639_glob", tree_sitter_pep639_glob},
  {"picomatch", tree_sitter_picomatch},
  {"posix_fnmatch", tree_sitter_posix_fnmatch},
  {"posix_glob", tree_sitter_posix_glob},
  {"py_fnmatch", tree_sitter_py_fnmatch},
  {"py_glob", tree_sitter_py_glob},
  {"rs_glob", tree_sitter_rs_glob},
  {"rs_globset", tree_sitter_rs_globset},
  {"tsc_glob", tree_sitter_tsc_glob}
};

Napi::Object Init(Napi::Env env, Napi::Object exports) {
  for (const auto &grammar : grammars) {
    auto language = Napi::External<TSLanguage>::New(
      env,
      const_cast<TSLanguage *>(grammar.language())
    );
    language.TypeTag(&language_type_tag);
    auto binding = Napi::Object::New(env);
    binding["language"] = language;
    exports[grammar.name] = binding;
  }
  return exports;
}

}

NODE_API_MODULE(tree_sitter_glob_binding, Init)
