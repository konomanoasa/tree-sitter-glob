#include <Python.h>

#include "../../minimatch/src/tree_sitter/parser.h"

const TSLanguage *tree_sitter_minimatch(void);
const TSLanguage *tree_sitter_pep639_glob(void);
const TSLanguage *tree_sitter_picomatch(void);
const TSLanguage *tree_sitter_posix_fnmatch(void);
const TSLanguage *tree_sitter_posix_glob(void);
const TSLanguage *tree_sitter_py_fnmatch(void);
const TSLanguage *tree_sitter_py_glob(void);
const TSLanguage *tree_sitter_rs_glob(void);
const TSLanguage *tree_sitter_rs_globset(void);
const TSLanguage *tree_sitter_tsc_glob(void);

static PyObject *language_minimatch(PyObject *self, PyObject *args) {
  (void)self;
  (void)args;
  return PyCapsule_New(
    (void *)tree_sitter_minimatch(),
    "tree_sitter.Language",
    NULL
  );
}

static PyObject *language_pep639_glob(PyObject *self, PyObject *args) {
  (void)self;
  (void)args;
  return PyCapsule_New(
    (void *)tree_sitter_pep639_glob(),
    "tree_sitter.Language",
    NULL
  );
}

static PyObject *language_picomatch(PyObject *self, PyObject *args) {
  (void)self;
  (void)args;
  return PyCapsule_New(
    (void *)tree_sitter_picomatch(),
    "tree_sitter.Language",
    NULL
  );
}

static PyObject *language_posix_fnmatch(PyObject *self, PyObject *args) {
  (void)self;
  (void)args;
  return PyCapsule_New(
    (void *)tree_sitter_posix_fnmatch(),
    "tree_sitter.Language",
    NULL
  );
}

static PyObject *language_posix_glob(PyObject *self, PyObject *args) {
  (void)self;
  (void)args;
  return PyCapsule_New(
    (void *)tree_sitter_posix_glob(),
    "tree_sitter.Language",
    NULL
  );
}

static PyObject *language_py_fnmatch(PyObject *self, PyObject *args) {
  (void)self;
  (void)args;
  return PyCapsule_New(
    (void *)tree_sitter_py_fnmatch(),
    "tree_sitter.Language",
    NULL
  );
}

static PyObject *language_py_glob(PyObject *self, PyObject *args) {
  (void)self;
  (void)args;
  return PyCapsule_New(
    (void *)tree_sitter_py_glob(),
    "tree_sitter.Language",
    NULL
  );
}

static PyObject *language_rs_glob(PyObject *self, PyObject *args) {
  (void)self;
  (void)args;
  return PyCapsule_New(
    (void *)tree_sitter_rs_glob(),
    "tree_sitter.Language",
    NULL
  );
}

static PyObject *language_rs_globset(PyObject *self, PyObject *args) {
  (void)self;
  (void)args;
  return PyCapsule_New(
    (void *)tree_sitter_rs_globset(),
    "tree_sitter.Language",
    NULL
  );
}

static PyObject *language_tsc_glob(PyObject *self, PyObject *args) {
  (void)self;
  (void)args;
  return PyCapsule_New(
    (void *)tree_sitter_tsc_glob(),
    "tree_sitter.Language",
    NULL
  );
}

static PyMethodDef methods[] = {
  {"language_minimatch",
    language_minimatch,
    METH_NOARGS,
    "Return the minimatch language capsule."},
  {"language_pep639_glob",
    language_pep639_glob,
    METH_NOARGS,
    "Return the pep639_glob language capsule."},
  {"language_picomatch",
    language_picomatch,
    METH_NOARGS,
    "Return the picomatch language capsule."},
  {"language_posix_fnmatch",
    language_posix_fnmatch,
    METH_NOARGS,
    "Return the posix_fnmatch language capsule."},
  {"language_posix_glob",
    language_posix_glob,
    METH_NOARGS,
    "Return the posix_glob language capsule."},
  {"language_py_fnmatch",
    language_py_fnmatch,
    METH_NOARGS,
    "Return the py_fnmatch language capsule."},
  {"language_py_glob",
    language_py_glob,
    METH_NOARGS,
    "Return the py_glob language capsule."},
  {"language_rs_glob",
    language_rs_glob,
    METH_NOARGS,
    "Return the rs_glob language capsule."},
  {"language_rs_globset",
    language_rs_globset,
    METH_NOARGS,
    "Return the rs_globset language capsule."},
  {"language_tsc_glob",
    language_tsc_glob,
    METH_NOARGS,
    "Return the tsc_glob language capsule."},
  {NULL, NULL, 0, NULL},
};

static struct PyModuleDef module = {
  PyModuleDef_HEAD_INIT,
  .m_name = "binding",
  .m_size = -1,
  .m_methods = methods,
};

PyMODINIT_FUNC PyInit_binding(void) {
  return PyModule_Create(&module);
}
