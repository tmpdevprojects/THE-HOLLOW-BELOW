// Main story objectives and optional investigations.
// `event` is matched against the game's event history, so an event that occurs
// before a prerequisite completes will still resolve the objective afterwards.
const main = [
  ['M01', 'The Road to Blackridge', 'forest', 'area:forest', [], 'You have arrived in Blackridge Valley. Follow the forest trail toward the abandoned town.'],
  ['M02', 'What Emily Left Behind', 'forest', 'puzzle:p_car_trunk', ['M01'], 'Open the locked trunk of the station wagon. The note on the windshield mentions your birthday.'],
  ['M03', 'The Watchman’s Cabin', 'forest', 'puzzle:p_ranger_door', ['M02'], 'Follow the trail north to the ranger cabin and get past its carved seal.'],
  ['M04', 'Dead Man’s Generator', 'forest', 'puzzle:p_ranger_generator', ['M03'], 'The cabin has no power. Restore the field generator inside.'],
  ['M05', 'A Voice on the Air', 'forest', 'puzzle:p_forest_radio', ['M04'], 'Tune the emergency radio to the frequency mentioned in the ranger’s logbook.'],
  ['M06', 'Open the Sluice', 'forest', 'puzzle:p_sluice_valves', ['M05'], 'Assemble a valve key (ranger cabin + campsite) and drain the sluice gate to reach the tunnel.'],
  ['M07', 'Beyond the Trail Gate', 'forest', 'puzzle:p_trail_gate', ['M06'], 'Restore power to the trail gate and walk into the tunnel toward Blackridge.'],
  ['M08', 'Blackridge', 'town', 'area:town', ['M07'], 'You have reached the abandoned town. Find out what happened here.'],
  ['M09', 'The Thin Blue Line', 'town', 'zone:police_inside', ['M08'], 'Search the Blackridge police station on the west side of Main Street.'],
  ['M10', 'Evidence Locker Seven', 'town', 'puzzle:p_police_locker', ['M09'], 'Open evidence locker seven and recover what Chief Reed hid there.'],
  ['M11', 'The Hospital Fuse', 'town', 'puzzle:p_hospital_generator', ['M10'], 'Restore the hospital’s emergency generator and take its ceramic fuse.'],
  ['M12', 'The School Fuse', 'town', 'pickup:fuse_school', ['M10'], 'Unlock the staff locker, enter the school lab, and restore its breaker panel.'],
  ['M13', 'Power to Blackridge', 'town', 'puzzle:p_substation_breaker', ['M10', 'M11', 'M12'], 'Install all three fuses in the substation and close the main breakers in the correct order.'],
  ['M14', 'The Mine Head', 'town', 'zone:mine', ['M13'], 'Reach the HOLLOW-9 service lift at the mine head, north of the church.'],
  ['M15', 'Below', 'town', 'puzzle:p_mine_lift', ['M14'], 'Use the Level 1 access card and lift code to descend to HOLLOW-9.'],
  ['M16', 'HOLLOW-9', 'facility', 'area:facility', ['M15'], 'You are inside the facility. Find a way through reception and security.'],
  ['M17', 'The LATCH Protocol', 'facility', 'puzzle:p_security_terminal', ['M16'], 'Access the reception security terminal. The password is the project’s true name.'],
  ['M18', 'Airlock', 'facility', 'puzzle:p_security_airlock', ['M17'], 'Enter the airlock tone sequence printed on the access cards.'],
  ['M19', 'The Research Wing', 'facility', 'zone:labs', ['M18'], 'Use Ray’s Level 2 card to enter the laboratories.'],
  ['M20', 'Centrifuge', 'facility', 'puzzle:p_lab_centrifuge', ['M19'], 'Set the centrifuge to 3,600 RPM and recover the Level 3 card from the sample cabinet.'],
  ['M21', 'The Medical Wing', 'facility', 'puzzle:p_medical_scanner', ['M20'], 'Open the medical quarantine door and calibrate the memory scanner.'],
  ['M22', 'Emily’s Room', 'facility', 'puzzle:p_emily_door', ['M21'], 'Find the blue door in employee accommodation and enter Emily’s personal code.'],
  ['M23', 'The Server Room', 'facility', 'puzzle:p_server_decode', ['M22'], 'Take the server key from Emily’s desk, cool the server room, and decode the archive index.'],
  ['M24', 'The Archive', 'facility', 'puzzle:p_archive_tape', ['M23'], 'In the archive, reconstruct the torn photograph and synchronise the tape to open the restricted wing.'],
  ['M25', 'The Restricted Wing', 'facility', 'puzzle:p_observation_lock', ['M24'], 'Restore auxiliary power in the observation wing and unlock the descent lift.'],
  ['M26', 'The Lower Levels', 'lower', 'area:lower', ['M25'], 'You have descended beneath HOLLOW-9. Cross the chasm and reach the Core.'],
  ['M27', 'Across the Chasm', 'lower', 'puzzle:p_lower_bridge', ['M26'], 'Align the resonance rings and extend the bridge across the chasm.'],
  ['M28', 'The Core', 'lower', 'zone:core', ['M27'], 'Enter the Core chamber.'],
  ['M29', 'Don’t Go Below', 'lower', 'ending:any', ['M28'], 'Make your final choice at the Core.']
];

