// A package's list and the modules packages carry, read from their
// folders: listOf(dev, pkg), its list (mrepo/packages/.layer.json), [] without
// one; carriedBy(dev, packages), the modules each carries, by the closure
// tools/package-assemble.js uses (lib/closure.js, our modules by name:
// lib/ours.js). Read by platform-state.js; tools/lib/scope.js uses and
// re-exports both.
//   listOf(dev, pkg) -> [package...]
//   carriedBy(dev, packages) -> { <package>: [module path...] }
import { readFileSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import { closure } from './closure.js'
import { oursOf } from './ours.js'

const readJson = f => JSON.parse(readFileSync(f, 'utf8'))

// A package's list: [package...], none without one.
export function listOf (dev, pkg) {
  const f = join(dev, pkg, 'mrepo', 'packages', '.layer.json')
  return existsSync(f) ? readJson(f).packages ?? [] : []
}

// The modules a set of packages carries: { <package>: [path...] }.
export function carriedBy (dev, packages) {
  const ours = oursOf(dev)
  const out = {}
  for (const p of packages) {
    const start = readJson(join(dev, p, 'package.json')).modules
    out[p] = Array.isArray(start) && start.length ? closure({ ours, third: join(dev, 'node_modules'), start, also: ['brittle'] }).ours : []
  }
  return out
}
