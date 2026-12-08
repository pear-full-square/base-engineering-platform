// The organisations of the packages here, each built, released and
// sourced by itself (haiccing/base-docs-haicc, "Platforms"): haicc's own
// and the three platforms'. One list, read by every tool.
//   name       its folder here and its GitHub organisation
//   template   the repository its packages are brought to: the input
//              source of base-package-builder's generic-tests.js
//   depends    the organisations its packages may depend on beyond
//              itself; a list (a top-level inclusion) names its own
//              organisation's packages only
// A package is named fully qualified, <org>/<package>, always.
// The active packages are read from each package's status (its
// package.json's, one of STATUSES; haiccing/base-docs-package,
// "package.json"): those `active`, brought to the new form, each
// deployable on its own (haiccing/base-docs-hdlc, "Schema migration"),
// so tools/release.js builds only them. Every other package stays at its
// last release, never rebuilt here, not considered.
// A list given as `active` replaces the status (stand-ins for a test).
import { readFileSync, readdirSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'

export const ORGS = [
  { name: 'haiccing', template: 'haiccing/base-docs-package', depends: [] },
  { name: 'splectral', template: 'haiccing/base-docs-package', depends: ['haiccing'] },
  { name: 'myctral', template: 'haiccing/base-docs-package', depends: ['haiccing'] },
  { name: 'myctrans', template: 'haiccing/base-docs-package', depends: ['haiccing'] }
]

// A package's or a module's status: planned (decided, not yet built),
// active (brought to the current form, worked on and tested), dormant (at
// its last release, working, not worked on), deprecated (to be removed),
// unknown (not yet assessed).
export const STATUSES = ['planned', 'active', 'dormant', 'deprecated', 'unknown']

export const orgOf = name => ORGS.find(o => o.name === name) ?? null

// The organisations with a folder here, in the list's order: [name...].
export const orgsHere = dev => ORGS.map(o => o.name).filter(o => existsSync(join(dev, o)))

// Every package here, <org>/<package>, whatever its state: each folder of
// an organisation's with a package.json (keep: (org, package,
// package.json) -> whether). For what must see the released packages too:
// tools/release.js's manifests, platform-state.js.
export function packagesAll (dev, keep = () => true) {
  return orgsHere(dev).flatMap(org => readdirSync(join(dev, org)).sort().filter(p => {
    const f = join(dev, org, p, 'package.json')
    return existsSync(f) && keep(org, p, JSON.parse(readFileSync(f, 'utf8')))
  }).map(p => `${org}/${p}`))
}

// Whether a package here is active: its status `active` (or on the list
// given as active).
export function isActive (dev, pkg, { active } = {}) {
  if (active) return active.includes(pkg)
  const f = join(dev, pkg, 'package.json')
  return existsSync(f) && JSON.parse(readFileSync(f, 'utf8')).status === 'active'
}

// The active packages here: those whose status is `active` (or the list
// given as active); every other package is at its last release, never
// considered.
export function packagesHere (dev, keep = () => true, { active } = {}) {
  return packagesAll(dev, (org, p, pj) => keep(org, p, pj) && (active ? active.includes(`${org}/${p}`) : pj.status === 'active'))
}