const optional = [
  ['O01', 'The Last Campers', 'forest', 'zone:campsite', [], 'Search the abandoned campsite west of the trail.'],
  ['O02', 'The Campers’ Cache', 'forest', 'puzzle:p_campsite_lockbox', [], 'Open the locked supply box at the campsite.'],
  ['O03', 'A Letter Never Sent', 'forest', 'read:d_forest_letter', [], 'Read the letter in the ranger cabin desk.'],
  ['O04', 'The Ranger’s Log', 'forest', 'read:d_ranger_log', [], 'Read the ranger station logbook.'],
  ['O05', 'What the Camper Heard', 'forest', 'recording:r_camper_tape', [], 'Listen to the camper’s tape.'],
  ['O06', 'The Ranger’s Distress Call', 'forest', 'recording:r_ranger_radio', [], 'Listen to the distress call recovered from the ranger radio.'],
  ['O07', 'Evacuation Order', 'town', 'read:d_town_notice', [], 'Read the evacuation notice at the town entrance.'],
  ['O08', 'Reed’s Warning', 'town', 'read:d_chief_memo', [], 'Read Chief Reed’s memo in the police station.'],
  ['O09', 'The Department Safe', 'town', 'puzzle:p_police_safe', [], 'Open the old departmental safe in the chief’s office.'],
  ['O10', 'The Watchful Hour', 'town', 'puzzle:p_church_organ', [], 'Play the four-note hymn in the church.'],
  ['O11', 'Under the Altar', 'town', 'puzzle:p_church_crypt', [], 'Open the crypt beneath the church altar.'],
  ['O12', 'Kessler’s Letter', 'town', 'read:d_kessler_letter', [], 'Read the sealed letter from Kessler to Voss.'],
  ['O13', 'The Pharmacy Safe', 'town', 'puzzle:p_hospital_pharmacy', [], 'Open the hospital pharmacy safe.'],
  ['O14', 'Cold Storage', 'town', 'puzzle:p_hospital_fridge', [], 'Open the memory clinic sample fridge in the correct order.'],
  ['O15', 'Dispatch, 03:14', 'town', 'recording:r_police_dispatch', [], 'Listen to the final dispatch recording at the police station.'],
  ['O16', 'Cold Chain', 'town', 'puzzle:p_supermarket_freezer', [], 'Restore the supermarket freezer relay grid.'],
  ['O17', 'Groundbreaking Year', 'town', 'puzzle:p_supermarket_safe', [], 'Open the supermarket manager’s safe.'],
  ['O18', 'Room Nine', 'town', 'puzzle:p_motel_room9', [], 'Open Emily’s room at the Blackridge Motel.'],
  ['O19', 'What Emily Wrote', 'town', 'read:d_emily_motel_note', [], 'Read Emily’s notes in motel room nine.'],
  ['O20', 'Her Voice on Tape', 'town', 'recording:r_emily_motel', [], 'Play the recording Emily left in motel room nine.'],
  ['O21', 'The Boiler', 'town', 'puzzle:p_motel_boiler', [], 'Balance the motel boiler valves.'],
  ['O22', 'Pumps and Tanks', 'town', 'puzzle:p_petrol_pump', [], 'Repair the petrol station pump controller.'],
  ['O23', 'Tank Balance', 'town', 'puzzle:p_petrol_tank', [], 'Balance the underground fuel tank.'],
  ['O24', 'A Short History of Blackridge', 'town', 'read:d_town_ledger', [], 'Find the town history pamphlet in the supermarket safe.'],
  ['O25', 'First Sighting', 'town', 'cinematic:first_presence_town', [], 'Witness the Presence on the streets of Blackridge.'],
  ['O26', 'A Place to Hide', 'town', 'hide:enter', [], 'Hide inside a locker, wardrobe or cabinet.'],
  ['O27', 'The Team Photograph', 'town', 'read:d_emily_photo', [], 'Examine the photograph of the HOLLOW-9 team.'],
  ['O28', 'The Old Mine', 'town', 'read:d_mine_log', [], 'Read the mine head service log.'],
  ['O29', 'Happy Birthday, Danny', 'town', 'recording:r_daniel_birthday', [], 'Find the birthday tape hidden in motel room nine.'],
  ['O30', 'Ray Okonkwo', 'facility', 'flag:ray_saved', [], 'Free Security Chief Ray Okonkwo from the medical holding cell.'],
  ['O31', 'Old Habits', 'facility', 'puzzle:p_security_office', [], 'Override the security office door.'],
  ['O32', 'Sample 09', 'facility', 'puzzle:p_lab_microscope', [], 'Align the calibration rings on the lab microscope.'],
  ['O33', 'First Contact', 'facility', 'recording:r_voss_1', [], 'Listen to Dr. Voss’s first research log.'],
  ['O34', 'The Anchor', 'facility', 'recording:r_voss_2', [], 'Listen to Dr. Voss’s confession about the Anchor protocol.'],
  ['O35', 'Lab Log 04', 'facility', 'recording:r_emily_1', [], 'Listen to Emily’s first laboratory recording.'],
  ['O36', 'The Presence', 'facility', 'recording:r_emily_2', [], 'Listen to Emily’s recording about the Presence.'],
  ['O37', 'The Blue Door', 'facility', 'recording:r_emily_3', [], 'Listen to Emily’s recording from the blue room.'],
  ['O38', 'Kessler’s Address', 'facility', 'recording:r_kessler', [], 'Listen to Director Kessler’s staff address.'],
  ['O39', 'Holding Cell', 'facility', 'recording:r_ray', [], 'Listen to Ray Okonkwo’s recording.'],
  ['O40', 'Event 23', 'facility', 'puzzle:p_archive_photo', [], 'Reconstruct the torn archive photograph.'],
  ['O41', 'The Last Page', 'facility', 'read:d_emily_log_final', [], 'Read Emily’s final journal entry.'],
  ['O42', 'The Confession', 'facility', 'read:d_kessler_confession', [], 'Recover Kessler’s confession from the restricted wing.'],
  ['O43', 'Voss’s Second Log', 'facility', 'read:d_voss_log_2', [], 'Read Dr. Voss’s second research log.'],
  ['O44', 'Resonance', 'lower', 'puzzle:p_lower_rings', [], 'Align the three resonance rings.'],
  ['O45', 'The Core Remembers', 'lower', 'puzzle:p_lower_sequence', [], 'Play the memory sequence at the Core antechamber.'],
  ['O46', 'From the Core', 'lower', 'recording:r_emily_lower', [], 'Listen to Emily’s final recording.'],
  ['O47', 'The Core Instructions', 'lower', 'read:d_core_manual', [], 'Read the containment instructions at the bridge.'],
  ['O48', 'Twenty Documents', 'any', 'docs:20', [], 'Recover and read twenty documents.'],
  ['O49', 'Ten Voices', 'any', 'recs:10', [], 'Collect ten audio recordings.'],
  ['O50', 'Thirty Locks', 'any', 'puzzles:30', [], 'Solve thirty puzzles.'],
  ['O51', 'Outrun the Dark', 'any', 'enemy:escaped', [], 'Escape a chase with the Presence.'],
  ['O52', 'Every Lock', 'any', 'puzzles:44', [], 'Solve every puzzle in Blackridge Valley.'],
  ['O53', 'Patient File — E. Mercer', 'facility', 'read:d_medical_record_emily', [], 'Recover Emily’s medical file.'],
  ['O54', 'A Circle of Twenty-Three', 'facility', 'read:d_archive_photo', [], 'Read the reconstructed archive photograph.'],
  ['O55', 'The Descent Interlock', 'facility', 'read:d_restricted_memo', [], 'Read the restricted wing power schematic.'],
  ['O56', 'Voss’s First Log', 'facility', 'read:d_voss_log_1', [], 'Read Dr. Voss’s first research log.']
];

export const OBJECTIVES = [
  ...main.map(([id, title, area, event, prereq, desc], i) => ({
    id, title, area, event, prereq, desc, type: 'main', order: i, hint: desc
  })),
  ...optional.map(([id, title, area, event, prereq, desc], i) => ({
    id, title, area, event, prereq, desc, type: 'optional', order: 100 + i, hint: desc
  }))
];

export const OBJECTIVE_MAP = Object.fromEntries(OBJECTIVES.map(o => [o.id, o]));
export const MAIN_MISSIONS = main.map(([id, title, area, event, prereq, desc]) => ({ id, title, area, event, prereq, desc }));
