// The Platform State Report: the state of every package under a root given
// (every organisation, whatever its status: lib/orgs.js) and of every
// module of ours (lib/ours.js), read from their package.json files and
// their folders at a point in time; made when it is wanted, never
// committed, nothing written into the root (base-docs-hdlc, "Validation").
//   a package  name (<org>/<package>), status, pending, signoff (its
//              package.json's: haiccing/base-docs-package, "package.json");
//              modules, its top-level modules (package.json's modules);
//              install, its minimal install's list
//              (mrepo/packages/.layer.json) but itself, [] without one;
//              dependents, the packages whose install names it, one level;
//              principalOf, the modules it is the principal of (its
//              principal); nextBuild, [{ module, change, commit }], the
//              modules its next build changes: changed, a module whose
//              source differs from its copy under modules/<org>/<module>/
//              (compared as base-package-builder's package-assemble.js copies it,
//              lib/ours.js's skipOurs; package.json without status,
//              pending, signoff); added, a module its closure gives
//              (lib/packages.js, carriedBy) with no copy; dropped, a copy
//              the closure no longer gives; commit, the last commit that
//              changed the source folder (git log -1, as git gives it; null
//              when none, and for dropped)
//   a module   name (<org>/<module>), status, pending; imports, the modules
//              of ours its own code imports directly by a bare name
//              (import ... from, export ... from, import '<name>',
//              import('<name>')) in its .js files outside test/, validate/,
//              node_modules/ and *.test.js; principal, the packages naming
//              it principal; carriers, the packages holding a copy of it
//              under modules/
//   problems   a module with no principal or more than one; a list naming
//              a package not here
// Each by name, sorted. Markdown on standard output (a heading, a line of
// what it is and when it was made, a table of packages, a table of
// modules, then the problems), or with --json one line of JSON, { made,
// packages, modules, problems }. Exit 0: problems said, not failed; 2 an
// option refused. The root: --root=<folder>, the current folder by default.
//   bare platform-state.js [--json] [--root=<folder>]
// stateOf(dev), the report as data, markdownOf(state), and report({ args,
// print, printError }), the program (its exit code its answer), are
// exported.
import process from 'bare-process'
import { readFileSync, readdirSync, existsSync, lstatSync } from 'bare-fs'
import { join, resolve } from 'bare-path'
import { fileURLToPath } from 'bare-url'
import { spawnSync } from 'bare-subprocess'
import { walk } from './lib/walk.js'
import { packagesAll } from './lib/orgs.js'
import { oursOf, skipOurs } from './lib/ours.js'
import { listOf, carriedBy } from './lib/packages.js'

