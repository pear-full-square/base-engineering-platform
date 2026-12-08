// The stand-in root the tests share (not a test file): made for a test
// (mkdtemp, git init in it), removed by it after.
import { mkdirSync, writeFileSync, mkdtempSync } from 'bare-fs'
import { join, dirname } from 'bare-path'
import os from 'bare-os'
import { spawnSync } from 'bare-subprocess'

export const put = (root, f, v) => { mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), typeof v === 'string' ? v : JSON.stringify(v, null, 2) + '\n') }
export const git = (root, ...args) => spawnSync('git', ['-C', root, '-c', 'user.name=test', '-c', 'user.email=test@example.invalid', ...args], { stdio: ['ignore', 'pipe', 'pipe'] }).stdout.toString().trim()

// A stand-in root: modules m (imports n; its test imports o; a third-party
// name and a relative path not ours), n, o (imports n on demand), p
// (exports from m); haiccing/a active (its list b and a, starts from m,
// principal of m and p, its copies m as it was before m changed, n as
// assembled without its state, p, no longer given), haiccing/b active (its
// list names zz, not here; starts from n, its principal; no copies),
// splectral/s dormant (its list itself only; principal of n too). All
// committed, then m changed and committed again. -> { root, head }
export function standIn () {
  const root = mkdtempSync(join(os.tmpdir(), 'platform-state-test-'))
  put(root, 'package.json', { workspaces: ['pear-full-square/m', 'pear-full-square/n', 'pear-full-square/o', 'pear-full-square/p'] })
  put(root, 'pear-full-square/m/package.json', { name: 'm', status: 'active', pending: ['a change to make'] })
  put(root, 'pear-full-square/m/index.js', "import 'n'\nimport x from 'third'\nimport y from './y.js'\n")
  put(root, 'pear-full-square/m/y.js', '')
  put(root, 'pear-full-square/m/test/m.test.js', "import 'o'\n")
  put(root, 'pear-full-square/n/package.json', { name: 'n', status: 'active', pending: [] })
  put(root, 'pear-full-square/n/index.js', '')
  put(root, 'pear-full-square/o/package.json', { name: 'o', status: 'unknown', pending: [] })
  put(root, 'pear-full-square/o/index.js', "export const load = () => import('n')\n")
  put(root, 'pear-full-square/p/package.json', { name: 'p', status: 'deprecated', pending: [] })
  put(root, 'pear-full-square/p/index.js', "export { x } from 'm'\n")
  const signoff = { package: { date: '2026-12-01', commit: 'a'.repeat(40) }, integration: null, regression: null }
  put(root, 'haiccing/a/package.json', { name: 'a', modules: ['pear-full-square/m'], principal: ['pear-full-square/m', 'pear-full-square/p'], status: 'active', pending: ['its | issue'], signoff })
  put(root, 'haiccing/a/mrepo/packages/.layer.json', { packages: ['haiccing/b', 'haiccing/a'] })
  put(root, 'haiccing/a/modules/pear-full-square/m/package.json', { name: 'm' })
  put(root, 'haiccing/a/modules/pear-full-square/m/index.js', "import 'n'\nimport x from 'third'\nimport y from './y.js'\n")
  put(root, 'haiccing/a/modules/pear-full-square/m/y.js', '')
  put(root, 'haiccing/a/modules/pear-full-square/m/test/m.test.js', "import 'o'\n")
  put(root, 'haiccing/a/modules/pear-full-square/n/package.json', { name: 'n' })
  put(root, 'haiccing/a/modules/pear-full-square/n/index.js', '')
  put(root, 'haiccing/a/modules/pear-full-square/p/package.json', { name: 'p' })
  put(root, 'haiccing/a/modules/pear-full-square/p/index.js', "export { x } from 'm'\n")
  put(root, 'haiccing/b/package.json', { name: 'b', modules: ['pear-full-square/n'], principal: ['pear-full-square/n'], status: 'active', pending: [], signoff: { package: null, integration: null, regression: null } })
  put(root, 'haiccing/b/mrepo/packages/.layer.json', { packages: ['haiccing/zz', 'haiccing/b'] })
  put(root, 'splectral/s/package.json', { name: 's', principal: ['pear-full-square/n'], status: 'dormant', pending: [] })
  put(root, 'splectral/s/mrepo/packages/.layer.json', { packages: ['splectral/s'] })
  git(root, 'init', '-q')
  git(root, 'add', '-A')
  git(root, 'commit', '-q', '-m', 'first')
  put(root, 'pear-full-square/m/y.js', 'export default 1\n')
  git(root, 'commit', '-q', '-am', 'm changed')
  return { root, head: git(root, 'rev-parse', 'HEAD') }
}
