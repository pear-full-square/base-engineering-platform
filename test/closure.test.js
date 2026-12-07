// The closure (lib/closure.js) on our modules found in a modules/ folder
// (oursIn): a package's modules in miniature, in a temporary folder, removed
// after.
import test from 'brittle'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'bare-fs'
import { join, dirname } from 'bare-path'
import { tmpdir } from 'bare-os'
import { closure, oursIn } from '../index.js'

const put = (f, s) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s) }
const json = (f, v) => put(f, JSON.stringify(v, null, 2))

// A package's modules/ in miniature: two modules of ours (one using the
// other by name, one by a relative path), a third one nothing uses,
// third-party code with a dependency of its own, and one nothing uses.
function pkg () {
  const dir = mkdtempSync(join(tmpdir(), 'closure-'))
  const m = join(dir, 'modules')
  json(join(m, 'org/amod/package.json'), { name: 'amod', type: 'module', exports: './index.js' })
  put(join(m, 'org/amod/index.js'), "import { b } from 'bmod'\nimport { x } from 'dep-x'\nexport const a = () => b() + x\n")
  json(join(m, 'org/bmod/package.json'), { name: 'bmod', type: 'module', exports: './index.js' })
  put(join(m, 'org/bmod/index.js'), "import { c } from '../cmod/index.js'\nexport const b = () => c\n")
  json(join(m, 'org/cmod/package.json'), { name: 'cmod', type: 'module', exports: './index.js' })
  put(join(m, 'org/cmod/index.js'), 'export const c = 1\n')
  json(join(m, 'org/unused/package.json'), { name: 'unused', type: 'module', exports: './index.js' })
  put(join(m, 'org/unused/index.js'), "import 'dep-z'\nexport const u = 0\n")
  json(join(m, 'node_modules/dep-x/package.json'), { name: 'dep-x', version: '1.0.0', type: 'module', exports: './index.js', dependencies: { 'dep-y': '1' } })
  put(join(m, 'node_modules/dep-x/index.js'), "import { y } from 'dep-y'\nexport const x = y\n")
  json(join(m, 'node_modules/dep-y/package.json'), { name: 'dep-y', version: '2.0.0', type: 'module', exports: './index.js' })
  put(join(m, 'node_modules/dep-y/index.js'), 'export const y = 41\n')
  json(join(m, 'node_modules/dep-z/package.json'), { name: 'dep-z', version: '3.0.0' })
  return dir
}

test('closure: ours by name and by relative path, third-party all the way down; nothing else', (t) => {
  const dir = pkg()
  try {
    const r = closure({ ours: oursIn(join(dir, 'modules')), third: join(dir, 'modules', 'node_modules'), start: ['org/amod'] })
    t.alike(r.ours, ['org/amod', 'org/bmod', 'org/cmod'])
    t.alike(r.third, ['dep-x', 'dep-y'])
    t.alike(r.missing, [])
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
