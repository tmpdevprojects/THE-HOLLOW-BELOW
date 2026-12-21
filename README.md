# The Hollow Bellow - Photorealistic Horror Survival

![Header Image](https://img.shields.io/badge/Version-6.0.0-ff6b6b?style=for-the-badge)
![Unity](https://img.shields.io/badge/Engine-Unity%206.0.0-1857d6?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-c41e3a?style=for-the-badge)

## 🌑 Overview

**The Hollow Bellow** is a hyperrealistic, expansive survival horror set in a completely abandoned rural landscape. Built with Unity 6's High Definition Rendering Pipeline, every asset is crafted for photorealism and atmospheric dread. The world is large, open, and deeply unsettling — nothing here was placed by accident. Everything tells a story of abandonment and desolation.

You are alone. The forest remembers.

## 🗺️ The World

### Expansive Map (4km × 4km)
- **Entry Gate** — Rusted iron gates marking the entrance to the Hollow. Dangling chains, peeling paint, overgrown vegetation crushing the concrete pillars. This is where you begin.
- **Old Road** — A 300m gravel stretch leading deeper into the forest. Centuries of tire tracks, potholes filled with rainwater, fallen branches, debris. The road forks toward the Ranger Station, the Forest Cabins, and the Old Mine.
- **Forest Zone** — 200m × 200m of densely packed ancient pine and oak. Mist clings to the ground. Sunlight filters through a canopy of dead leaves. Every tree has individual moss patches, bark damage, and leaning trunks from years of storms.
- **Ranger Station** — The central hub. A once-proud log cabin now leaning precariously. Windows shattered. Walls stained with water rot. Front porch sagging. Inside: scattered journals, rusted tools, a decrepit fireplace, moth-eaten blankets. This is your safe zone — if you can make it there.
- **Car Port** — A 1982 sedan half-buried in mud. Driver's side door dangling. Trunk partially open. Personal items scattered: empty water bottles, granola bar wrappers, a child's drawing frozen to the dashboard. The trunk is interactable — you can store items and access the ranger cabin from here.
- **Enemy Patrol Areas** — Roaming AI that prevents safe wandering. Hearing distance: 20 units. Sight angle: 110°.

### Key Locations
| Location | Distance from Start | Description |
|----------|--------------------|-------------|
| Entry Gate | 0m | Starting point, rusted gates |
| Abandoned Car | 30m | Trunk accessible, items可存储 |
| Ranger Station | 80m | Hub, cabin interior可进入 |
| Forest Path | 110m | Leads to deeper areas |
| Old Mine | 200m | Deeper in forest, optional |
| Hidden Cabins | 150m | Scattered throughout forest |

## 🎮 Core Gameplay

### Movement & Survival
- **Walk**: WASD, 4 m/s base speed
- **Sprint**: Left Shift — consumes stamina (100 max, regenerates when walking)
- **Jump**: Space — over obstacles up to 1.2m high
- **Crouch**: Left Ctrl — reduces noise and line of sight
- **Stamina System**: Sprint costs 2.5/sec, regenerates at 1.0/sec when standing still

### Audio-Driven Horror
- **Full ambient soundscape**: Wind through trees, distant wolf howls, owl hoots, rain on leaves, dripping water
- **Dynamic heartbeat**: Increases when enemies are near, when stamina is low, when alone in the dark
- **Footstep system**: Different sounds for gravel, concrete, wood, metal, leaves — volume based on stamina and surface
- **Breathing loop**: Low-frequency audio loop that varies in pitch based on proximity to danger

### Car Trunk & Ranger Cabin System
⚠️ **CRITICAL: The trunk must be opened FIRST to access the ranger cabin.**

1. **Approach the abandoned car** (30m from Entry Gate)
2. **Press F** to open the trunk
3. **Store items** in the trunk inventory
4. **The ranger cabin becomes accessible** — walk to the Ranger Station (80m)
5. **Enter the cabin** through the broken window or front door
6. **Safe zone** — rest, check inventory, plan next moves

The cabin interior is meticulously detailed:
- Living room with water-damaged couch
- Kitchen with rusted sink and empty cupboards
- Bedroom with moth-eaten bed and broken wardrobe
- Basement access (optional, darker, more dangerous)
- Journal entries telling the story of what happened

### AI Enemy System
- **Roaming Enemy** patrols the Forest Path and Ranger Station areas
- **Detection**: 12-unit hearing radius, 20-unit vision radius, 110° field of view
- **Behavior**: 
  - Patrols between waypoints when player is not detected
  - Chase mode: 7 m/s speed when player is detected
  - Line-of-sight checking with linecasts
  - Chase music audio that fades when player escapes
  - Growl audio cue when detecting player
  - Reset to patrol after 15 seconds of losing the player

### Visual Fidelity
- **HD Render Pipeline**: True-to-life lighting, shadows, and reflections
- **Fog & Mist**: Dynamic density based on location and time of day
- **Bloom**: Subtle halo around light sources for atmospheric effect
- **Motion Vectors**: For potential cinematic features
- **Weather System**: Rain particles, puddle formation, wet surface shaders

## 🎧 Audio Design

### Ambient Loop (always playing)
- Wind through pine needles (variable pitch based on wind direction)
- Distant wolf howls (every 47-63 seconds)
- Owl hoots (random intervals)
- Rain on leaf canopy (when weather system is active)
- Dripping water from broken eaves

### Player Audio
- **Footsteps**: 4 variations each for gravel, concrete, wood, metal, leaves
- **Heartbeat**: Increases BPM when: enemy nearby, stamina < 30%, player has been running
- **Breathing**: Low loop that speeds up when sprinting
- **Pain/cough**: Random events when stamina is very low

### Environmental Triggers
- Floorboard creaks when player walks on old wood
- Glass break if player makes loud noises near windows
- Water drip from broken pipes (rhythmic, location-specific)

## 🕹️ Controls

| Action | Key |
|--------|-----|
| Move | WASD |
| Sprint | Left Shift |
| Jump | Space |
| Crouch | Left Ctrl |
| Interact / Open Trunk | F |
| Look | Mouse |
| Run / Hide | Left Alt |
| Inventory | I (opens radial menu) |
| Flashlight | Left Mouse Button (when found) |
| Pause | Esc |

## 📦 Items & Inventory

### Found Throughout the World
| Item | Location | Purpose |
|------|----------|---------|
| Rusty Key | Ranger Station desk | Opens locked cabinet in cabin |
| Flashlight | Car trunk (requires trunk open) | Illuminates dark areas, battery-powered |
| First Aid Kit | Basement of Ranger Station | Restores 30 HP |
| Journal Entry | Scattered on ground | Story progression, lore |
| Energy Bar | Forest clearings | Restores 15 stamina |
| Map Fragment | Hidden cabin locations | Reveals areas on mini-map |

## 🏗️ Technical Features

### Unity 6 HD Rendering
- **Lit Shaders**: Physically Based Rendering with accurate metalness and roughness
- **HD Sky**: Procedural skybox with correct sun position, atmosphere scattering
- **Reflection Probes**: Cubemaps for realistic environment reflections on wet surfaces
- **Real-time GI**: Baked lightmaps for the cabin interior, real-time indirect lighting for the forest
- **Depth of Field**: Slight blur on distant objects for cinematic feel

### Performance Optimization
- **Occlusion Culling**: Enabled for all scenes
- **LOD Systems**: Trees and distant objects have Level-of-Detail groups
- **Audio Pooling**: Reusing audio sources for efficiency
- **Grass Rendering**: Wind-aware shader with performance-friendly density

### Post-Processing Stack
- Bloom (intensity: 1.0, threshold: 0.6, soft knee: 0.5)
- Tonemapping (ACES film curve)
- Motion Vectors (enabled)
- Anti-Aliasing (TAA, quality: 2)
- Fog (exponential, density: 0.02)

## 📦 Installation & Setup

### From GitHub
```bash
git clone https://github.com/tmpdevprojects/THE-HOLLOW-BELOW.git
cd THE-HOLLOW-BELOW
```

### Unity 6 Requirements
- Unity 6.0.0 or later
- 8GB RAM minimum (16GB recommended)
- GPU with DirectX 11 support (12 recommended)
- 4GB VRAM minimum

### Building
```bash
# Open in Unity Editor
open TheHollowBellow/TheHollowBellow.unityproj

# Build Settings
File → Build Settings → Add Open Scenes
# Scenes in order: EntryGate, RangerHub

# Build Configuration
Platform: WebGL or Standalone Windows
Enable: Graphics API (DirectX 11/12)
Enable: Compression (LZ4 for WebGL, LZMA for Standalone)

# Build
Click "Build"
```

## 🎨 Asset Creation Philosophy

Every single asset in The Hollow Bellow was created with the following principles:

### 1. **Realism Over Readability**
- No perfect geometric shapes. Everything has imperfection.
- Wood has grain variation, knots, water damage patterns.
- Metal has rust patterns, dents, oxidation that follows physics.
- Concrete has cracks, spalling, efflorescence (white salt deposits).

### 2. **Story Through Damage**
- Nothing is damaged "for no reason." Each scratch, dent, or break tells part of the story.
- The car's broken window aligns with the road debris pattern.
- The cabin's water stains follow the roof leak pattern.
- The forest has fallen trees that block the road naturally.

### 3. **Abandonment Aesthetic**
- Nothing is clean. No "sterile" environments.
- Dust accumulation where sunlight hits.
- Mold patterns where moisture persists.
- Rust that follows water flow paths.
- Plant overgrowth that tells how long ago abandonment occurred.

### 4. **Performance-Created Balance**
- High-detail assets only where the player can see them.
- LOD transitions that are invisible to the player.
- Shader complexity balanced against draw calls.
- Audio files compressed but quality-preserved.

## 🐛 Known Issues & Future Roadmap

### Current Known Issues
- ⚠️ **Trunk must be opened before cabin access** — this is intentional gameplay, not a bug
- ⚠️ **Enemy reset time** is 15 seconds — may feel too short or too long depending on playstyle
- ⚠️ **Footstep surface detection** is basic — future versions will use raycast hit materials
- ⚠️ **Weather system** is placeholder — full system (rain accumulation, puddles, mud) planned

### Roadmap (Phase 1 → Phase 4)
1. **Complete trunk/cabin flow** ✅ (Current)
2. **Add save/load system** with journal persistence
3. **Expand map** to 8km × 8km with new biomes
4. **Multiplayer co-op** (2-4 players)
5. **Full narrative with 5 endings**
6. **Dynamic weather with flooding** in low areas
7. **Physics-based destruction** for breakable objects

## 📄 License

MIT License - see LICENSE file in repository.

Copyright (c) 2026 The Hollow Bellow Project

## 🙏 Acknowledgments

- Unity Technologies for the HD Rendering Pipeline
- All CC0 and royalty-free asset contributors
- The modding community for inspiration and feedback
- Players who reported bugs and suggested features

---

*Enter if you dare. The Hollow Bellow doesn't let you leave unchanged.*