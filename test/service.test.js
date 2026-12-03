import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_FEATURE_TYPES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { RaumfeldService, TRIGGERS } from '../src/service.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { WIDGETS } from '../src/widgets.js';
import { registerHandlers } from '../src/handlers.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeHost } from './helpers.js';

const { MUSIC } = DEVICE_FEATURE_TYPES;

function setup() {
  const host = createFakeHost();
  const gladys = createFakeGladys();
  const service = new RaumfeldService(gladys, { createClient: () => host.client() });
  service.configure(normalizeConfig({ host: 'raumfeld.local' }));
  return { host, gladys, service };
}

test('Gladys accepts the discovery payload: one music player per room', async () => {
  const { gladys, service } = setup();
  await gladys.publishDiscoveredDevices(await service.discoverDevices());
  const devices = gladys.fake.discoveredDevices;
  assert.deepEqual(
    devices.map((d) => d.name),
    ['Kitchen', 'Hall & Stairs', 'Office'],
  );
  for (const device of devices) {
    assert.ok(device.external_id.includes(':room:'), 'built with externalIds(type, udn)');
    for (const feature of device.features) {
      for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(feature[column], undefined, `${feature.external_id}: ${column}`);
      }
      assert.ok(feature.min <= feature.max);
    }
  }
});

test('nothing is discovered while the host is not configured', async () => {
  const gladys = createFakeGladys();
  const service = new RaumfeldService(gladys);
  service.configure(normalizeConfig());
  assert.deepEqual(await service.discoverDevices(), []);
  await service.refresh();
  assert.equal(gladys.fake.connectionStatus.connected, false);
});

test('a refresh publishes the now playing states and a local transport', async () => {
  const { gladys, service } = setup();
  await service.refresh();
  const [kitchen] = service.rooms;
  assert.equal(gladys.fake.lastState(`${kitchen.externalId}:${MUSIC.TITLE}`), 'One More Time');
  assert.equal(gladys.fake.lastState(`${kitchen.externalId}:${MUSIC.VOLUME}`), 25);
  assert.equal(gladys.fake.connectionStatus.connected, true);
  assert.equal(gladys.fake.transports.at(-1).transport, 'local');
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read fires no trigger');
});

test('a track and a state change fire one trigger each, a repeat fires none', async () => {
  const { host, gladys, service } = setup();
  await service.refresh();
  host.title = 'Digital Love';
  host.transportState = 'PAUSED_PLAYBACK';
  await service.refresh();
  await service.refresh();
  const keys = gladys.fake.sceneEvents.map((event) => event.key);
  // Two rooms share the zone: each fires once.
  assert.equal(keys.filter((key) => key === TRIGGERS.TRACK_CHANGED).length, 2);
  assert.equal(keys.filter((key) => key === TRIGGERS.PLAYBACK_STATE_CHANGED).length, 2);
  const stateEvent = gladys.fake.sceneEvents.find((e) => e.key === TRIGGERS.PLAYBACK_STATE_CHANGED);
  assert.equal(stateEvent.data.state, 'paused');
  assert.equal(stateEvent.data.room, 'Kitchen');
});

test('an unreachable host is reported, then recovery too', async () => {
  const { host, gladys, service } = setup();
  await service.refresh();
  host.down = true;
  await service.refresh();
  assert.equal(gladys.fake.connectionStatus.connected, false);
  assert.equal(gladys.fake.transports.at(-1).transport, 'unreachable');
  host.down = false;
  await service.refresh();
  assert.equal(gladys.fake.connectionStatus.connected, true);
});

test('onSetValue runs the command and the confirmation is published', async () => {
  const { host, gladys, service } = setup();
  registerHandlers(gladys, service, { SCENE_ACTIONS, WIDGETS });
  const devices = await service.discoverDevices();
  const kitchen = devices[0];
  const feature = kitchen.features.find((f) => f.type === MUSIC.VOLUME);
  const ack = await gladys.fake.setValue(kitchen, feature, 40);
  assert.equal(ack.success, true);
  assert.ok(host.calls.some((c) => c.action === 'SetVolume' && c.body.includes('>40<')));
  const pause = kitchen.features.find((f) => f.type === MUSIC.PLAYBACK_STATE);
  assert.equal((await gladys.fake.setValue(kitchen, pause, 0)).success, true);
  assert.ok(host.calls.some((c) => c.action === 'Pause'));
});

test('a command on an unknown room is a failure ack', async () => {
  const { gladys, service } = setup();
  registerHandlers(gladys, service, { SCENE_ACTIONS, WIDGETS });
  const ghost = { external_id: 'ext:test-integration:room:nope' };
  const ack = await gladys.fake.setValue(ghost, { type: MUSIC.VOLUME, external_id: 'x' }, 1);
  assert.equal(ack.success, false);
});

test('the test_connection action counts the rooms', async () => {
  const { gladys, service } = setup();
  registerHandlers(gladys, service, { SCENE_ACTIONS, WIDGETS });
  const ack = await gladys.fake.action('test_connection');
  assert.match(ack.data.message.en, /3 room/);
});

test('start() reads on a timer and the cleanup stops it', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { gladys, service } = setup();
  const stop = service.start();
  await new Promise((resolve) => setImmediate(resolve));
  const reads = gladys.fake.states.length;
  assert.ok(reads > 0);
  t.mock.timers.tick(15_000);
  await new Promise((resolve) => setImmediate(resolve));
  stop();
  assert.equal(service.timer, null);
});
