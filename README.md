# base-engineering-platform

The SPLectrum engineering platform as data: its organisations, packages and modules and their state, read from a root.

Every organisation and its template, the statuses, the packages under a
root and the active ones, our modules by name, the platforms a release
is for; what a set of our modules runs on, all the way down; a
package's list and the modules it carries; and the Platform State
Report over them all. Read from a root's folders and `package.json`
files, nothing written. Offered by `haiccing/base-engineering-platform`,
whose `run.js` calls `report`; the tools import it by path.

## Links

- [lib](lib/)
- [test](test/)

## orgs.js

`lib/orgs.js`: the organisations, one list (`ORGS`), each its name, its
template (the repository its packages are brought to) and the
organisations its packages may depend on; the five statuses
(`STATUSES`); a package named `<org>/<package>` always. The packages
under a root, every one whatever its state (`packagesAll`), or the
active ones, their status `active` (`packagesHere`, `isActive`; a list
given as `active` replaces the status, for a test); the packages a tool
is given (`givenOf`); a list checked against its organisation
(`checkList`); the organisations with a folder (`orgsHere`, `orgOf`).

## ours.js

`lib/ours.js`: our modules by the name they are imported by, the root's
workspaces (`oursOf`: name, `{ path, dir }`); what of a module is not
copied into a package (`skipOurs`): its dependencies, git, records, a
log a run left.

## platforms.js

`lib/platforms.js`: the platforms a release is for, as Bare names them
(`PLATFORMS`: `linux-x64`, `linux-arm64`).

## closure.js

`lib/closure.js`: what a set of our modules runs on, all the way down
(`closure({ ours, third, start, also, omit })`): the modules of ours
they use, by name or by a relative path into another module, and the
third-party code they and those use, nearest first; a name neither ours
nor there, reported missing. Our modules in a `modules/` folder
(`oursIn`).

## walk.js

`lib/walk.js`: every file under a folder, relative paths sorted, each a
file (its exec bit, its size) or a link (`walk(root, { skip })`).

## packages.js

`lib/packages.js`: a package's list, `mrepo/packages/.layer.json`'s
packages, none without one (`listOf`); the modules a set of packages
carries, by the closure from each one's `modules` (`carriedBy`).

## platform-state.js

The Platform State Report over a root, made when it is wanted, never
committed: every package under it, every organisation, whatever its
status, and every module of ours, from their `package.json` files and
folders. A package: its `status`, `pending`, `signoff`, its top-level
modules, its list but itself (`install`), the packages whose list names
it (`dependents`), the modules it is the principal of (`principalOf`),
the modules its next build changes (`nextBuild`: a copy changed, a
module added, a copy dropped, with the last commit of its source). A
module: its `status`, `pending`, the modules of ours its own code
imports, the packages naming it principal, those carrying a copy. The
problems (a module with no principal or more than one, a list naming a
package not there), said, not failed.

```sh
bare platform-state.js [--json] [--root=<folder>]
```

Markdown, or with `--json` one line of JSON, `{ made, packages,
modules, problems }`; the root the current folder by default. Exported:
`stateOf(root)`, the report as data; `markdownOf(state)`; `report({
args, print, printError })`, the program, its exit code its answer (0,
or 2 an option refused).

## Tests

- `brittle-bare test/*.test.js` (Bare installed): on a stand-in root made by the test (`test/stand-in.js`, git in it), and a package's modules in miniature for the closure; each test by its name in [test/](test/).
