# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-03

### Added

- First version of the Teufel Raumfeld integration, created from the Gladys JavaScript template: one music player per Raumfeld room (volume, mute, playback state, previous/next, title, artist, album, artwork, duration, position), read from the local Raumfeld host.
- Scene triggers `playback_state_changed` and `track_changed`, scene actions `set_volume`, `control_playback` and `pause_all`, the `rooms_overview` dashboard widget and a `test_connection` configuration button.
- Descriptions and texts in English, French, German and Spanish.

### Changed

- The SDK `@gladysassistant/integration-sdk` is at its latest version (0.16.1); no upgrade was needed.

### Removed

- The template's demo devices, weather example, `identify` action and demo widget.

[Unreleased]: https://github.com/gboulvin/gladys-teufel-raumfeld/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-teufel-raumfeld/releases/tag/v1.1.0
