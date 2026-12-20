# Deadlock Buff Tracker

> Fork of [cheazycrust/deadlock-bufftracker](https://github.com/cheazycrust/deadlock-bufftracker) that makes the mod work together with CompLock's HUD++ and accepts the wording of the game's pickup messages in other languages, such as Spanish.

A small HUD mod for [Deadlock](https://store.steampowered.com/app/1422450/Deadlock/) that lists the permanent buffs you collected this match while you hold **Extra Info** (Alt by default) or **HUD detail view** (Tab by default).

The list sits above the stat rows in the bottom left, grouped like Valve's stat columns into *Weapon*, *Vitality* and *Spirit*. Each row shows how often you got a buff and the total, e.g. `Weapon Damage ×2 (+6%)`.

## Features

- Counts permanent buffs from every source, including Violet's *Still Life* sketches
- Only shows buff types you actually collected
- Moves up automatically when the stat rows grow
- Starts empty every match, buffs from the hideout don't carry over
- Buff names follow your game language
- Only reads the buff messages the game already shows, no code injection

## Installation

**Manual:**

1. Download `hud_bufftracker.vpk` from the [latest release](../../releases/latest), or build it [from source](#building-from-source). The original project's downloads do not contain the changes of this fork.
2. Rename it to the next free number, e.g. `pak05_dir.vpk` if `pak01`–`pak04` exist. Numbers must not have gaps.
3. Put it into `Deadlock/game/citadel/addons/`.
4. Make sure `game/citadel/gameinfo.gi` contains `Game citadel/addons` above `Game citadel`.

## Compatibility

The mod replaces `panorama/layout/citadel_hud_active_player_stats.xml` and `panorama/layout/citadel_hud_modifier_message.xml`. Other mods that replace one of these files conflict with it: only the one loaded first is used.

*CompLock* (HUD++) works alongside it. HUD++ deletes the stat panel while it is closed, so the buffs are counted in the buff message panel (`bufftracker_counter.js`), which exists for the whole match, and the stat panel only displays them (`bufftracker.js`).

Deadlock updates that change the stat panel or the buff messages may require an update of this mod.

## Building from source

To build the mod yourself:

Requires [modlock](https://github.com/paralin/modlock).

```
modlock panorama compile -o hud_bufftracker.vpk bufftracker
```

To see what the mod counts, set `DEBUG` to `true` at the top of `bufftracker/panorama/scripts/bufftracker_counter.js` and rebuild. The console then logs every buff message with `[BuffTracker]`.

## Releases

Every push to `main` builds the mod with GitHub Actions. If something in `bufftracker/` changed since the last release, the build is published as a new version:

- The last number goes up by default, e.g. `v1.1.0` to `v1.1.1`.
- `[minor]` or `[major]` in a commit message raises the second or the first number instead.

To release by hand, start the [workflow](../../actions/workflows/build.yml) with *Run workflow* and choose which number to raise.

## Known limitations

- Only buffs collected while the HUD is running are counted. After a reconnect the list starts empty.
- Totals are the plain sum of the messages. The game stacks cooldown reduction and resistances multiplicatively, so its own value can be slightly lower (e.g. 2.23% instead of 2.25%).
- Only known permanent buff types are counted. If a Deadlock update adds a new one, it shows up after the next mod update.

## License

The script, the stylesheet and all changes are licensed under [MIT](LICENSE). `citadel_hud_active_player_stats.xml` and `citadel_hud_modifier_message.xml` are based on Valve's original files; Valve's content remains the property of Valve Corporation. This project is not affiliated with Valve.