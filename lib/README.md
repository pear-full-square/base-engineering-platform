# lib/

The platform's data read from a root: organisations, our modules, platforms, the closure, files, packages' lists.

## Parts

- `orgs.js`: the organisations (`ORGS`), the statuses (`STATUSES`), the packages under a root, every one or the active ones.
- `ours.js`: our modules by name, the root's workspaces (`oursOf`); what of a module is not copied (`skipOurs`).
- `platforms.js`: the platforms a release is for (`PLATFORMS`).
- `closure.js`: what a set of our modules runs on, all the way down (`closure`); our modules in a `modules/` folder (`oursIn`).
- `walk.js`: every file under a folder, with its kind (`walk`).
- `packages.js`: a package's list (`listOf`); the modules a set of packages carries (`carriedBy`).
