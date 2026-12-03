// A fake Raumfeld host: serves /getZones, the UPnP descriptions and the SOAP
// control URLs from memory. Tests never touch the network.

import { RaumfeldClient } from '../src/raumfeld.js';

export const ZONES_XML = `<?xml version="1.0"?>
<zoneConfig>
  <zones>
    <zone udn="uuid:zone-1">
      <room udn="uuid:room-kitchen" name="Kitchen"><renderer udn="uuid:rend-kitchen" name="Kitchen"/></room>
      <room udn="uuid:room-hall" name="Hall &amp; Stairs"><renderer udn="uuid:rend-hall" name="Hall"/></room>
    </zone>
  </zones>
  <unassignedRooms>
    <room udn="uuid:room-office" name="Office"><renderer udn="uuid:rend-office" name="Office"/></room>
  </unassignedRooms>
</zoneConfig>`;

const DIDL = (title) =>
  `&lt;DIDL-Lite&gt;&lt;item&gt;&lt;dc:title&gt;${title}&lt;/dc:title&gt;&lt;upnp:artist&gt;Daft Punk&lt;/upnp:artist&gt;&lt;upnp:album&gt;Discovery&lt;/upnp:album&gt;&lt;upnp:albumArtURI&gt;http://host/art.jpg&lt;/upnp:albumArtURI&gt;&lt;/item&gt;&lt;/DIDL-Lite&gt;`;

const description = () =>
  `<root><device><serviceList>
    <service><serviceType>urn:schemas-upnp-org:service:AVTransport:1</serviceType><controlURL>/av/ctrl</controlURL></service>
    <service><serviceType>urn:schemas-upnp-org:service:RenderingControl:1</serviceType><controlURL>/rc/ctrl</controlURL></service>
  </serviceList></device></root>`;

export function createFakeHost() {
  const host = {
    transportState: 'PLAYING',
    title: 'One More Time',
    volumes: {},
    muted: {},
    calls: [],
    down: false,
    fetch: async (url, options = {}) => {
      if (host.down) {
        throw new Error('connect ECONNREFUSED');
      }
      const { pathname } = new URL(url);
      const ok = (text) => ({ ok: true, status: 200, text: async () => text });
      if (pathname === '/getZones') return ok(ZONES_XML);
      if (pathname.endsWith('/DeviceDescription.xml')) {
        return ok(description());
      }
      const action = /#(\w+)"$/.exec(options.headers?.SOAPAction)?.[1];
      const body = options.body ?? '';
      const target = decodeURIComponent(pathname);
      host.calls.push({ path: target, action, body });
      if (action === 'GetVolume')
        return ok(`<CurrentVolume>${host.volumes.default ?? 25}</CurrentVolume>`);
      if (action === 'GetMute') return ok('<CurrentMute>0</CurrentMute>');
      if (action === 'GetTransportInfo') {
        return ok(`<CurrentTransportState>${host.transportState}</CurrentTransportState>`);
      }
      if (action === 'GetPositionInfo') {
        return ok(
          `<TrackMetaData>${DIDL(host.title)}</TrackMetaData><TrackDuration>0:03:25</TrackDuration><RelTime>0:01:05</RelTime>`,
        );
      }
      return ok('<ok/>');
    },
  };
  host.client = () => new RaumfeldClient({ host: 'raumfeld.local', fetchImpl: host.fetch });
  return host;
}
