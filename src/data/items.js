// Items and combine recipes
export const ITEMS = {
  flashlight: {
    id: 'flashlight', name: 'Old Flashlight', type: 'equipment', icon: 'flashlight', weight: 0.4, keyItem: true,
    desc: 'A rubber-cased army surplus torch that belonged to Emily. The beam is weak at the edges, but it still cuts through the dark. Uses D-cell batteries.'
  },
  battery: {
    id: 'battery', name: 'D-Cell Battery', type: 'consumable', icon: 'battery', weight: 0.15, stack: 4, usable: true,
    desc: 'A heavy D-cell battery. Use one to restore power to the flashlight. The cold has not drained them completely.'
  },
  medkit: {
    id: 'medkit', name: 'Medical Kit', type: 'consumable', icon: 'medkit', weight: 0.7, stack: 2, usable: true,
    desc: 'Sealed trauma dressing, antiseptic and a compress. Restores a substantial amount of health.'
  },
  bandage: {
    id: 'bandage', name: 'Field Bandage', type: 'consumable', icon: 'bandage', weight: 0.2, stack: 3, usable: true,
    desc: 'A rolled gauze bandage from an emergency kit. Restores a small amount of health.'
  },
  valve_handle: {
    id: 'valve_handle', name: 'Broken Valve Handle', type: 'puzzle', icon: 'wrench', weight: 1.2, keyItem: true,
    desc: 'A five-spoke iron valve handle, snapped clean at the socket. Useless without a lever arm to replace the missing shaft.'
  },
  steel_rod: {
    id: 'steel_rod', name: 'Steel Tent Rod', type: 'puzzle', icon: 'rod', weight: 0.6, keyItem: true,
    desc: 'A long steel rod from a collapsed campsite tent. It might fit inside the broken valve handle to make a usable lever.'
  },
  valve_key: {
    id: 'valve_key', name: 'Makeshift Valve Key', type: 'puzzle', icon: 'wrench', weight: 1.8, keyItem: true,
    desc: 'The broken valve handle with a tent rod driven through its socket. Crude, but it will turn the old sluice wheel.'
  },
  lab_key: {
    id: 'lab_key', name: 'School Lab Key', type: 'key', icon: 'key', weight: 0.05, keyItem: true,
    desc: 'A small brass key stamped BHS-3. Blackridge High School, third floor laboratory.'
  },
  server_key: {
    id: 'server_key', name: 'Server Room Key', type: 'key', icon: 'key', weight: 0.05, keyItem: true,
    desc: 'A steel key on a red plastic fob. The fob is cracked and smells faintly of ozone.'
  },
  fuse_police: {
    id: 'fuse_police', name: 'Ceramic Fuse — Police', type: 'puzzle', icon: 'fuse', weight: 0.5, keyItem: true,
    desc: 'A heavy ceramic cartridge fuse, tagged BPD-07. The filament inside is intact. One of three required to restore the town substation.'
  },
  fuse_hospital: {
    id: 'fuse_hospital', name: 'Ceramic Fuse — Hospital', type: 'puzzle', icon: 'fuse', weight: 0.5, keyItem: true,
    desc: 'A heavy ceramic cartridge fuse, tagged BRH-02. The casing is scorched but the element is good. One of three required to restore the town substation.'
  },
  fuse_school: {
    id: 'fuse_school', name: 'Ceramic Fuse — School', type: 'puzzle', icon: 'fuse', weight: 0.5, keyItem: true,
    desc: 'A heavy ceramic cartridge fuse, tagged BHS-11. Someone wrapped the contact in copper wire. It should hold. One of three required to restore the town substation.'
  },
  keycard_l1: {
    id: 'keycard_l1', name: 'HOLLOW-9 Access Card — L1', type: 'keycard', icon: 'keycard', weight: 0.05, keyItem: true,
    desc: 'A grey laminated access card. The photograph has been scratched away. LEVEL 1 — GENERAL ACCESS. Property of Halcyon Research.'
  },
  keycard_l2: {
    id: 'keycard_l2', name: 'HOLLOW-9 Access Card — L2', type: 'keycard', icon: 'keycard', weight: 0.05, keyItem: true,
    desc: 'A blue access card issued to R. OKONKWO — SECURITY CHIEF. LEVEL 2 — SECURITY & LABORATORIES.'
  },
  keycard_l3: {
    id: 'keycard_l3', name: 'HOLLOW-9 Access Card — L3', type: 'keycard', icon: 'keycard', weight: 0.05, keyItem: true,
    desc: 'A white access card with a red stripe. LEVEL 3 — MEDICAL & PERSONNEL. The name field reads E. MERCER.'
  },
  core_key: {
    id: 'core_key', name: 'Resonance Key', type: 'puzzle', icon: 'core', weight: 1.0, keyItem: true,
    desc: 'A fist-sized assembly of black glass and copper wire. It hums when held near the scars in the valley rock. It was designed for the Core.'
  },
  photo_emily: {
    id: 'photo_emily', name: 'Photograph — Emily', type: 'evidence', icon: 'photo', weight: 0.05, keyItem: true,
    desc: 'A creased photograph of Emily in a lab coat, standing beside a younger Ray Okonkwo and a tall man with tired eyes. Someone has written ANCHOR in red ink across the back.'
  },
  emily_locket: {
    id: 'emily_locket', name: 'Emily’s Locket', type: 'evidence', icon: 'locket', weight: 0.1, keyItem: true,
    desc: 'A tarnished silver locket. Inside is a photograph of Daniel at fifteen, and a strand of dark hair. The clasp is broken, as if it was torn away.'
  },
  voss_notebook: {
    id: 'voss_notebook', name: 'Voss’s Field Notebook', type: 'evidence', icon: 'notebook', weight: 0.3, keyItem: true,
    desc: 'A water-stained notebook in tight handwriting. The last page reads: “It does not want worship. It wants witnesses.”'
  },
  kessler_tape: {
    id: 'kessler_tape', name: 'Kessler’s Dictaphone', type: 'evidence', icon: 'tape', weight: 0.4, keyItem: true,
    desc: 'A compact dictaphone with a cracked display. The label reads: “CONTINGENCY — IF THE ANCHOR FAILS.”'
  }
};

export const COMBINES = [
  { a: 'valve_handle', b: 'steel_rod', result: 'valve_key', message: 'The tent rod fits through the handle’s socket. It will turn.' }
];

export const ITEM_CATEGORIES = {
  consumable: 'CONSUMABLE', equipment: 'EQUIPMENT', puzzle: 'MISSION ITEM', key: 'KEY', keycard: 'ACCESS CARD', evidence: 'EVIDENCE'
};

export const DEFAULT_INVENTORY = { items: {}, keys: {}, evidence: {} };