const readJson = f => JSON.parse(readFileSync(f, 'utf8'))
const STATE = ['status', 'pending', 'signoff']
const byName = (a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0

// The copies a package holds under modules/: [<org>/<module>...].
function copiesIn (dev, pkg) {
  const m = join(dev, pkg, 'modules')
  if (!existsSync(m)) return []
  return readdirSync(m).filter(o => o !== 'node_modules' && lstatSync(join(m, o)).isDirectory())
    .flatMap(o => readdirSync(join(m, o)).filter(n => lstatSync(join(m, o, n)).isDirectory()).map(n => `${o}/${n}`)).sort()
}

// A package.json as compared: without the unit's state.
const withoutState = f => { const pj = readJson(f); for (const k of STATE) delete pj[k]; return JSON.stringify(pj) }

// Whether a module's source and a package's copy of it differ, file by
// file as base-package-builder's package-assemble.js copies it: the paths, links, exec bits and
// bytes; its package.json without its state.
function differs (source, copy) {
  const a = walk(source, { skip: skipOurs })
  const b = walk(copy, { skip: skipOurs })
  if (a.length !== b.length) return true
  for (let i = 0; i < a.length; i++) {
    const [x, y] = [a[i], b[i]]
    if (x.path !== y.path || x.link !== y.link || x.exec !== y.exec) return true
    if (x.link !== undefined) continue
    if (x.path === 'package.json') { if (withoutState(join(source, x.path)) !== withoutState(join(copy, y.path))) return true; continue }
    if (!readFileSync(join(source, x.path)).equals(readFileSync(join(copy, y.path)))) return true
  }
  return false
}

// The last commit that changed a folder, as git gives it (null: none).
function lastCommit (dev, path) {
  const r = spawnSync('git', ['-C', dev, 'log', '-1', '--format=%H', '--', path], { stdio: ['ignore', 'pipe', 'ignore'] })
  return r.status === 0 ? r.stdout.toString().trim() || null : null
}

// A module's own .js files: outside test/, validate/, node_modules/, and
// not a test file.
function ownJs (dir, at = '') {
  return readdirSync(join(dir, at)).sort().flatMap(n => {
    const p = at ? `${at}/${n}` : n
    if (['test', 'validate', 'node_modules', '.git'].includes(n)) return []
    const s = lstatSync(join(dir, p))
    if (s.isDirectory()) return ownJs(dir, p)
    return s.isFile() && n.endsWith('.js') && !n.endsWith('.test.js') ? [p] : []
  })
}

// An import by a bare name: import ... from, export ... from, import
// '<name>', import('<name>').
const IMPORT = /(?:\bfrom\s*|(?<!\.)\bimport\s*\(\s*|\bimport\s+)(['"])([^'"\n]+)\1/g
const nameOf = spec => spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]

function importsOf (dir, ours, self) {
  const found = new Set()
  for (const f of ownJs(dir)) {
    for (const [, , spec] of readFileSync(join(dir, f), 'utf8').matchAll(IMPORT)) {
      if (spec.startsWith('.') || spec.startsWith('/')) continue
      const m = ours.get(nameOf(spec))
      if (m && m.path !== self) found.add(m.path)
    }
  }
  return [...found].sort()
}

export function stateOf (dev) {
  const names = packagesAll(dev)
  const here = new Set(names)
  const ours = oursOf(dev)
  const pj = Object.fromEntries(names.map(p => [p, readJson(join(dev, p, 'package.json'))]))
  const lists = Object.fromEntries(names.map(p => [p, listOf(dev, p)]))
  const carried = carriedBy(dev, names)
  const copies = Object.fromEntries(names.map(p => [p, copiesIn(dev, p)]))
  const problems = []
  for (const p of names) for (const q of lists[p]) if (!here.has(q)) problems.push(`${p}: its list names ${q}, not here`)

  const packages = names.map(p => {
    const j = pj[p]
    const next = []
    for (const m of carried[p]) {
      if (!copies[p].includes(m)) next.push({ module: m, change: 'added' })
      else if (differs(join(dev, m), join(dev, p, 'modules', m))) next.push({ module: m, change: 'changed' })
    }
    for (const m of copies[p]) if (!carried[p].includes(m)) next.push({ module: m, change: 'dropped' })
    next.sort((a, b) => a.module < b.module ? -1 : 1)
    return {
      name: p,
      status: j.status ?? null,
      pending: j.pending ?? [],
      signoff: j.signoff ?? null,
      modules: [...(j.modules ?? [])],
      install: lists[p].filter(q => q !== p),
      dependents: names.filter(q => q !== p && lists[q].includes(p)),
      principalOf: [...(j.principal ?? [])].sort(),
      nextBuild: next.map(n => ({ ...n, commit: n.change === 'dropped' ? null : lastCommit(dev, n.module) }))
    }
  }).sort(byName)

  const modules = [...ours.values()].map(({ path, dir }) => {
    const j = readJson(join(dir, 'package.json'))
    const principal = names.filter(p => (pj[p].principal ?? []).includes(path))
    if (principal.length !== 1) problems.push(`${path}: ${principal.length ? `more than one principal (${principal.join(', ')})` : 'no principal'}`)
    return {
      name: path,
      status: j.status ?? null,
      pending: j.pending ?? [],
      imports: importsOf(dir, ours, path),
      principal,
      carriers: names.filter(p => copies[p].includes(path))
    }
  }).sort(byName)

  return { made: new Date().toISOString(), packages, modules, problems: problems.sort() }
}

// The report to read: Markdown.
export function markdownOf (s) {
  const cell = v => String(v).replace(/\|/g, '\\|').replace(/\n/g, ' ')
  const list = a => a.length ? a.join(', ') : '-'
  const date = (s, k) => s?.[k]?.date ?? '-'
  const row = cells => `| ${cells.map(cell).join(' | ')} |`
  const head = cols => [row(cols), `|${cols.map(() => '---').join('|')}|`]
  return [
    '# Platform State Report',
    '',
    `The state of every package and module here, from their \`package.json\` files and folders, made ${s.made}.`,
    '',
    '## Packages',
    '',
    ...head(['name', 'status', 'pending', 'package', 'integration', 'regression', 'modules', 'install', 'dependents', 'principalOf', 'nextBuild']),
    ...s.packages.map(p => row([p.name, p.status ?? '-', list(p.pending), date(p.signoff, 'package'), date(p.signoff, 'integration'), date(p.signoff, 'regression'), list(p.modules), list(p.install), list(p.dependents), list(p.principalOf), list(p.nextBuild.map(n => `${n.module} (${n.change}${n.commit ? ` ${n.commit.slice(0, 8)}` : ''})`))])),
    '',
    '## Modules',
    '',
    ...head(['name', 'status', 'pending', 'imports', 'principal', 'carriers']),
    ...s.modules.map(m => row([m.name, m.status ?? '-', list(m.pending), list(m.imports), list(m.principal), list(m.carriers)])),
    '',
    '## Problems',
    '',
    ...(s.problems.length ? s.problems.map(p => `- ${p}`) : ['None.']),
    ''
  ].join('\n')
}

// The program: the arguments ([--json] [--root=<folder>]), a line of
// standard output, a line of standard error. -> its exit code: 0 the report
// printed, 2 an option refused.
export function report ({ args, print, printError }) {
  const unknown = args.filter(a => a !== '--json' && !a.startsWith('--root='))
  if (unknown.length) { printError(`refused: no such option: ${unknown.join(' ')} (--json, --root=<folder>)`); return 2 }
  const root = args.filter(a => a.startsWith('--root=')).at(-1)?.slice('--root='.length) || '.'
  const state = stateOf(resolve(root))
  print(args.includes('--json') ? JSON.stringify(state) : markdownOf(state))
  return 0
}

// Started as the program (not imported).
if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  // console: the program's output: the report on standard output, a refusal on standard error
  process.exitCode = report({ args: process.argv.slice(2), print: line => console.log(line), printError: line => console.error(line) })
}
