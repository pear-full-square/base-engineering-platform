# test/

The tests of base-engineering-platform, a section per file, each test by its name.

## `closure.test.js`

- closure: ours by name and by relative path, third-party all the way down; nothing else

## `orgs.test.js`

- lib/orgs.js: the active packages read from the status

## `platform-state.test.js`

- the packages: state, modules, install, dependents, principal of, the next build
- the modules: state, imports, principal, carriers
- the problems: a module with no principal or more than one; a list naming a package not here
- --json: one line, { made, packages, modules, problems }, exit 0 (--root= the stand-in)
