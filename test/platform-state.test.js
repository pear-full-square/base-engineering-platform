// The Platform State Report (platform-state.js), on the stand-in root
// (stand-in.js: git in it), removed after; its --json, the program run
// with --root= the stand-in.
import test from 'brittle'
import { rmSync } from 'bare-fs'
import { join, dirname } from 'bare-path'
import { fileURLToPath } from 'bare-url'
import os from 'bare-os'
import { spawn } from 'bare-subprocess'
import { stateOf, markdownOf } from '../index.js'
import { standIn, git } from './stand-in.js'

const mod = join(dirname(fileURLToPath(import.meta.url)), '..')

test('the packages: state, modules, install, dependents, principal of, the next build', (t) => {
  const { root, head } = standIn()
  const s = stateOf(root)
  t.alike(s.packages.map(p => p.name), ['haiccing/a', 'haiccing/b', 'splectral/s'], 'every package here, every organisation, whatever its status, sorted')
  const [a, b, sp] = s.packages
  t.alike([a.status, a.pending, a.signoff], ['active', ['its | issue'], { package: { date: '2026-12-01', commit: 'a'.repeat(40) }, integration: null, regression: null }], 'its status, pending and signoff, as its package.json has them')
  t.alike([sp.status, sp.signoff], ['dormant', null], 'a package with no signoff: null')
  t.alike(a.modules, ['pear-full-square/m'], 'its top-level modules')
  t.alike([a.install, b.install, sp.install], [['haiccing/b'], ['haiccing/zz'], []], 'its list but itself; a list of itself only, none')
  t.alike([a.dependents, b.dependents, sp.dependents], [[], ['haiccing/a'], []], 'the packages whose install names it, one level')
  t.alike([a.principalOf, b.principalOf, sp.principalOf], [['pear-full-square/m', 'pear-full-square/p'], ['pear-full-square/n'], ['pear-full-square/n']], 'the modules it is the principal of')
  t.alike(a.nextBuild, [
    { module: 'pear-full-square/m', change: 'changed', commit: head },
    { module: 'pear-full-square/o', change: 'added', commit: git(root, 'log', '-1', '--format=%H', '--', 'pear-full-square/o') },
    { module: 'pear-full-square/p', change: 'dropped', commit: null }
  ], 'm changed (its last commit), o added (its closure gives it, by the test of m), p dropped; n not, its copy the same but for its state')
  t.alike(b.nextBuild.map(n => [n.module, n.change]), [['pear-full-square/n', 'added']], 'no copies: each module of its closure added')
  t.alike(sp.nextBuild, [], 'no modules, no copies: none')
  rmSync(root, { recursive: true, force: true })
})

test('the modules: state, imports, principal, carriers', (t) => {
  const { root } = standIn()
  const s = stateOf(root)
  t.alike(s.modules.map(m => m.name), ['pear-full-square/m', 'pear-full-square/n', 'pear-full-square/o', 'pear-full-square/p'], 'every module of ours, sorted')
  const [m, n, o, p] = s.modules
  t.alike([m.status, m.pending, o.status], ['active', ['a change to make'], 'unknown'], 'its status and pending')
  t.alike([m.imports, n.imports, o.imports, p.imports], [['pear-full-square/n'], [], ['pear-full-square/n'], ['pear-full-square/m']], 'by a bare name, its own code only: not its tests, a third-party name, a relative path; on demand and re-exported too')
  t.alike([m.principal, n.principal, o.principal], [['haiccing/a'], ['haiccing/b', 'splectral/s'], []], 'the packages naming it principal, as found')
  t.alike([m.carriers, n.carriers, o.carriers, p.carriers], [['haiccing/a'], ['haiccing/a'], [], ['haiccing/a']], 'the packages holding a copy')
  rmSync(root, { recursive: true, force: true })
})

test('the problems: a module with no principal or more than one; a list naming a package not here', (t) => {
  const { root } = standIn()
  const s = stateOf(root)
  t.alike(s.problems, [
    'haiccing/b: its list names haiccing/zz, not here',
    'pear-full-square/n: more than one principal (haiccing/b, splectral/s)',
    'pear-full-square/o: no principal'
  ])
  t.ok(!Number.isNaN(Date.parse(s.made)), 'when it was made')
  const md = markdownOf(s)
  t.ok(md.startsWith('# Platform State Report\n\nThe state of every package and module here'), 'a heading, its line')
  t.ok(md.includes('| haiccing/a | active | its \\| issue | 2026-12-01 | - | - | pear-full-square/m | haiccing/b | - | pear-full-square/m, pear-full-square/p |'), 'a package a row, lists joined, signoff three dates')
  t.ok(md.includes('| pear-full-square/n | active | - | - | haiccing/b, splectral/s | haiccing/a |'), 'a module a row')
  t.ok(md.indexOf('## Problems') > md.indexOf('## Modules') && md.includes('- pear-full-square/o: no principal'), 'the problems after the tables')
  rmSync(root, { recursive: true, force: true })
})

test('--json: one line, { made, packages, modules, problems }, exit 0 (--root= the stand-in)', async (t) => {
  const { root } = standIn()
  const r = await new Promise(resolve => {
    const child = spawn(os.execPath(), [join(mod, 'platform-state.js'), '--json', `--root=${root}`], { cwd: mod, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    child.stdout.on('data', d => { out += d })
    child.on('close', code => resolve({ code, lines: out.split('\n').filter(Boolean) }))
  })
  t.is(r.code, 0, 'exit 0')
  t.is(r.lines.length, 1, 'one line')
  const s = JSON.parse(r.lines[0])
  t.alike(Object.keys(s), ['made', 'packages', 'modules', 'problems'])
  const names = s.packages.map(p => p.name)
  t.alike(names, [...names].sort(), 'by name, sorted')
  t.ok(s.packages.every(p => ['name', 'status', 'pending', 'signoff', 'modules', 'install', 'dependents', 'principalOf', 'nextBuild'].every(k => k in p)), 'every package with every field')
  t.ok(s.modules.every(m => ['name', 'status', 'pending', 'imports', 'principal', 'carriers'].every(k => k in m)), 'every module with every field')
  rmSync(root, { recursive: true, force: true })
})
