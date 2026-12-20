// Line-art icons for inventory and the esoteric symbols used by puzzle locks.
export const ITEM_ICONS = {
  flashlight: '<path d="M3 9h7v6H3zM10 10l9-4v8l-9-4zM22 8v8M6 15v4"/>',
  battery: '<rect x="5" y="7" width="12" height="10" rx="1"/><path d="M17 10h2v4h-2M8 9v6M11 9v6"/><path d="M12.5 1l-2 4h3l-2 4" transform="translate(0 9) scale(0.8)"/>',
  medkit: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M12 10v7M8.5 13.5h7"/>',
  bandage: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v5M12 15v5M4 12h5M15 12h5"/>',
  wrench: '<path d="M14 6a4 4 0 0 1 5.5 3.5L22 12l-2.5 2.5L17 12a4 4 0 0 1-3.5-5.5L9 11l4 4-6 6-3-3 6-6"/>',
  rod: '<path d="M4 20L20 4M3 19l2 2M19 3l2 2"/><circle cx="12" cy="12" r="2"/>',
  fuse: '<rect x="7" y="4" width="10" height="16" rx="2"/><path d="M9 2v2M15 2v2M9 20v2M15 20v2M12 7v10M10 10l4 4"/>',
  key: '<circle cx="7" cy="12" r="4"/><path d="M11 12h10M17 12v4M20 12v3"/>',
  keycard: '<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M3 10h18M6 14h6M17 14h1"/>',
  core: '<path d="M12 2l8 5v10l-8 5-8-5V7z"/><circle cx="12" cy="12" r="3"/><path d="M12 5v4M12 15v4M6 9l3 2M15 13l3 2M18 9l-3 2M9 13l-3 2"/>',
  photo: '<rect x="3" y="4" width="18" height="16" rx="1"/><circle cx="8" cy="9" r="2"/><path d="M3 17l5-5 4 4 3-3 6 5"/>',
  locket: '<path d="M12 3c-3 0-6 3-6 7 0 4 3 8 6 11 3-3 6-7 6-11 0-4-3-7-6-7z"/><circle cx="12" cy="10" r="2.5"/><path d="M9 2c1 2 5 2 6 0"/>',
  notebook: '<path d="M5 3h13a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5zM5 3v18M8 7h8M8 11h8M8 15h5"/>',
  tape: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="8" cy="12" r="2.5"/><circle cx="16" cy="12" r="2.5"/><path d="M10.5 12h3M5 21l2-3M19 21l-2-3"/>'
};

export const SYMBOLS = {
  raven: '<path d="M3 14c3-1 5-3 6-6l2 2 4-4 1 4 5-1-4 3c-1 4-4 6-8 6H5l2-2-4-2z"/><circle cx="14.5" cy="8.5" r="0.6" fill="currentColor"/>',
  antler: '<path d="M12 21V11M12 11L7 6M7 6V3M7 6l2 3M12 11l5-5M17 6V3M17 6l-2 3M8 9L5 8M16 9l3-1"/>',
  eye: '<path d="M2 12c4-6 16-6 20 0-4 6-16 6-20 0z"/><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  bell: '<path d="M6 17c2-1 2-3 2-5a4 4 0 0 1 8 0c0 2 0 4 2 5zM10 19a2 2 0 0 0 4 0M12 4V7"/>',
  cross: '<path d="M12 3v18M6 9h12"/>',
  flame: '<path d="M12 2c1 4 5 5 5 11a5 5 0 0 1-10 0c0-3 2-4 3-6 0 2 1 3 2 3 0-3-1-5 0-8z"/>',
  spiral: '<path d="M12 12a1 1 0 1 1 1 1 3 3 0 0 1-3-3 5 5 0 0 1 5-5 7 7 0 0 1 7 7 9 9 0 0 1-9 9 11 11 0 0 1-11-11"/>',
  wave: '<path d="M2 12c2-5 4-5 5 0s3 5 5 0 3-5 5 0 3 5 5 0M2 17c2-3 4-3 5 0s3 3 5 0 3-3 5 0 3 3 5 0"/>',
  hand: '<path d="M7 13V5a1.5 1.5 0 0 1 3 0v6M10 11V3a1.5 1.5 0 0 1 3 0v8M13 11V4a1.5 1.5 0 0 1 3 0v8M16 12V7a1.5 1.5 0 0 1 3 0v8c0 4-3 7-7 7-3 0-5-1-7-4l-2-4c-.5-2 1.5-3 3-1l1 1"/>',
  latch: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.5"/>',
  key: '<circle cx="7" cy="12" r="4"/><path d="M11 12h10M17 12v4M20 12v3"/>',
  badge: '<path d="M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5z"/><circle cx="12" cy="10" r="2.5"/><path d="M8 16c1-2 7-2 8 0"/>',
  scale: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z"/>',
  memory: '<path d="M9 4a4 4 0 0 0-4 4c-2 1-2 5 0 6-1 2 1 5 4 4v2h7v-3c2-1 3-3 2-5 2-2 1-5-1-6 0-2-2-3-4-3z"/><path d="M11 8a3 3 0 1 1-1 5"/>',
  void: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
  moon: '<path d="M19 15A8 8 0 0 1 9 5a8 8 0 1 0 10 10z"/>'
};

export function itemIcon(icon) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${ITEM_ICONS[icon] || ITEM_ICONS.key}</svg>`;
}
export function symbolIcon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${SYMBOLS[name] || SYMBOLS.eye}</svg>`;
}
