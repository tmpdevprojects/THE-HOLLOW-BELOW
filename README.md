# The Hollow Bellow
A Unity 6 horror game project focused on hyperrealism and psychological dread.

## Project Structure
- `Assets/Scenes/` — Scenes (Main, Menu)
- `Assets/Scripts/` — Core gameplay and hyperrealism scripts
- `Packages/manifest.json` — Unity package manifest

## Core Scripts
| Script | Purpose |
|---|---|
| `GameManager.cs` | Manages game state (Menu → Playing → Paused → GameOver) |
| `PlayerController.cs` | Player movement + vision blur + heartbeat audio |
| `HorrorEnemy.cs` | Patrol enemy with flicker material effect |
| `FlickerLight.cs` | Real-time flicker intensity for horror lighting |
| `Hyperrealism.cs` | Post-processing settings (motion blur, bloom, AO) |

## Hyperrealism Checklist
1. **Flicker lights** — `FlickerLight` components control candle/lantern intensity jitter
2. **Player vision** — subtle blur and heartbeat audio during tense moments
3. **Enemy flicker** — enemies' materials flicker via `_Flicker` float property
4. **Post‑processing** — enable Motion Blur, Bloom, and Ambient Occlusion in Quality Settings
5. **Camera FOV** — set to 90° for wider perception
6. **Audio** — low‑volume pulsing heartbeat that reacts to player proximity

## Getting Started
1. Open `TheHollowBellow/` in Unity 6
2. Scenes are in `Assets/Scenes/` — start with `Menu.unity`
3. Attach scripts to GameObjects as needed
4. Adjust flicker intensities in the Inspector to taste

---
Generated with Claude Code