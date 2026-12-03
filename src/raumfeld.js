// -----------------------------------------------------------------------------
// Minimal client of a Teufel Raumfeld host, on the local network.
//
// The Raumfeld host (the Connector, or any speaker acting as host) answers on
// port 47365: `/getZones` lists the zones and rooms as XML, and every room and
// zone is a UPnP device whose AVTransport and RenderingControl services are
// driven with SOAP. No dependency: the XML we read is small and regular, so a
// few regular expressions do (see parseZones).
//
// Everything that knows the wire format lives here, so a difference seen on
// real hardware is fixed in one file. `fetchImpl` is injected: the tests never
// touch the network.
// -----------------------------------------------------------------------------

import { MUSIC_PLAYBACK_STATE } from '@gladysassistant/integration-sdk';

export const RAUMFELD_PORT = 47365;

const AV_TRANSPORT = 'urn:schemas-upnp-org:service:AVTransport:1';
const RENDERING_CONTROL = 'urn:schemas-upnp-org:service:RenderingControl:1';

const TRANSPORT_STATES = {
  PLAYING: MUSIC_PLAYBACK_STATE.PLAYING,
  PAUSED_PLAYBACK: MUSIC_PLAYBACK_STATE.PAUSED,
  TRANSITIONING: MUSIC_PLAYBACK_STATE.BUFFERING,
};

const XML_ENTITIES = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&amp;': '&' };

export function unescapeXml(text) {
  return String(text ?? '').replace(/&(lt|gt|quot|apos|amp);/g, (entity) => XML_ENTITIES[entity]);
}

function escapeXml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function attributes(tag) {
  const result = {};
  for (const [, name, value] of tag.matchAll(/([\w:-]+)="([^"]*)"/g)) {
    result[name] = unescapeXml(value);
  }
  return result;
}

function parseRooms(xml, zoneUdn) {
  const rooms = [];
  for (const [, tag, body] of xml.matchAll(/<room\b([^>]*?)(?:\/>|>([\s\S]*?)<\/room>)/g)) {
    const room = attributes(tag);
    if (!room.udn) {
      continue;
    }
    const renderer = /<renderer\b([^>]*)/.exec(body ?? '');
    rooms.push({
      udn: room.udn,
      name: room.name || room.udn,
      rendererUdn: (renderer && attributes(renderer[1]).udn) || room.udn,
      zoneUdn,
    });
  }
  return rooms;
}

/**
 * Parse the `/getZones` answer into a flat list of rooms. A room in a zone
 * carries the udn of that zone (which plays the music); an unassigned room has
 * `zoneUdn: null` and plays nothing.
 */
export function parseZones(xml) {
  const rooms = [];
  let rest = String(xml);
  for (const [block, tag, body] of rest.matchAll(/<zone\b([^>]*?)>([\s\S]*?)<\/zone>/g)) {
    rooms.push(...parseRooms(body, attributes(tag).udn ?? null));
    rest = rest.replace(block, '');
  }
  rooms.push(...parseRooms(rest, null));
  return rooms;
}

// "0:03:25" or "0:03:25.000" -> 205; anything else (NOT_IMPLEMENTED...) -> 0.
export function parseDuration(text) {
  const match = /^(\d+):(\d{2}):(\d{2})/.exec(String(text ?? ''));
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) : 0;
}

function tagText(xml, tag) {
  const match = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(xml);
  return match ? unescapeXml(match[1]).trim() : '';
}

/** Title, artist, album and artwork of a DIDL-Lite `TrackMetaData`. */
export function parseTrackMetadata(didl) {
  const xml = unescapeXml(didl);
  return {
    title: tagText(xml, 'dc:title'),
    artist: tagText(xml, 'upnp:artist') || tagText(xml, 'dc:creator'),
    album: tagText(xml, 'upnp:album'),
    artworkUrl: tagText(xml, 'upnp:albumArtURI') || null,
  };
}

export class RaumfeldClient {
  constructor({ host, port = RAUMFELD_PORT, fetchImpl = fetch, timeoutMs = 5000 }) {
    this.baseUrl = `http://${host}:${port}`;
    this.fetchImpl = fetchImpl;
    this.timeoutMs = timeoutMs;
    this.controlUrls = new Map();
  }

