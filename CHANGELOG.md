# Changelog

All notable changes to this project are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-29

First versioned release. The site is now a games hub at [games.melkoh.dev](https://games.melkoh.dev/), with Heads Up as its first game.

### Added

- A hub page that lists the games, in all 10 languages.
- The language you pick carries over between the hub and the games.
- Keyboard instructions for playing Heads Up on a computer.
- Automatic checks on every pull request.

### Changed

- Heads Up moved to [/heads-up/](https://games.melkoh.dev/heads-up/) and has a new phone-first design.
- The word always runs along the long edge of the phone, even with rotation locked, and is sized to fill the screen.
- The background drains as time runs out, and the whole screen changes for "Got it" and "Pass".

### Fixed

- Tilting to answer now works whichever way round the phone is held.
- Raising the phone at the start of a round no longer counts as an answer.

[1.0.0]: https://github.com/Melkoh02/games/releases/tag/v1.0.0
