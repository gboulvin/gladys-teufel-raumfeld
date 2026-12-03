import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { RaumfeldService } from '../src/service.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { WIDGETS } from '../src/widgets.js';
import { registerHandlers } from '../src/handlers.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeHost } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

async function setup() {
  const host = createFakeHost();
  const gladys = createFakeGladys();
  const service = new RaumfeldService(gladys, { createClient: () => host.client() });
  service.configure(normalizeConfig({ host: 'raumfeld.local' }));
  registerHandlers(gladys, service, { SCENE_ACTIONS, WIDGETS });
  await service.refresh();
  return { host, gladys, service, kitchen: service.rooms[0].externalId };
}

test('set_volume sets the volume and outputs the applied level', async () => {
  const { host, gladys, kitchen } = await setup();
  const ack = await gladys.fake.sceneAction('set_volume', { device: kitchen, volume: 150 });
  assert.equal(ack.success, true);
  assert.equal(ack.data.outputs.volume, 100);
  assert.ok(host.calls.some((c) => c.action === 'SetVolume'));
});

test('control_playback runs the chosen command', async () => {
  const { host, gladys, kitchen } = await setup();
  for (const [command, action] of [
    ['play', 'Play'],
    ['next', 'Next'],
    ['previous', 'Previous'],
  ]) {
    const ack = await gladys.fake.sceneAction('control_playback', { device: kitchen, command });
    assert.equal(ack.data.outputs.done, true);
    assert.ok(
      host.calls.some((c) => c.action === action),
      command,
    );
  }
});

test('control_playback fails on an unknown command, and on an unassigned room', async () => {
  const { gladys, service, kitchen } = await setup();
  assert.equal(
    (await gladys.fake.sceneAction('control_playback', { device: kitchen, command: 'dance' }))
      .success,
    false,
  );
  const office = service.rooms.find((room) => room.name === 'Office');
  assert.equal(
    (
      await gladys.fake.sceneAction('control_playback', {
        device: office.externalId,
        command: 'play',
      })
    ).success,
    false,
  );
});

test('pause_all pauses each zone once', async () => {
  const { host, gladys } = await setup();
  const ack = await gladys.fake.sceneAction('pause_all');
  assert.equal(ack.data.outputs.rooms, 1);
  assert.equal(host.calls.filter((c) => c.action === 'Pause').length, 1);
});

test('every scene action output is declared in the manifest', async () => {
  const { gladys, kitchen } = await setup();
  const ack = await gladys.fake.sceneAction('set_volume', { device: kitchen, volume: 10 });
  const declared = manifest.scene_actions
    .find((action) => action.key === 'set_volume')
    .outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(ack.data.outputs), declared);
});