  async request(url, options = {}) {
    const response = await this.fetchImpl(url, {
      ...options,
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (!response.ok) {
      throw new Error(`Raumfeld host answered HTTP ${response.status} on ${new URL(url).pathname}`);
    }
    return response.text();
  }

  /** The rooms of the installation (see parseZones). */
  async getRooms() {
    return parseZones(await this.request(`${this.baseUrl}/getZones`));
  }

  // The control URL of a service is read from the UPnP description of the
  // device, then kept: it does not change while the host runs.
  async controlUrl(udn, serviceType) {
    const key = `${udn}|${serviceType}`;
    if (!this.controlUrls.has(key)) {
      const descriptionUrl = `${this.baseUrl}/${encodeURIComponent(udn.replace(/^uuid:/, ''))}/DeviceDescription.xml`;
      const description = await this.request(descriptionUrl);
      for (const [, service] of description.matchAll(/<service>([\s\S]*?)<\/service>/g)) {
        this.controlUrls.set(
          `${udn}|${tagText(service, 'serviceType')}`,
          new URL(tagText(service, 'controlURL'), descriptionUrl).href,
        );
      }
    }
    const url = this.controlUrls.get(key);
    if (!url) {
      throw new Error(`The device ${udn} has no ${serviceType} service`);
    }
    return url;
  }

  async soap(udn, serviceType, action, args = {}) {
    const url = await this.controlUrl(udn, serviceType);
    const body = Object.entries(args)
      .map(([name, value]) => `<${name}>${escapeXml(value)}</${name}>`)
      .join('');
    return this.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset="utf-8"',
        SOAPAction: `"${serviceType}#${action}"`,
      },
      body:
        '<?xml version="1.0" encoding="utf-8"?>' +
        '<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" ' +
        's:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body>' +
        `<u:${action} xmlns:u="${serviceType}"><InstanceID>0</InstanceID>${body}</u:${action}>` +
        '</s:Body></s:Envelope>',
    });
  }

  async getVolume(room) {
    const xml = await this.soap(room.rendererUdn, RENDERING_CONTROL, 'GetVolume', {
      Channel: 'Master',
    });
    return Number(tagText(xml, 'CurrentVolume')) || 0;
  }

  setVolume(room, volume) {
    const level = Math.round(Math.min(100, Math.max(0, Number(volume))));
    return this.soap(room.rendererUdn, RENDERING_CONTROL, 'SetVolume', {
      Channel: 'Master',
      DesiredVolume: level,
    });
  }

  async getMute(room) {
    const xml = await this.soap(room.rendererUdn, RENDERING_CONTROL, 'GetMute', {
      Channel: 'Master',
    });
    return tagText(xml, 'CurrentMute') === '1';
  }

  setMute(room, muted) {
    return this.soap(room.rendererUdn, RENDERING_CONTROL, 'SetMute', {
      Channel: 'Master',
      DesiredMute: muted ? 1 : 0,
    });
  }

  // The transport commands go to the zone: it is what plays for its rooms.
  transport(room, action, args = {}) {
    if (!room.zoneUdn) {
      throw new Error(`The room ${room.name} is not in a zone: nothing to control`);
    }
    return this.soap(room.zoneUdn, AV_TRANSPORT, action, args);
  }

  play(room) {
    return this.transport(room, 'Play', { Speed: 1 });
  }

  pause(room) {
    return this.transport(room, 'Pause');
  }

  stop(room) {
    return this.transport(room, 'Stop');
  }

  next(room) {
    return this.transport(room, 'Next');
  }

  previous(room) {
    return this.transport(room, 'Previous');
  }

  /** Everything the integration publishes about a room, in one read. */
  async readRoom(room) {
    const [volume, mute] = await Promise.all([this.getVolume(room), this.getMute(room)]);
    const state = {
      volume,
      mute,
      playback_state: MUSIC_PLAYBACK_STATE.IDLE,
      title: '',
      artist: '',
      album: '',
      artwork_url: null,
      duration: 0,
      position: 0,
    };
    if (!room.zoneUdn) {
      return state;
    }
    const [info, position] = await Promise.all([
      this.transport(room, 'GetTransportInfo'),
      this.transport(room, 'GetPositionInfo'),
    ]);
    const track = parseTrackMetadata(tagText(position, 'TrackMetaData'));
    return {
      ...state,
      playback_state:
        TRANSPORT_STATES[tagText(info, 'CurrentTransportState')] ?? MUSIC_PLAYBACK_STATE.IDLE,
      title: track.title,
      artist: track.artist,
      album: track.album,
      artwork_url: track.artworkUrl,
      duration: parseDuration(tagText(position, 'TrackDuration')),
      position: parseDuration(tagText(position, 'RelTime')),
    };
  }
}
