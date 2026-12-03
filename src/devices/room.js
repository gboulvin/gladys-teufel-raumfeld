// -----------------------------------------------------------------------------
// Device type: ROOM. One Raumfeld room is one music player in Gladys.
//
// The features follow the SDK's music-player contract (category `music`): the
// now-playing ones are published with `gladys.publishNowPlaying`, the writable
// ones come back through `onSetValue` (see src/service.js).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'room';

const { MUSIC } = DEVICE_FEATURE_TYPES;

// `read_only` and the range per feature. Text and image features have no range
// (0/0), but Gladys still stores `min` and `max` NOT NULL.
const FEATURES = [
  { type: MUSIC.VOLUME, name: 'Volume', max: 100, unit: DEVICE_FEATURE_UNITS.PERCENT },
  { type: MUSIC.PLAYBACK_STATE, name: 'Playback state', max: 3 },
  { type: MUSIC.MUTE, name: 'Mute', max: 1 },
  { type: MUSIC.PREVIOUS, name: 'Previous track', max: 1, command: true },
  { type: MUSIC.NEXT, name: 'Next track', max: 1, command: true },
  { type: MUSIC.TITLE, name: 'Title', readOnly: true },
  { type: MUSIC.ARTIST, name: 'Artist', readOnly: true },
  { type: MUSIC.ALBUM, name: 'Album', readOnly: true },
  { type: MUSIC.ARTWORK, name: 'Artwork', readOnly: true },
  { type: MUSIC.DURATION, name: 'Duration', readOnly: true, max: 86400 },
  { type: MUSIC.POSITION, name: 'Position', readOnly: true, max: 86400 },
];

/**
 * The external id of a room device. The platform id is the udn of the room
 * (stable on the Raumfeld side), never its name, which the user can change.
 */
export function roomExternalId(gladys, room) {
  return gladys.externalIds(DEVICE_TYPE, room.udn.replace(/^uuid:/, '')).device;
}

/** The discovery payload of one room. */
export function buildRoomDevice(gladys, room) {
  const ids = gladys.externalIds(DEVICE_TYPE, room.udn.replace(/^uuid:/, ''));
  return {
    name: room.name,
    external_id: ids.device,
    features: FEATURES.map((feature) => ({
      name: feature.name,
      // `${device}:${type}` is the id publishNowPlaying publishes to.
      external_id: ids.feature(feature.type),
      category: DEVICE_FEATURE_CATEGORIES.MUSIC,
      type: feature.type,
      ...(feature.unit ? { unit: feature.unit } : {}),
      min: 0,
      max: feature.max ?? 0,
      read_only: Boolean(feature.readOnly),
      // The player is the source of truth: the new value arrives when it
      // confirms the command. Next/previous are one-shot commands.
      has_feedback: !feature.readOnly && !feature.command,
      keep_history: false,
    })),
  };
}
