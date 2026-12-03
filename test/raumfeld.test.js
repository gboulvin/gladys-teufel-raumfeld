import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MUSIC_PLAYBACK_STATE } from '@gladysassistant/integration-sdk';
import { parseDuration, parseTrackMetadata, parseZones } from '../src/raumfeld.js';
import { ZONES_XML, createFakeHost } from './helpers.js';

test('parseZones lists the rooms of the zones and the unassigned ones', () => {
  const rooms = parseZones(ZONES_XML);
  assert.deepEqual(
    rooms.map((room) => [room.name, room.zoneUdn, room.rendererUdn]),
    [
      ['Kitchen', 'uuid:zone-1', 'uuid:rend-kitchen'],
      ['Hall & Stairs', 'uuid:zone-1', 'uuid:rend-hall'],
      ['Office', null, 'uuid:rend-office'],
    ],
  );
});

test('parseDuration reads H:MM:SS and ignores anything else', () => {
  assert.equal(parseDuration('0:03:25'), 205);
  assert.equal(parseDuration('1:00:00.000'), 3600);
  assert.equal(parseDuration('NOT_IMPLEMENTED'), 0);
});

test('parseTrackMetadata reads the escaped DIDL-Lite', () => {
  const track = parseTrackMetadata(
    '&lt;item&gt;&lt;dc:title&gt;A &amp;amp; B&lt;/dc:title&gt;&lt;/item&gt;',
  );
  assert.equal(track.title, 'A & B');
  assert.equal(track.artworkUrl, null);
});

test('readRoom reads the volume, the state and the track of a room in a zone', async () => {
  const host = createFakeHost();
  const [kitchen] = await host.client().getRooms();
  const state = await host.client().readRoom(kitchen);
  assert.equal(state.volume, 25);
  assert.equal(state.playback_state, MUSIC_PLAYBACK_STATE.PLAYING);
  assert.equal(state.title, 'One More Time');
  assert.equal(state.artist, 'Daft Punk');
  assert.equal(state.duration, 205);
  assert.equal(state.position, 65);
});

test('an unassigned room is idle and is not sent a transport command', async () => {
  const host = createFakeHost();
  const client = host.client();
  const office = (await client.getRooms()).find((room) => room.name === 'Office');
  assert.equal((await client.readRoom(office)).playback_state, MUSIC_PLAYBACK_STATE.IDLE);
  assert.throws(() => client.play(office), /not in a zone/);
});

test('volume goes to the room renderer, clamped, and playback to the zone', async () => {
  const host = createFakeHost();
  const client = host.client();
  const [kitchen] = await client.getRooms();
  await client.setVolume(kitchen, 150);
  await client.pause(kitchen);
  const volume = host.calls.find((call) => call.action === 'SetVolume');
  assert.match(volume.body, /<DesiredVolume>100<\/DesiredVolume>/);
  assert.equal(host.calls.find((call) => call.action === 'Pause').action, 'Pause');
});

test('a host that answers an error is reported', async () => {
  const client = createFakeHost().client();
  client.fetchImpl = async () => ({ ok: false, status: 500, text: async () => '' });
  await assert.rejects(client.getRooms(), /HTTP 500/);
});
