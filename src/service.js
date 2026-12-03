// -----------------------------------------------------------------------------
// The integration's runtime: reads the Raumfeld rooms, publishes them to Gladys
// and runs the commands. index.js only wires the SDK to it.
//
// The rooms are read on a timer (`poll_frequency`): a Raumfeld host has no
// push channel we can reach from a container without UPnP multicast. Each read
// publishes the now-playing states, fires the scene triggers on a CHANGE (never
// on the first read, never on a repeated value) and reflects reachability in
// the device badge and the connection status.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_TYPES,
  DEVICE_TRANSPORTS,
  MUSIC_PLAYBACK_STATE,
} from '@gladysassistant/integration-sdk';
import { RaumfeldClient } from './raumfeld.js';
import { buildRoomDevice, roomExternalId } from './devices/room.js';

const logger = createLogger({ name: 'service' });

const { MUSIC } = DEVICE_FEATURE_TYPES;

// Scene trigger keys, as declared in the manifest `scene_triggers`. Keys are
// forever: scenes store them.
export const TRIGGERS = {
  PLAYBACK_STATE_CHANGED: 'playback_state_changed',
  TRACK_CHANGED: 'track_changed',
};
export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

export const PLAYBACK_STATE_NAMES = {
  [MUSIC_PLAYBACK_STATE.PLAYING]: 'playing',
  [MUSIC_PLAYBACK_STATE.PAUSED]: 'paused',
  [MUSIC_PLAYBACK_STATE.IDLE]: 'idle',
  [MUSIC_PLAYBACK_STATE.BUFFERING]: 'playing',
};

const NOT_CONFIGURED = {
  en: 'Enter the address of the Raumfeld host in the configuration.',
  fr: "Indiquez l'adresse de l'hôte Raumfeld dans la configuration.",
  de: 'Geben Sie die Adresse des Raumfeld-Hosts in der Konfiguration ein.',
  es: 'Indique la dirección del host Raumfeld en la configuración.',
};
const UNREACHABLE = {
  en: 'The Raumfeld host does not answer, check its address and that it is on.',
  fr: "L'hôte Raumfeld ne répond pas, vérifiez son adresse et qu'il est allumé.",
  de: 'Der Raumfeld-Host antwortet nicht, prüfen Sie Adresse und Stromversorgung.',
  es: 'El host Raumfeld no responde, compruebe su dirección y que esté encendido.',
};

export class RaumfeldService {
  constructor(gladys, { createClient = (host) => new RaumfeldClient({ host }) } = {}) {
    this.gladys = gladys;
    this.createClient = createClient;
    this.config = { host: '', poll_frequency: 15 };
    this.client = null;
    this.rooms = [];
    this.states = new Map(); // room external id -> last read state
    this.reachable = null;
    this.timer = null;
    this.refreshing = null;
  }

  /** Apply a (new) configuration. */
  configure(config) {
    this.config = config;
    this.client = config.host ? this.createClient(config.host) : null;
    this.rooms = [];
    this.states.clear();
    this.reachable = null;
  }

  get configured() {
    return this.client !== null;
  }

  /** Rooms of the installation, with their device external id. */
  async loadRooms() {
    this.rooms = (await this.client.getRooms()).map((room) => ({
      ...room,
      externalId: roomExternalId(this.gladys, room),
    }));
    return this.rooms;
  }

  /** The discovery payload: one device per room. Empty while not configured. */
  async discoverDevices() {
    if (!this.configured) {
      return [];
    }
    return (await this.loadRooms()).map((room) => buildRoomDevice(this.gladys, room));
  }

  roomByExternalId(externalId) {
    return this.rooms.find((room) => room.externalId === externalId);
  }

  // Resolve the room a command targets, reloading the topology once when the
  // user regrouped the speakers since the last read.
  async findRoom(externalId) {
    if (!this.configured) {
      throw new Error('The Raumfeld host is not configured');
    }
    let room = this.roomByExternalId(externalId);
    if (!room) {
      await this.loadRooms();
      room = this.roomByExternalId(externalId);
    }
    if (!room) {
      throw new Error(`Unknown room ${externalId}`);
    }
    return room;
  }

