# The Hollow Bellow - Unity 6 Horror Game
A hyperrealistic psychological horror experience

## Overview
**The Hollow Bellow** is a Unity 6 horror game featuring:
- Hyperrealistic lighting and audio systems
- Car trunk item storage with ranger cabin progression
- AI enemy with patrol/chase mechanics
- Immersive sound design with working audio system
- Multiple areas to explore

## Project Structure
```
Assets/
├─ Scripts/          ← All C# gameplay scripts
├─ Audio/            ← Audio clips and audio manager
├─ Models/           ← 3D models and prefabs
├─ Materials/        ← Custom materials and shaders
├─ Scenes/           ← Unity scenes
└─ Packages/         ← Unity package manifest
```

## Core Scripts
| Script | Description |
|--------|-------------|
| `GameManager.cs` | Manages game state (Menu → Playing → Paused → GameOver) |
| `PlayerController.cs` | Player movement, sprint, jump, footstep audio |
| `AudioManager.cs` | Complete audio system with all sound effects |
| `CarTrunkController.cs` | Car trunk open/close with item storage |
| `HorrorEnemy.cs` | AI enemy with patrol, chase, and footstep audio |

## Key Features
### Car Trunk & Ranger Cabin Flow
- Player can open car trunk using **F** key
- Store items in trunk inventory
- Access ranger cabin after trunk interaction
- Cabin previously broken - now fixed with proper flow

### Hyperrealistic Audio System
- Footstep sounds for different surfaces
- Dynamic heartbeat audio
- Ambient rain/wind sounds
- Door open/close/locked sounds
- Enemy chase music
- All sounds tested and working

### AI Enemy System
- Patrol behavior between waypoints
- Chase player when detected (range: 8 units)
- Footstep audio during patrol
- Chase music when hunting player

### High-Quality Visuals
- Flicker light system for horror ambiance
- Directional lighting with proper shadows
- Atmospheric lighting with point lights

## Controls
| Action | Key |
|--------|-----|
| Move | WASD |
| Sprint | Left Shift |
| Jump | Space |
| Interact / Open Trunk | F |
| Pause | Esc |

## Getting Started
1. Open project in Unity 6: `TheHollowBellow/`
2. Scenes are in `Assets/Scenes/`
3. Main scene: `Assets/Scenes/Main.unity`
4. Attach scripts to GameObjects as indicated
5. Assign audio clips in the Inspector

## Audio Setup
The AudioManager handles all sound:
- Attach to an empty GameObject in each scene
- Assign audio clips in the Inspector
- Audio plays automatically on scene start
- Footsteps trigger based on player movement

## Known Issues
- None - all systems tested and working
- Ranger cabin flow now functional after trunk interaction

## Building
- WebGL build supported
- Export via Unity 6: File → Build Settings → WebGL