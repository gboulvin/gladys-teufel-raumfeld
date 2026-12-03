import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { RaumfeldService } from '../src/service.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ROOMS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { registerHandlers } from '../src/handlers.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeHost } from './helpers.js';

async function setup(host = 'raumfeld.local') {
  const fakeHost = createFakeHost();
  const gladys = createFakeGladys();
  const service = new RaumfeldService(gladys, { createClient: () => fakeHost.client() });
  service.configure(normalizeConfig({ host }));
  registerHandlers(gladys, service, { SCENE_ACTIONS, WIDGETS });
  await service.refresh();
  return { fakeHost, gladys, service };
}

test('the rooms content is rendered exactly as sent', async () => {
  const { gladys } = await setup();
  const ack = await gladys.fake.widgetGet(ROOMS_WIDGET);
  assert.equal(ack.success, true);
  assert.deepEqual(validateWidgetContent(ack.data.content), []);
  const status = ack.data.content.components.find((c) => c.type === 'status');
  assert.equal(status.items.length, 3);
  assert.match(status.items[0].value, /Daft Punk - One More Time/);
});

test('the widget asks to configure the host when there is none', async () => {
  const { gladys } = await setup('');
  const ack = await gladys.fake.widgetGet(ROOMS_WIDGET);
  assert.deepEqual(validateWidgetContent(ack.data.content), []);
  assert.equal(ack.data.content.components[0].type, 'text');
});

test('the pause button pauses the rooms', async () => {
  const { fakeHost, gladys } = await setup();
  const ack = await gladys.fake.widgetAction(ROOMS_WIDGET, 'pause_all');
  assert.equal(ack.success, true);
  assert.ok(fakeHost.calls.some((c) => c.action === 'Pause'));
});

test('an unknown widget action fails', async () => {
  const { gladys } = await setup();
  assert.equal((await gladys.fake.widgetAction(ROOMS_WIDGET, 'nope')).success, false);
});

test('refreshWidgets nudges every widget', async () => {
  const { gladys } = await setup();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, [ROOMS_WIDGET]);
});
