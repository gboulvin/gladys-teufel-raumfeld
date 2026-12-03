// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Declared in the
// manifest `scene_actions` and registered by index.js with `onSceneAction`.
//
// Scene TRIGGERS are the other direction: they are fired by the service when a
// room changes (see src/service.js).
//
// Throwing fails THIS action only (the scene logs it and continues): return an
// output and let the scene author gate on it. Never fire a scene event as a
// consequence of an action: a scene bound to it would loop.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_FEATURE_TYPES } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async set_volume(_gladys, { fields, service }) {
    logger.info(`Scene action set_volume <- ${fields.device} = ${fields.volume}`);
    await service.command(fields.device, DEVICE_FEATURE_TYPES.MUSIC.VOLUME, fields.volume);
    return { volume: Math.round(Math.min(100, Math.max(0, Number(fields.volume)))) };
  },

  async control_playback(_gladys, { fields, service }) {
    logger.info(`Scene action control_playback <- ${fields.device} ${fields.command}`);
    await service.playback(fields.device, fields.command);
    return { done: true };
  },

  async pause_all(_gladys, { service }) {
    logger.info('Scene action pause_all');
    return { rooms: await service.pauseAll() };
  },
};
