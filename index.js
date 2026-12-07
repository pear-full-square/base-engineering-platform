// base-engineering-platform: the platform as data, read from a root's
// folders (README.md beside it; lib/README.md, a line a file).
//   lib/orgs.js         the organisations, the statuses, the packages here
//   lib/ours.js         our modules by name; what of a module is not copied
//   lib/platforms.js    the platforms a release is for
//   lib/closure.js      what a set of our modules runs on, all the way down
//   lib/walk.js         every file under a folder
//   lib/packages.js     a package's list, the modules packages carry
//   platform-state.js   the Platform State Report
export { ORGS, STATUSES, orgOf, orgsHere, packagesAll, isActive, packagesHere, givenOf, checkList } from './lib/orgs.js'
export { oursOf, skipOurs } from './lib/ours.js'
export { PLATFORMS } from './lib/platforms.js'
export { closure, oursIn } from './lib/closure.js'
export { walk } from './lib/walk.js'
export { listOf, carriedBy } from './lib/packages.js'
export { stateOf, markdownOf, report } from './platform-state.js'