  /**
   * Run a command on a feature type (volume, mute, playback_state, next...).
   * The state is re-read at once, so the confirmation reaches Gladys.
   */
  async command(externalId, type, value) {
    const room = await this.findRoom(externalId);
    const { client } = this;
    if (type === MUSIC.VOLUME) {
      await client.setVolume(room, value);
    } else if (type === MUSIC.MUTE) {
      await client.setMute(room, Number(value) === 1);
    } else if (type === MUSIC.PLAYBACK_STATE) {
      const state = Number(value);
      if (state === MUSIC_PLAYBACK_STATE.PLAYING) await client.play(room);
      else if (state === MUSIC_PLAYBACK_STATE.PAUSED) await client.pause(room);
      else if (state === MUSIC_PLAYBACK_STATE.IDLE) await client.stop(room);
      else throw new Error(`Unsupported playback state ${value}`);
    } else if (type === MUSIC.PLAY) {
      await client.play(room);
    } else if (type === MUSIC.PAUSE) {
      await client.pause(room);
    } else if (type === MUSIC.NEXT) {
      await client.next(room);
    } else if (type === MUSIC.PREVIOUS) {
      await client.previous(room);
    } else {
      throw new Error(`No command for the feature type ${type}`);
    }
    await this.refreshRoom(room);
    return room;
  }

  /** Playback commands of the scene action and widget, by name. */
  async playback(externalId, command) {
    const types = {
      play: MUSIC.PLAY,
      pause: MUSIC.PAUSE,
      next: MUSIC.NEXT,
      previous: MUSIC.PREVIOUS,
    };
    if (!types[command]) {
      throw new Error(`Unknown playback command ${command}`);
    }
    await this.command(externalId, types[command], 1);
  }

  /** Pause every room that plays. Resolves the number of rooms paused. */
  async pauseAll() {
    if (!this.configured) {
      throw new Error('The Raumfeld host is not configured');
    }
    await this.loadRooms();
    const zones = new Map(this.rooms.filter((room) => room.zoneUdn).map((r) => [r.zoneUdn, r]));
    await Promise.all([...zones.values()].map((room) => this.client.pause(room)));
    await this.refresh();
    return zones.size;
  }

  /** Read one room and publish what changed. */
  async refreshRoom(room) {
    const state = await this.client.readRoom(room);
    const { externalId } = room;
    const previous = this.states.get(externalId);
    this.states.set(externalId, state);

    await this.gladys.publishNowPlaying(externalId, state);

    // Events only on a CHANGE of a room already known: a restart or a regroup
    // is not "the music changed".
    if (previous) {
      const name = PLAYBACK_STATE_NAMES[state.playback_state];
      if (name !== PLAYBACK_STATE_NAMES[previous.playback_state]) {
        await this.gladys.publishSceneEvent(TRIGGERS.PLAYBACK_STATE_CHANGED, {
          device: externalId,
          room: room.name,
          state: name,
        });
      }
      if (state.title && state.title !== previous.title) {
        await this.gladys.publishSceneEvent(TRIGGERS.TRACK_CHANGED, {
          device: externalId,
          room: room.name,
          title: state.title,
          artist: state.artist,
          album: state.album,
        });
      }
    }
    return state;
  }

  /** One full read of the installation. Concurrent calls share one read. */
  refresh() {
    this.refreshing ??= this.doRefresh().finally(() => {
      this.refreshing = null;
    });
    return this.refreshing;
  }

  async doRefresh() {
    if (!this.configured) {
      await this.setReachable(false, NOT_CONFIGURED);
      return;
    }
    try {
      await this.loadRooms();
      const results = await Promise.allSettled(this.rooms.map((room) => this.refreshRoom(room)));
      for (const result of results) {
        if (result.status === 'rejected') {
          logger.warn(`Reading a room failed: ${result.reason?.message}`);
        }
      }
      await this.setReachable(true);
    } catch (err) {
      logger.warn(`Reading the Raumfeld host failed: ${err.message}`);
      await this.setReachable(false, UNREACHABLE);
    }
  }

  // Connection status and transport badge, published on a change only.
  async setReachable(reachable, message) {
    if (this.reachable === reachable) {
      return;
    }
    this.reachable = reachable;
    await this.gladys.setConnectionStatus(reachable, reachable ? undefined : message);
    if (this.rooms.length > 0) {
      await this.gladys.publishTransports(
        this.rooms.map((room) => ({
          external_id: room.externalId,
          transport: reachable ? DEVICE_TRANSPORTS.LOCAL : DEVICE_TRANSPORTS.UNREACHABLE,
        })),
      );
    }
  }

  /** Start reading on a timer; returns the cleanup function. */
  start() {
    this.stop();
    this.refresh().catch((err) => logger.error('Refresh failed', err));
    this.timer = setInterval(
      () => this.refresh().catch((err) => logger.error('Refresh failed', err)),
      this.config.poll_frequency * 1000,
    );
    return () => this.stop();
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }

  /** Check the host answers, for the `test_connection` action. */
  async testConnection() {
    const rooms = await this.client.getRooms();
    return rooms;
  }
}
