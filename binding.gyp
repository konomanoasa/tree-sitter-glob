{
  "targets": [
    {
      "target_name": "tree_sitter_glob_binding",
      "sources": [
        "bindings/node/binding.cc",
        "filter_pattern/src/parser.c",
        "filter_pattern/src/scanner.c",
        "minimatch/src/parser.c",
        "minimatch/src/scanner.c",
        "pep639_glob/src/parser.c",
        "pep639_glob/src/scanner.c",
        "py_fnmatch/src/parser.c",
        "py_fnmatch/src/scanner.c",
        "py_glob/src/parser.c",
        "py_glob/src/scanner.c",
        "rs_glob/src/parser.c",
        "rs_glob/src/scanner.c",
        "rs_globset/src/parser.c",
        "rs_globset/src/scanner.c"
      ],
      "include_dirs": [
        "filter_pattern/src",
        "minimatch/src",
        "pep639_glob/src",
        "py_fnmatch/src",
        "py_glob/src",
        "rs_glob/src",
        "rs_globset/src"
      ],
      "dependencies": [
        "<!(node -p \"require('node-addon-api').targets\"):node_addon_api_except"
      ],
      "cflags_c": ["-std=c17"],
      "cflags_cc": ["-std=c++17"],
      "msvs_settings": {
        "VCCLCompilerTool": {
          "AdditionalOptions": ["/utf-8"],
          "AdditionalOptions!": ["-std:c++20"],
          "LanguageStandard": "stdcpp17",
          "LanguageStandard_C": "stdc17"
        }
      },
      "target_conditions": [
        [
          "OS==\"mac\"",
          {
            "xcode_settings": {
              "CLANG_CXX_LANGUAGE_STANDARD": "c++17",
              "GCC_C_LANGUAGE_STANDARD": "c17",
              "MACOSX_DEPLOYMENT_TARGET": "14.0"
            }
          }
        ]
      ]
    }
  ]
}
