// 44 individually designed, data-driven puzzles.
// Every puzzle exposes its clue in the puzzle panel, and the same clue appears
// in a nearby document or in-world inscription.
export const PUZZLES = {
  // ---------------- FOREST (7) ----------------
  p_car_trunk: {
    id: 'p_car_trunk', area: 'forest', type: 'keypad', title: 'Station Wagon Trunk', kicker: 'MECHANICAL LATCH',
    desc: 'A four-digit latch holds the tailgate shut. The paint is fresh around the lock.',
    clue: 'Note under the wiper: “The trunk latch is still your birthday: 04/17.”',
    solution: '0417', reward: { items: { battery: 2 } }
  },
  p_ranger_door: {
    id: 'p_ranger_door', area: 'forest', type: 'symbols', title: 'Ranger Cabin Seal', kicker: 'CARVED SYMBOL LOCK',
    desc: 'Three carved stone tiles sit beside the cabin door. The lock wants the old watchman’s order.',
    clue: 'Carving above the lintel: “The raven sees. The antler listens. The eye remembers.”',
    choices: ['raven', 'antler', 'eye', 'bell', 'flame', 'cross'], solution: ['raven', 'antler', 'eye'],
    reward: { flags: ['ranger_door_open'] }
  },
  p_ranger_generator: {
    id: 'p_ranger_generator', area: 'forest', type: 'wires', title: 'Field Generator', kicker: 'ELECTRICAL REPAIR',
    desc: 'The regulator is burnt out. Two jump leads have come loose from their terminals.',
    clue: 'Manual: “RED lead → BLUE terminal. YELLOW lead → GREEN terminal.”',
    left: ['red', 'yellow'], right: ['blue', 'green'], solution: { red: 'blue', yellow: 'green' },
    reward: { flags: ['ranger_power'] }
  },
  p_forest_radio: {
    id: 'p_forest_radio', area: 'forest', type: 'frequency', title: 'Emergency Radio', kicker: 'RADIO TUNER',
    desc: 'The station set is alive with static. A voice is bleeding through just outside the band.',
    clue: 'Logbook: “The emergency band has been repeating a woman’s voice … frequency 87.9.”',
    min: 84, max: 92, step: 0.1, unit: 'MHz', solution: 87.9,
    reward: { recordings: ['r_ranger_radio'], flags: ['radio_message'] }
  },
  p_campsite_lockbox: {
    id: 'p_campsite_lockbox', area: 'forest', type: 'dials', title: 'Campers’ Lockbox', kicker: 'THREE-WHEEL LOCK',
    desc: 'A steel supply box with three numbered wheels.',
    clue: 'Diary: “The combination is 3-1-4 — the numbers on the back of our photo.”',
    labels: ['I', 'II', 'III'], solution: [3, 1, 4], max: 9,
    reward: { items: { medkit: 1, battery: 1 } }
  },
  p_sluice_valves: {
    id: 'p_sluice_valves', area: 'forest', type: 'dials', title: 'Sluice Gate 9', kicker: 'BALANCE VALVES',
    desc: 'Three heavy balance wheels control the culvert floodgate. A valve key is needed to turn them.',
    clue: 'Operating plate: “LEFT 4 — CENTER 1 — RIGHT 9.”',
    labels: ['LEFT', 'CENTER', 'RIGHT'], solution: [4, 1, 9], max: 9,
    requiresItem: 'valve_key', reward: { flags: ['sluice_open'] }
  },
  p_trail_gate: {
    id: 'p_trail_gate', area: 'forest', type: 'circuit', title: 'Trail Gate Relay Panel', kicker: 'FOUR-RELAY BYPASS',
    desc: 'Four corroded relays control the last gate before the tunnel.',
    clue: 'Maintenance note: “ON — OFF — ON — ON.”',
    labels: ['1', '2', '3', '4'], solution: [1, 0, 1, 1],
    reward: { flags: ['trail_gate_open'] }
  },

  // ---------------- TOWN (18) ----------------
  p_police_locker: {
    id: 'p_police_locker', area: 'town', type: 'keypad', title: 'Evidence Locker Seven', kicker: 'EVIDENCE CAGE',
    desc: 'A steel mesh locker with a four-digit combination lock.',
    clue: 'Case file 03-114: “Evidence locker code: 0923.”',
    solution: '0923', reward: { items: { fuse_police: 1, keycard_l1: 1 }, docs: ['d_police_case'] }
  },
  p_police_terminal: {
    id: 'p_police_terminal', area: 'town', type: 'symbols', title: 'Evidence Terminal', kicker: 'DEPARTMENT SEAL',
    desc: 'The terminal asks for a three-part departmental seal.',
    clue: 'Chief Reed’s memo: “BADGE — SCALE — KEY.”',
    choices: ['badge', 'scale', 'key', 'bell', 'eye', 'flame'], solution: ['badge', 'scale', 'key'],
    reward: { docs: ['d_chief_memo'], flags: ['police_terminal'] }
  },
  p_police_safe: {
    id: 'p_police_safe', area: 'town', type: 'dials', title: 'Department Safe', kicker: 'COMBINATION DIALS',
    desc: 'A squat green safe in the chief’s office.',
    clue: 'Reed’s memo: “The old departmental safe is 1-9-8-3. Blackridge was incorporated in 1983.”',
    labels: ['1', '2', '3', '4'], solution: [1, 9, 8, 3], max: 9,
    reward: { items: { medkit: 1, battery: 2, bandage: 2 }, docs: ['d_police_safe'] }
  },
  p_church_organ: {
    id: 'p_church_organ', area: 'town', type: 'sequence', title: 'Bell Tower Organ', kicker: 'FOUR-NOTE HYMN',
    desc: 'Four ivory stops are labelled in brass. A hymn sheet rests on the stand.',
    clue: 'Hymn sheet: “The Watchful Hour — play 2 — 4 — 1 — 5.”',
    choices: ['2', '4', '1', '5', '3'], solution: ['2', '4', '1', '5'],
    reward: { flags: ['church_organ'] }
  },
  p_church_crypt: {
    id: 'p_church_crypt', area: 'town', type: 'symbols', title: 'Crypt Seal', kicker: 'THE OLD WATCH',
    desc: 'Three iron reliefs guard the door beneath the altar.',
    clue: 'Pencil note on the hymn sheet: “BELL wakes. CROSS remembers. FLAME forgets.”',
    choices: ['bell', 'cross', 'flame', 'eye', 'raven', 'hand'], solution: ['bell', 'cross', 'flame'],
    reward: { items: { voss_notebook: 1 }, docs: ['d_kessler_letter'], flags: ['church_crypt'] }
  },
  p_hospital_pharmacy: {
    id: 'p_hospital_pharmacy', area: 'town', type: 'dials', title: 'Pharmacy Safe', kicker: 'MEDICINE CABINET',
    desc: 'A wall safe behind the pharmacy counter.',
    clue: 'Admission record: “The pharmacy safe was reset to the admission date of the first case: 11-02.”',
    labels: ['D1', 'D2', 'D3', 'D4'], solution: [1, 1, 0, 2], max: 9,
    reward: { items: { medkit: 1, bandage: 2, battery: 1 } }
  },
  p_hospital_fridge: {
    id: 'p_hospital_fridge', area: 'town', type: 'sequence', title: 'Sample Fridge', kicker: 'EXPOSURE ORDER',
    desc: 'Four sample drawers are marked only by colored lights. They must be opened in severity order.',
    clue: 'Handling protocol: “BLUE, RED, GREEN, AMBER — from front of shelf to back.”',
    choices: ['Blue', 'Red', 'Green', 'Amber'], solution: ['Blue', 'Red', 'Green', 'Amber'],
    reward: { items: { medkit: 1, bandage: 1, kessler_tape: 1 } }
  },
  p_hospital_generator: {
    id: 'p_hospital_generator', area: 'town', type: 'pressure', title: 'Emergency Generator', kicker: 'PRESSURE BALANCE',
    desc: 'Three accumulators must be balanced before the plant will accept load.',
    clue: 'Manual: “A — 60 PSI, B — 80 PSI, C — 40 PSI.”',
    labels: ['ACCUMULATOR A', 'ACCUMULATOR B', 'ACCUMULATOR C'], solution: [60, 80, 40], max: 100, step: 10,
    reward: { items: { fuse_hospital: 1 }, flags: ['hospital_power'] }
  },
  p_school_circuit: {
    id: 'p_school_circuit', area: 'town', type: 'circuit', title: 'Science Lab Breaker Panel', kicker: 'NORTH CIRCUIT',
    desc: 'Five breaker switches feed the north wall. The fuse dispenser is wired to the same circuit.',
    clue: 'Teacher’s note: “ON — ON — OFF — ON — OFF.”',
    labels: ['A', 'B', 'C', 'D', 'E'], solution: [1, 1, 0, 1, 0],
    reward: { items: { fuse_school: 1 }, flags: ['school_power'] }
  },
  p_school_locker: {
    id: 'p_school_locker', area: 'town', type: 'keypad', title: 'Staff Locker 3141', kicker: 'STAFF LOCKER',
    desc: 'A green metal locker with a four-digit padlock.',
    clue: 'Teacher’s note: “My locker key is in the staff room. Combination 3141.”',
    solution: '3141', reward: { items: { lab_key: 1 } }
  },
  p_supermarket_freezer: {
    id: 'p_supermarket_freezer', area: 'town', type: 'fusegrid', title: 'Freezer Relay Grid', kicker: 'COLD STORAGE',
    desc: 'Nine freezer relays, dark and frosted over.',
    clue: 'Manager’s list: “ON-OFF-ON / OFF-ON-OFF / ON-OFF-ON.”',
    solution: [1, 0, 1, 0, 1, 0, 1, 0, 1],
    reward: { items: { medkit: 1, battery: 2, bandage: 2 } }
  },
  p_supermarket_safe: {
    id: 'p_supermarket_safe', area: 'town', type: 'keypad', title: 'Manager’s Safe', kicker: 'STORE OFFICE',
    desc: 'A small floor safe beneath the manager’s desk.',
    clue: 'Closing list: “Lock the safe. Combination is the year Halcyon broke ground: 1978.”',
    solution: '1978', reward: { items: { medkit: 1, battery: 1 }, docs: ['d_town_ledger'] }
  },
  p_motel_room9: {
    id: 'p_motel_room9', area: 'town', type: 'keypad', title: 'Motel Room 9', kicker: 'GUEST LOCK',
    desc: 'The door to room nine is newer than the rest. A keypad has replaced the handle.',
    clue: 'Postcard / register: “Room nine still opens with the year I was born: 1981.”',
    solution: '1981', reward: { flags: ['motel_room9_open'] }
  },
  p_motel_boiler: {
    id: 'p_motel_boiler', area: 'town', type: 'dials', title: 'Motel Boiler', kicker: 'HOT WATER LOOP',
    desc: 'Three pressure valves feed the boiler in the motel utility room.',
    clue: 'Stencilled card: “Loop balance — 3 — 1 — 2.”',
    labels: ['INTAKE', 'BYPASS', 'RETURN'], solution: [3, 1, 2], max: 9,
    reward: { items: { battery: 2, bandage: 1 } }
  },
  p_petrol_pump: {
    id: 'p_petrol_pump', area: 'town', type: 'wires', title: 'Pump 2 Controller', kicker: 'FIELD REPAIR',
    desc: 'Two pump leads hang beside the breaker harness.',
    clue: 'Service manual: “RED pump lead → GREEN breaker terminal. YELLOW pump lead → BLUE breaker terminal.”',
    left: ['red', 'yellow'], right: ['blue', 'green'], solution: { red: 'green', yellow: 'blue' },
    reward: { items: { medkit: 1 } }
  },
  p_petrol_tank: {
    id: 'p_petrol_tank', area: 'town', type: 'dials', title: 'Underground Tank', kicker: 'TANK BALANCE',
    desc: 'Three valves regulate the underground fuel tank.',
    clue: 'Service manual: “Set the three valves to 2 — 4 — 0 before restarting the pump.”',
    labels: ['A', 'B', 'C'], solution: [2, 4, 0], max: 9,
    reward: { items: { battery: 1 } }
  },
  p_substation_breaker: {
    id: 'p_substation_breaker', area: 'town', type: 'sequence', title: 'Main Breaker Sequence', kicker: 'TOWN GRID COLD START',
    desc: 'Four huge breakers. The order matters; a wrong sequence will trip the whole board.',
    clue: 'Restoration order: “Close the breakers in sequence: 1 — 3 — 2 — 4.”',
    choices: ['1', '2', '3', '4'], solution: ['1', '3', '2', '4'],
    reward: { flags: ['town_power'] }
  },
  p_mine_lift: {
    id: 'p_mine_lift', area: 'town', type: 'keypad', title: 'Mine Head Service Lift', kicker: 'HOLLOW-9 ACCESS',
    desc: 'A caged service lift descends into the dark. The call panel needs a code and a Level 1 card.',
    clue: 'Mine log: “Lift code: 0909. Access card: Level 1 or higher.”',
    requiresItem: 'keycard_l1', solution: '0909', reward: { flags: ['lift_called'] }
  },

  // ---------------- HOLLOW-9 (14) ----------------
  p_security_terminal: {
    id: 'p_security_terminal', area: 'facility', type: 'sequence', title: 'Security Terminal', kicker: 'PASSWORD ENTRY',
    desc: 'The terminal flashes a cursor. Five letters. It is waiting for the project’s true name.',
    clue: 'Reception memo: “The password is the project name we use in the lower levels … LATCH.”',
    choices: ['L', 'A', 'T', 'C', 'H', 'K', 'E', 'S', 'R'], solution: ['L', 'A', 'T', 'C', 'H'],
    reward: { flags: ['terminal_unlocked'] }
  },
  p_security_airlock: {
    id: 'p_security_airlock', area: 'facility', type: 'sequence', title: 'Airlock Tone Lock', kicker: 'TONE SEQUENCE',
    desc: 'Four illuminated keys play the same dull tone. A sequence is printed on every access card.',
    clue: 'Reception memo / access card: “The inner airlock sequence is 1 — 2 — 3 — 2.”',
    choices: ['1', '2', '3', '4'], solution: ['1', '2', '3', '2'],
    reward: { flags: ['airlock_open'] }
  },
  p_security_office: {
    id: 'p_security_office', area: 'facility', type: 'keypad', title: 'Security Office Door', kicker: 'CHIEF’S OVERRIDE',
    desc: 'The security office is sealed with a numeric pad.',
    clue: 'Ray’s card: “Emergency override code for the security office: 4471.”',
    solution: '4471', reward: { items: { keycard_l2: 1 }, docs: ['d_security_card'] }
  },
  p_lab_centrifuge: {
    id: 'p_lab_centrifuge', area: 'facility', type: 'dials', title: 'Laboratory Centrifuge', kicker: 'SAMPLE PROCESSING',
    desc: 'A four-digit speed dial controls the centrifuge. The locked sample cabinet is keyed to the spin cycle.',
    clue: 'Protocol 7-C: “Spin at 3,600 RPM. The centrifuge dial takes four digits.”',
    labels: ['1', '2', '3', '4'], solution: [3, 6, 0, 0], max: 9,
    reward: { items: { keycard_l3: 1 } }
  },
  p_lab_microscope: {
    id: 'p_lab_microscope', area: 'facility', type: 'alignment', title: 'Calibration Microscope', kicker: 'RING ALIGNMENT',
    desc: 'Three concentric calibration rings rotate around the slide. The sample resolves only when all are true.',
    clue: 'Protocol 7-C: “Align the three calibration rings to 90 — 180 — 270.”',
    labels: ['OUTER', 'MIDDLE', 'INNER'], solution: [90, 180, 270], step: 90,
    reward: { docs: ['d_medical_record_emily'], flags: ['lab_analyzed'] }
  },
  p_medical_quarantine: {
    id: 'p_medical_quarantine', area: 'facility', type: 'keypad', title: 'Medical Wing Quarantine', kicker: 'QUARANTINE SEAL',
    desc: 'A heavy airtight door seals the medical wing.',
    clue: 'Protocol 7-C: “Medical quarantine door code: 1102.”',
    solution: '1102', reward: { flags: ['med_quarantine_open'] }
  },
  p_medical_scanner: {
    id: 'p_medical_scanner', area: 'facility', type: 'frequency', title: 'Memory Scanner', kicker: 'RESONANCE CALIBRATION',
    desc: 'The scanner bed is empty, but the console is warm. It needs to be tuned to the subject’s frequency.',
    clue: 'Patient file: “Memory scanner calibration frequency: 42.7 MHz.”',
    min: 40, max: 46, step: 0.1, unit: 'MHz', solution: 42.7,
    reward: { flags: ['scanner_calibrated'] }
  },
  p_emily_door: {
    id: 'p_emily_door', area: 'facility', type: 'keypad', title: 'Room 14 — The Blue Door', kicker: 'PERSONNEL LOCK',
    desc: 'Emily’s door is painted institutional blue. A personal four-digit code is required.',
    clue: 'Postcard: “The trunk latch is still your birthday: 04/17.” Emily never forgot it.',
    solution: '0417', reward: { flags: ['emily_room_open'] }
  },
  p_server_coolant: {
    id: 'p_server_coolant', area: 'facility', type: 'dials', title: 'Coolant Loop', kicker: 'DATA CENTER BALANCE',
    desc: 'Three valves feed the archive coolant loop. The server rack temperature is climbing.',
    clue: 'Coolant schematic: “PRIMARY 2 — SECONDARY 4 — RETURN 1.”',
    labels: ['PRIMARY', 'SECONDARY', 'RETURN'], solution: [2, 4, 1], max: 9,
    reward: { flags: ['server_cooled'] }
  },
  p_server_decode: {
    id: 'p_server_decode', area: 'facility', type: 'symbols', title: 'Archive Index Decode', kicker: 'SIGIL DECRYPTION',
    desc: 'The archive index demands three project sigils in order.',
    clue: 'Coolant schematic: “Decode key: SPIRAL — EYE — WAVE.”',
    choices: ['spiral', 'eye', 'wave', 'hand', 'void', 'memory'], solution: ['spiral', 'eye', 'wave'],
    reward: { flags: ['archive_open'] }
  },
  p_archive_photo: {
    id: 'p_archive_photo', area: 'facility', type: 'alignment', title: 'Torn Photograph', kicker: 'IMAGE RECONSTRUCTION',
    desc: 'Three torn strips of a photograph are mounted on a light table. Rotate them until the image resolves.',
    clue: 'Voss’s note on the back: “The rings must be true — 0, 90, 180.”',
    labels: ['STRIP A', 'STRIP B', 'STRIP C'], solution: [0, 90, 180], step: 90,
    reward: { flags: ['archive_photo'] }
  },
  p_archive_tape: {
    id: 'p_archive_tape', area: 'facility', type: 'frequency', title: 'Archive Tape Sync', kicker: 'MAGNETIC RECORD',
    desc: 'A reel-to-reel tape hisses with voices beneath the noise floor. Find the carrier frequency.',
    clue: 'Voss’s note: “The tape is the only record of what they heard. Sync at 55.5.”',
    min: 50, max: 60, step: 0.1, unit: 'kHz', solution: 55.5,
    reward: { flags: ['restricted_open'] }
  },
  p_restricted_power: {
    id: 'p_restricted_power', area: 'facility', type: 'fusegrid', title: 'Observation Wing Auxiliary', kicker: 'NINE-RELAY GRID',
    desc: 'A nine-relay auxiliary board feeds the observation chambers and the descent lift.',
    clue: 'Emergency panel schematic: “ON-ON-OFF / ON-OFF-ON / OFF-ON-ON.”',
    solution: [1, 1, 0, 1, 0, 1, 0, 1, 1],
    reward: { flags: ['restricted_power'] }
  },
  p_observation_lock: {
    id: 'p_observation_lock', area: 'facility', type: 'symbols', title: 'Descent Lift Seal', kicker: 'OBSERVATION SEAL',
    desc: 'The lift to the Lower Levels is guarded by a three-sigil interlock.',
    clue: 'Restricted memo: “The descent lift interlock uses the old observation seal: EYE — HAND — SPIRAL.”',
    choices: ['eye', 'hand', 'spiral', 'wave', 'void', 'memory'], solution: ['eye', 'hand', 'spiral'],
    reward: { flags: ['descent_open'] }
  },

  // ---------------- LOWER LEVELS (5) ----------------
  p_lower_rings: {
    id: 'p_lower_rings', area: 'lower', type: 'dials', title: 'Resonance Rings', kicker: 'CHASM ALIGNMENT',
    desc: 'Three enormous stone rings hang over the chasm. Their markings are worn but legible.',
    clue: 'Core instructions: “Align the three rings to 7 — 3 — 9.”',
    labels: ['OUTER', 'MIDDLE', 'INNER'], solution: [7, 3, 9], max: 9,
    reward: { flags: ['rings_aligned'] }
  },
  p_lower_bridge: {
    id: 'p_lower_bridge', area: 'lower', type: 'circuit', title: 'Bridge Relays', kicker: 'CAUSEWAY EXTENSION',
    desc: 'Six relays control the ancient bridge across the chasm. The first ring alignment woke the mechanism.',
    clue: 'Core instructions: “Bridge relays: ON — OFF — ON — ON — OFF — ON.”',
    labels: ['1', '2', '3', '4', '5', '6'], solution: [1, 0, 1, 1, 0, 1],
    reward: { flags: ['bridge_extended'] }
  },
  p_lower_sequence: {
    id: 'p_lower_sequence', area: 'lower', type: 'sequence', title: 'Memory Sequence', kicker: 'THE CORE REMEMBERS',
    desc: 'Four resonating plates hover beside the Core antechamber. They respond to the tone pattern in the manual.',
    clue: 'Core instructions: “Memory sequence — 4 — 2 — 4 — 1. Do not speak while it plays.”',
    choices: ['1', '2', '3', '4'], solution: ['4', '2', '4', '1'],
    reward: { flags: ['core_gate_open'] }
  },
  p_final_charges: {
    id: 'p_final_charges', area: 'lower', type: 'wires', title: 'Containment Charges', kicker: 'SEAL THE HOLLOW',
    desc: 'Two detonator leads must be cross-connected to the demolition charges around the Core shaft.',
    clue: 'Core instructions: “Connect RED to GREEN and YELLOW to BLUE.”',
    left: ['red', 'yellow'], right: ['blue', 'green'], solution: { red: 'green', yellow: 'blue' },
    reward: { flags: ['charges_armed'] }
  },
  p_final_antenna: {
    id: 'p_final_antenna', area: 'lower', type: 'alignment', title: 'Surface Antenna Array', kicker: 'BROADCAST THE TRUTH',
    desc: 'Three relay dishes point toward the surface. Align them to open the emergency broadcast channel.',
    clue: 'Core instructions: “Align the surface antenna to 180 — 90 — 270.”',
    labels: ['DISK A', 'DISK B', 'DISK C'], solution: [180, 90, 270], step: 90,
    reward: { flags: ['antenna_aligned'] }
  }
};

export const PUZZLE_LIST = Object.values(PUZZLES);

// Wire puzzles: `solution` maps each LEFT lead (by colour) to the colour of the RIGHT terminal it must meet.
