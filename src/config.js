// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user in Gladys from the
// `config_schema` of the manifest. This module provides the defaults and
// normalizes the received object, so the rest of the code never deals with
// `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // Address of the Raumfeld host (the Connector or the speaker acting as host).
  host: '',
  // Seconds between two reads of the rooms (now playing, volume).
  poll_frequency: 15,
};

export const MIN_POLL_FREQUENCY = 5;
export const MAX_POLL_FREQUENCY = 300;

// Hostname or IPv4 address only. The user may paste "http://192.168.1.20:47365/":
// scheme, port and path are dropped (the port is fixed by Raumfeld). The value
// ends up in a URL, so anything else is refused rather than escaped.
export function normalizeHost(raw) {
  const host = String(raw ?? '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/[:/].*$/, '');
  return /^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$/.test(host) ? host : '';
}

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    host: normalizeHost(raw.host),
    // Config may arrive as strings from a form; keep it in the declared range.
    poll_frequency: Number.isFinite(frequency)
      ? Math.min(MAX_POLL_FREQUENCY, Math.max(MIN_POLL_FREQUENCY, frequency))
      : DEFAULT_CONFIG.poll_frequency,
  };
}
