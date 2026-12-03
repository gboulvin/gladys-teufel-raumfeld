# Teufel Raumfeld

Control your Teufel Raumfeld multiroom speakers from Gladys, over your local network. Each room becomes a music player.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Teufel Raumfeld** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and enter the **address of the Raumfeld host**: the Connector, or the speaker acting as host (IP address or name, port 47365 is used). Optionally set the refresh interval (15 s by default). Save, then use **Test the connection**: it counts the rooms found. Everything stays on your local network, no account is needed.

## Usage

Open the **Discovery** tab: each Raumfeld room appears as a music player with its volume, mute, playback state, previous/next buttons and the current title, artist, album, artwork, duration and position. Add the rooms you want. Volume and mute are per room; play, pause, previous and next act on the zone the room belongs to. A room that is not in a zone plays nothing and refuses these commands.

## Scenes and dashboards

**Triggers**: _Playback state changed_ (filter by room and by new state) and _Track changed_ (variables: room, title, artist, album). They fire on a change only, never on the first read.

**Actions**: _Set the volume of a room_, _Control the playback of a room_ (play, pause, next, previous) and _Pause every room_.

**Widget**: _Raumfeld rooms_ shows what each room plays and has a button to pause everything.

## Help

Rooms do not answer? Check the host address, that the host is on and reachable from the Gladys machine (the integration cannot use multicast discovery). A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-teufel-raumfeld/issues).
