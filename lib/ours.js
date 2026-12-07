// Our modules, by the name they are imported by: this repository's
// workspaces (package.json), each { path: <org>/<module>, dir }. What the
// closure takes (lib/closure.js); read by tools/package-assemble.js,
// tools/lib/scope.js, lib/packages.js and platform-state.js. And what of a
// module is not copied into a package (skipOurs): the one skip list
// tools/package-assemble.js copies by and platform-state.js compares by.
import { readFileSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'

const readJson = f => JSON.parse(readFileSync(f, 'utf8'))

export function oursOf (dev) {
  const ours = new Map()
  for (const f of readJson(join(dev, 'package.json')).workspaces || []) {
    if (!existsSync(join(dev, f, 'package.json'))) continue
    ours.set(readJson(join(dev, f, 'package.json')).name || f.split('/')[1], { path: f, dir: join(dev, f) })
  }
  return ours
}

// Not a module's, so not copied into a package (lib/walk.js, walk's skip:
// (relative path, base name) -> whether): its dependencies, git, records,
// a log a run left.
export const skipOurs = (r, base) => base === 'node_modules' || base === '.git' || base === 'record' || r === 'log'
