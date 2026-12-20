// THE HOLLOW BELOW — 3D UI System
// Provides photo-realistic 3D panels/menus rendered within the WebGL scene
// Compatible with existing game framework (Game class, World, etc.)

import { Game } from './game.js';

export class UI3D {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;
    this.camera = game.camera;
    this.renderer = game.renderer;
    this.activePanels = new Map(); // panelId -> {mesh, materials}
    this.focusedPanel = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.hoveredElement = null;
    
    // PBR Materials cache
    this.matCache = new Map();
    
    // Initialize once
    this._init();
  }
  
  _init() {
    // Create a transparent plane for raycasting UI interaction
    this.uiPlane = new THREE.Plane(2, 2);
    this.uiPlane.position.z = -0.1; // Slightly in front of camera
    this.uiPlane.rotation.x = -Math.PI / 2;
    this.scene.add(this.uiPlane);
  }
  
  // Create a photo-realistic panel mesh at world position
  createPanel(worldPos, size = {w: 2, h: 1.5}, options = {}) {
    const {bgColor = 0x0d0e0f, borderColor = 0x3a3f3e, thickness = 0.08, 
           rounded = true, bgImage = null, onClick = null} = options;
    
    const id = `panel_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    
    // Create group for the panel
    const panelGroup = new THREE.Group();
    panelGroup.position.copy(worldPos);
    panelGroup.name = `ui_panel_${id}`;
    
    // Panel background (rounded rect simulated with multiple planes)
    const w = size.w, h = size.h, t = thickness;
    
    // Main panel plane
    const panelGeom = new THREE.PlaneGeometry(w, h);
    const panelMat = this._getMat(bgColor, {roughness: 0.1, metalness: 0.05});
    const panel = new THREE.Mesh(panelGeom, panelMat);
    panel.position.z = t / 2; // In front of group center
    panel.receiveShadow = true;
    panel.castShadow = true;
    panelGroup.add(panel);
    
    // Border/thickness planes
    if (thickness > 0) {
      // Front face border
      const borderGeom = new THREE.BoxGeometry(w + thickness * 2, thickness, h + thickness * 2);
      const borderMat = this._getMat(borderColor, {roughness: 0.3, metalness: 0.2, transparent: true, opacity: 0.8});
      const border = new THREE.Mesh(borderGeom, borderMat);
      border.position.set(0, 0, 0);
      panelGroup.add(border);
      
      // Side edges
      const sideYGeom = new THREE.BoxGeometry(thickness, h + thickness * 2, thickness);
      const sideYMat = this._getMat(borderColor, {roughness: 0.5, metalness: 0.3});
      [+1, -1].forEach(side => {
        const sideY = new THREE.Mesh(sideYGeom, sideYMat);
        sideY.position.set(side * (w / 2 + thickness), 0, 0);
        panelGroup.add(sideY);
      });
      const sideXGeom = new THREE.BoxGeometry(w + thickness * 2, thickness, thickness);
      const sideXMat = this._getMat(borderColor, {roughness: 0.5, metalness: 0.3});
      [+1, -1].forEach(side => {
        const sideX = new THREE.Mesh(sideXGeom, sideXMat);
        sideX.position.set(0, side * (h / 2 + thickness), 0);
        panelGroup.add(sideX);
      });
    }
    
    // Rounded corners simulation (additional geometry)
    if (rounded && thickness > 0) {
      const r = thickness * 0.4;
      // Add corner cutouts as needed
    }
    
    // Add click listener via raycasting
    if (onClick) {
      panelGroup.userData = {type: 'ui_panel', id, onClick, worldPos: worldPos};
      this._addPanelInteract(panelGroup);
    }
    
    // Store and return
    this.activePanels.set(id, {mesh: panelGroup, onClick, worldPos});
    return {id, mesh: panelGroup, worldPos};
  }
  
  // Create a textured panel with background image
  createTexturedPanel(worldPos, size, imgUrl, options = {}) {
    const {onClick} = options;
    const id = `textured_${Date.now()}`;
    
    // Load texture
    const texLoader = new THREE.TextureLoader();
    const texture = texLoader.load(imgUrl, () => {
      texture.needsUpdate = true;
    });
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    
    const panelGroup = new THREE.Group();
    panelGroup.position.copy(worldPos);
    panelGroup.name = `ui_panel_${id}`;
    
    // Panel with texture
    const w = size.w, h = size.h;
    const panelGeom = new THREE.PlaneGeometry(w, h);
    const panelMat = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.1,
      metalness: 0.0,
      transparent: false
    });
    const panel = new THREE.Mesh(panelGeom, panelMat);
    panel.position.z = 0.01; // Slightly in front
    panel.receiveShadow = true;
    panel.castShadow = true;
    panelGroup.add(panel);
    
    // Simple border
    const borderGeom = new THREE.BoxGeometry(w + 0.2, 0.1, h + 0.2);
    const borderMat = new THREE.MeshStandardMaterial({color: 0x5a6e68, roughness: 0.3, metalness: 0.2});
    const border = new THREE.Mesh(borderGeom, borderMat);
    border.position.z = -0.05;
    panelGroup.add(border);
    
    if (onClick) {
      panelGroup.userData = {type: 'ui_panel', id, onClick, worldPos};
      this._addPanelInteract(panelGroup);
    }
    
    this.activePanels.set(id, {mesh: panelGroup, onClick, worldPos, texture});
    return {id, mesh: panelGroup, worldPos};
  }
  
  // Create a button widget
  createButton(worldPos, size = {w: 1.5, h: 0.5}, label = 'Button', onClick = null) {
    const id = `button_${Date.now()}`;
    const panelGroup = new THREE.Group();
    panelGroup.position.copy(worldPos);
    panelGroup.name = `ui_button_${id}`;
    
    const w = size.w, h = size.h;
    
    // Button base
    const baseGeom = new THREE.BoxGeometry(w, h, 0.1);
    const baseMat = this._getMat(0x2a2f2c, {roughness: 0.3, metalness: 0.2, height: 0.01});
    const base = new THREE.Mesh(baseGeom, baseMat);
    base.position.z = 0.05;
    panelGroup.add(base);
    
    // Button accent strip
    const accentGeom = new THREE.BoxGeometry(w, 0.05, h);
    const accentMat = new THREE.MeshStandardMaterial({color: 0xc3a468, roughness: 0.1, metalness: 0.0});
    const accent = new THREE.Mesh(accentGeom, accentMat);
    accent.position.z = 0.08;
    panelGroup.add(accent);
    
    // Label (as textured plane)
    const labelGeom = new THREE.PlaneGeometry(w - 0.2, h - 0.2);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0d0e0f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#c3a468';
    ctx.font = 'bold 24px Cormorant, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, canvas.width / 2, canvas.height / 2);
    ctx.globalAlpha = 0.9;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const labelMat = new THREE.MeshStandardMaterial({map: tex, transparent: true});
    const label = new THREE.Mesh(labelGeom, labelMat);
    label.position.z = 0.07;
    label.scale.set(1 / 512, 1 / 128, 1);
    panelGroup.add(label);
    
    // Interactive
    if (onClick) {
      panelGroup.userData = {type: 'ui_button', id, onClick, worldPos};
      this._addPanelInteract(panelGroup);
    }
    
    this.activePanels.set(id, {mesh: panelGroup, onClick, worldPos});
    return {id, mesh: panelGroup, worldPos};
  }
  
  // Add raycast interaction to a panel
  _addPanelInteract(panelGroup) {
    // Store original position for hit testing
    panelGroup.userData.hitTestY = 0;
  }
  
  // Raycast against UI panels (called each frame)
  raycast(cameraRaycaster, game) {
    if (!this.activePanels.size) return null;
    
    // Use the game's raycaster or create one
    const raycaster = cameraRaycaster || this.game.camera.raycaster;
    if (!raycaster) return null;
    
    // Get screen position from world direction
    // This is a simplified approach - in full implementation would use proper camera space
    const hits = [];
    
    this.activePanels.forEach((panelData, id) => {
      const mesh = panelData.mesh;
      mesh.updateMatrixWorld();
      
      // Raycast against the panel group
      const intersects = raycaster.intersectObject(mesh, true);
      if (intersects.length > 0) {
        const hit = intersects[0];
        hits.push({
          id,
          point: hit.point,
          distance: hit.distance,
          mesh: mesh,
          panelData: panelData
        });
      }
    });
    
    if (hits.length === 0) return null;
    
    // Sort by distance (closest first)
    hits.sort((a, b) => a.distance - b.distance);
    return hits[0];
  }
  
  // Get PBR material (cached)
  _getMat(color, opts = {}) {
    const key = `${color}_${JSON.stringify(opts)}`;
    if (this.matCache.has(key)) return this.matCache.get(key);
    
    const mat = new THREE.MeshStandardMaterial({
      color: color,
      roughness: opts.roughness ?? 0.25,
      metalness: opts.metalness ?? 0.1,
      transparent: opts.transparent ?? false,
      opacity: opts.opacity ?? 1,
      ...opts
    });
    
    this.matCache.set(key, mat);
    return mat;
  }
  
  // Update each frame (call in game loop)
  update(dt, game) {
    // Could animate panels, handle focus, etc.
    // Currently just ensures plane stays aligned
    if (this.uiPlane) {
      this.uiPlane.position.copy(game.camera.position);
      this.uiPlane.rotation.copy(game.camera.rotation);
    }
  }
  
  // Cleanup
  dispose() {
    this.activePanels.clear();
    this.matCache.clear();
    if (this.uiPlane) {
      this.scene.remove(this.uiPlane);
      this.uiPlane.geometry.dispose();
      this.uiPlane.material?.forEach(m => m.dispose());
      this.uiPlane = null;
    }
  }
}
