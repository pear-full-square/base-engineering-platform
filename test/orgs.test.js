// The active packages read from the status (lib/orgs.js), on the stand-in
// root (stand-in.js), removed after.
import test from 'brittle'
import { rmSync } from 'bare-fs'
import { packagesHere, isActive } from '../index.js'
import { standIn } from './stand-in.js'

test('lib/orgs.js: the active packages read from the status', (t) => {
  const { root } = standIn()
  t.alike(packagesHere(root), ['haiccing/a', 'haiccing/b'], 'those whose status is active; not s, dormant')
  t.alike([isActive(root, 'haiccing/a'), isActive(root, 'splectral/s'), isActive(root, 'haiccing/nope')], [true, false, false])
  t.alike(packagesHere(root, undefined, { active: ['splectral/s'] }), ['splectral/s'], 'a list given replaces the status')
  t.ok(isActive(root, 'splectral/s', { active: ['splectral/s'] }))
  rmSync(root, { recursive: true, force: true })
})
