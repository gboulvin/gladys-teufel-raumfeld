// -----------------------------------------------------------------------------
// Dashboard widget: what every room plays, and a "pause everything" shortcut.
// Declared in the manifest `widgets`, registered by index.js. The content is
// declarative (the core renders it with its theme and translations).
// -----------------------------------------------------------------------------

import {
  createLogger,
  MUSIC_PLAYBACK_STATE,
  WIDGET_COLORS,
} from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'widgets' });

export const ROOMS_WIDGET = 'rooms_overview';
const ACTIONS = { PAUSE_ALL: 'pause_all' };

const STATE_LABELS = {
  [MUSIC_PLAYBACK_STATE.PLAYING]: {
    en: 'Playing',
    fr: 'Lecture',
    de: 'Wiedergabe',
    es: 'Reproduciendo',
  },
  [MUSIC_PLAYBACK_STATE.PAUSED]: { en: 'Paused', fr: 'En pause', de: 'Pausiert', es: 'En pausa' },
  [MUSIC_PLAYBACK_STATE.IDLE]: { en: 'Idle', fr: 'Inactive', de: 'Inaktiv', es: 'Inactiva' },
  [MUSIC_PLAYBACK_STATE.BUFFERING]: { en: 'Loading', fr: 'Chargement', de: 'Lädt', es: 'Cargando' },
};
const STATE_COLORS = {
  [MUSIC_PLAYBACK_STATE.PLAYING]: WIDGET_COLORS.SUCCESS,
  [MUSIC_PLAYBACK_STATE.PAUSED]: WIDGET_COLORS.WARNING,
  [MUSIC_PLAYBACK_STATE.IDLE]: WIDGET_COLORS.NEUTRAL,
  [MUSIC_PLAYBACK_STATE.BUFFERING]: WIDGET_COLORS.INFO,
};

// The status list holds 10 rows at most.
const MAX_ROOMS = 10;

export const WIDGETS = {
  [ROOMS_WIDGET]: {
    async get(_gladys, { service }) {
      logger.debug(`onWidgetGet <- ${ROOMS_WIDGET}`);
      if (!service.configured) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: {
                en: 'Set the Raumfeld host address in the configuration.',
                fr: "Indiquez l'adresse de l'hôte Raumfeld dans la configuration.",
                de: 'Geben Sie die Adresse des Raumfeld-Hosts in der Konfiguration ein.',
                es: 'Indique la dirección del host Raumfeld en la configuración.',
              },
            },
          ],
        };
      }
      const items = service.rooms.slice(0, MAX_ROOMS).map((room) => {
        const state = service.states.get(room.externalId);
        const playback = state?.playback_state ?? MUSIC_PLAYBACK_STATE.IDLE;
        // A value is a string or a multi-language object, never both: the
        // track title wins over the state label while something plays.
        const track = [state?.artist, state?.title].filter(Boolean).join(' - ');
        return {
          label: room.name.slice(0, 40),
          icon: 'speaker',
          value:
            playback === MUSIC_PLAYBACK_STATE.PLAYING && track
              ? track.slice(0, 60)
              : STATE_LABELS[playback],
          color: STATE_COLORS[playback],
        };
      });
      const components = [];
      if (items.length > 0) {
        components.push({ type: 'status', items });
      }
      components.push({
        type: 'button',
        label: {
          en: 'Pause all rooms',
          fr: 'Tout mettre en pause',
          de: 'Alles pausieren',
          es: 'Pausar todo',
        },
        icon: 'pause',
        style: 'secondary',
        action: { key: ACTIONS.PAUSE_ALL },
      });
      return { ttl_seconds: 30, components };
    },

    async action(_gladys, { actionKey, service }) {
      logger.info(`onWidgetAction <- ${ROOMS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.PAUSE_ALL) {
        await service.pauseAll();
        return {
          en: 'All rooms are paused.',
          fr: 'Toutes les pièces sont en pause.',
          de: 'Alle Räume sind pausiert.',
          es: 'Todas las habitaciones están en pausa.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
