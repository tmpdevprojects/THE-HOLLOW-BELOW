import assert from 'node:assert/strict';
import { createState, normalizeState } from '../src/game.js';

const legacySave = {
  version: 1,
  area: 'forest',
  player: { x: 12, z: -7, health: 73, battery: 64 },
  inv: { items: { battery: 2 }, keys: { cabin_key: true }, evidence: {} },
  flags: { ranger_power: true },
  history: ['area:forest']
};

const migrated = normalizeState(legacySave);
assert.equal(migrated.inv.items.flashlight, 1, 'legacy save receives the flashlight');
assert.equal(migrated.player.flashlightOn, true, 'migrated flashlight is switched on');
assert.equal(migrated.player.battery, 64, 'legacy battery charge is preserved');
assert.equal(migrated.inv.items.battery, 2, 'legacy battery inventory is preserved');
assert.equal(migrated.inv.keys.cabin_key, true, 'legacy key inventory is preserved');
assert.equal(migrated.flags.ranger_power, true, 'legacy progression flags are preserved');
assert.deepEqual(migrated.history, ['area:forest'], 'legacy history is preserved');

const modernSave = createState('forest');
modernSave.player.flashlightOn = false;
const keptOff = normalizeState(modernSave);
assert.equal(keptOff.inv.items.flashlight, 1, 'existing flashlight ownership is preserved');
assert.equal(keptOff.player.flashlightOn, false, 'an intentional off state is preserved');

console.log('PASS: legacy-save flashlight normalization and modern flashlight state');
