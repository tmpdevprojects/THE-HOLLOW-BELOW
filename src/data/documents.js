// Recovered documents, notes, terminal logs and photographs.
// Each document is readable in-game and stored in the Journal's Evidence tab.
export const DOCUMENTS = {
  d_car_note: {
    id: 'd_car_note', title: 'Note Under the Wiper', type: 'NOTE', area: 'forest',
    meta: 'Found on the windshield · October 17, 2026',
    body: `Danny —

I knew you would come. I left the wagon for you. The trunk latch is still your birthday: 04/17.

Take the torch. Take the batteries. Don't use the radio until you're inside the cabin; the trees eat the signal.

And Danny — whatever you hear down there, it isn't me. Not all of me.

— E.`
  },
  d_postcard: {
    id: 'd_postcard', title: 'Postcard from Emily', type: 'POSTCARD', area: 'forest',
    meta: 'Found inside the station wagon · postmarked 2003',
    body: `Happy birthday, Danny.

Forty-one looks good on you. I'm sorry I missed it again. The valley doesn't let go of people the way you'd think.

I found something under the mountain. It remembers us. Not the way a photograph remembers — the way a wound remembers.

If you ever go to the Blackridge Motel, room nine still opens with the year I was born: 1981. Don't ask me how I know. The manager left me a key before he left.

Stay on the trail. Don't go below.

— Em`
  },
  d_ranger_log: {
    id: 'd_ranger_log', title: 'Ranger Station Logbook', type: 'LOG', area: 'forest',
    meta: 'Blackridge Forestry Station · last entry October 12, 2003',
    body: `OCT 03 — Generator is failing again. I rewired the field circuit. Red to blue, yellow to green. If it surges, cut the main before it cooks the radio.

OCT 06 — The emergency band has been repeating a woman's voice for three days. Not a distress call. A warning. Frequency 87.9. I can't raise anyone in town.

OCT 09 — Animals are gone. All of them. Even the crows.

OCT 12 — The trees moved last night. I know how that sounds. I marked the trail with white paint. If the paint is on the wrong side of the trunks tomorrow, I'm leaving.

The station radio is still powered. Tune it if you don't believe me.`
  },
  d_generator_manual: {
    id: 'd_generator_manual', title: 'Field Generator — Rewiring Diagram', type: 'MANUAL', area: 'forest',
    meta: 'Laminated card nailed beside the generator',
    body: `BLACKRIDGE FORESTRY SERVICE — FIELD UNIT 3

If the unit will not hold a charge, bypass the burnt regulator with the emergency jump leads.

RED lead → BLUE terminal
YELLOW lead → GREEN terminal

Do not cross the leads. Do not stand in water. Do not run the unit with the enclosure open longer than necessary.

The radio draws from the same circuit. If the radio is dead, the generator is the reason.`
  },
  d_sluice_plaque: {
    id: 'd_sluice_plaque', title: 'Sluice Gate 9 — Operating Plate', type: 'PLAQUE', area: 'forest',
    meta: 'Cast iron plate, oxidized',
    body: `BLACKRIDGE VALLEY WATER BOARD
GATE 9 — EMERGENCY BYPASS

To drain the culvert, set the three balance wheels to the gate's service sequence:

LEFT 4 — CENTER 1 — RIGHT 9

A valve key is required. Spare keys are kept at the ranger station.

Do not enter the culvert while water is flowing. The lower tunnel connects to the old mine workings.`
  },
  d_campsite_diary: {
    id: 'd_campsite_diary', title: 'Campers’ Diary', type: 'JOURNAL', area: 'forest',
    meta: 'Found in a collapsed tent · September 2003',
    body: `Sept 21 — Third night. The lake is beautiful and completely silent. No frogs. No insects. Mark says he keeps hearing his mother's voice from the tree line. His mother died in 1998.

Sept 22 — We found an old survey stake with HOLLOW-9 burned into it. Mark wanted to follow the markers. I said no.

Sept 23 — Mark is gone. His sleeping bag is still warm. I locked the supply box. The combination is 3-1-4 — the numbers on the back of our photo. If I don't come back, tell someone.

The trees are closer than they were.`
  },
  d_trail_gate_note: {
    id: 'd_trail_gate_note', title: 'Trail Gate Maintenance Note', type: 'NOTE', area: 'forest',
    meta: 'Taped inside the gate control box',
    body: `GATE CIRCUIT — TEMPORARY BYPASS

Four switches, left to right. The gate only accepts one configuration after the storm damage:

ON — OFF — ON — ON

If the gate cycles twice and stops, the third relay is frozen. Hit the box. Hard.

This gate is the last maintained access to the valley. After this, the tunnel. After the tunnel, Blackridge.`
  },
  d_forest_letter: {
    id: 'd_forest_letter', title: 'A Letter Never Sent', type: 'LETTER', area: 'forest',
    meta: 'Found in the ranger cabin desk · addressed to Daniel Mercer',
    body: `Danny,

I'm writing this because I don't trust the phones anymore. Kessler has the exchange monitored. She thinks I don't know.

I came to Blackridge to study memory. I thought the Hollow was a geological formation that preserved information — like a tape left near a magnet. I was wrong. It doesn't preserve information. It preserves people. Their last thoughts. Their unfinished business. The parts of them that couldn't let go.

Voss says we can map it. Kessler says we can use it. I say we should bury it and never come back.

If I fail, don't come looking. If you do come looking, look for the room with the blue door. I left something of mine there. Something that still knows your name.

— Em`
  },

  d_town_notice: {
    id: 'd_town_notice', title: 'Evacuation Order — Blackridge', type: 'NOTICE', area: 'town',
    meta: 'Nailed to the town gate · October 18, 2003',
    body: `COUNTY OF BLACKRIDGE — MANDATORY EVACUATION

By order of the County Emergency Management Office, all residents are to leave the valley immediately. A geological instability has been detected beneath the former Halcyon research site.

Do not return. Do not attempt to recover property. Do not discuss the evacuation with media.

Bus transport is available at the school. Livestock will be destroyed.

The valley is closed.

— M. KESSLER, HALCYON RESEARCH, LIAISON`
  },
  d_police_case: {
    id: 'd_police_case', title: 'Case File 03-114 — The Missing', type: 'CASE FILE', area: 'town',
    meta: 'Blackridge Police Department · Detective T. Reed',
    body: `Between September 14 and October 17, 2003, forty-one residents of Blackridge were reported missing. No bodies recovered. No signs of violence. Several homes found with meals still on the table.

Witnesses describe a tall figure at the edge of the streetlights. They describe hearing the voices of relatives who were not present. They describe the smell of rain indoors.

Halcyon Research refused access to the HOLLOW-9 site. Director Kessler produced a geological survey and a court order.

Evidence locker code: 0923.

I am placing the original files in locker seven. If I am reassigned — or worse — someone needs to know that this did not begin in October. It began in 1978, when they broke ground.`
  },
  d_chief_memo: {
    id: 'd_chief_memo', title: 'Memo from Chief Reed', type: 'MEMO', area: 'town',
    meta: 'Handwritten, folded into a duty roster',
    body: `To whoever finds this —

The department server is wiped every Monday. I keep paper now. Kessler has friends in the county. She had friends in the state before the incident.

The evidence terminal uses a three-part seal. I changed it after the first break-in:

BADGE — SCALE — KEY

The old departmental safe is 1-9-8-3. Blackridge was incorporated in 1983. I never changed it because nobody ever forgot.

If you're reading this, I'm probably gone. Don't trust the official report. Don't go into the mine without a light. And if you hear your own voice calling from the tunnel — don't answer.`
  },
  d_police_safe: {
    id: 'd_police_safe', title: 'Department Duty Roster', type: 'RECORD', area: 'town',
    meta: 'From the police safe',
    body: `BLACKRIDGE POLICE — NIGHT ROSTER, OCTOBER 17 2003

REED, T. — desk
OKONKWO, R. — site liaison (Halcyon)
VALE, N. — coroner (on call)

Handwritten note in the margin: Ray stopped signing in after the 14th. Nora stopped answering her pager. The county sent two men to collect the files. I told them the basement flooded. They didn't go down.

Under the roster: a photograph of the four of us at the station Christmas party, 2001. Someone has drawn a black circle around the empty space behind Ray's shoulder.`
  },
  d_motel_register: {
    id: 'd_motel_register', title: 'Blackridge Motel Register', type: 'REGISTER', area: 'town',
    meta: 'Reception desk · water damaged',
    body: `BLACKRIDGE MOTEL — GUEST REGISTER

09/02 — E. MERCER — ROOM 9 — 3 NIGHTS
09/05 — E. MERCER — ROOM 9 — EXTENDED
09/11 — E. MERCER — ROOM 9 — EXTENDED
09/18 — E. MERCER — ROOM 9 — PAID IN CASH
10/01 — E. MERCER — ROOM 9 — NO DEPARTURE LOGGED

A note clipped to the page, in a shaky hand: "Room nine lock changed. Code is her birth year. She said she wanted to be findable."

The keypad label has been scratched over. Underneath, faintly: 1981.`
  },
  d_emily_motel_note: {
    id: 'd_emily_motel_note', title: 'Emily’s Motel Notes', type: 'JOURNAL', area: 'town',
    meta: 'Room 9 · notebook pages',
    body: `DAY 11 —

The Hollow is not a place. It is a memory that never ended.

Voss thinks it is a natural archive. Kessler thinks it is a weapon. They are both wrong in the same way. They keep asking what it can do for us. It doesn't want to do anything. It wants to be heard.

I played it a recording of Danny's voice. It answered with my mother's voice. My mother has been dead for thirty years.

DAY 14 —

I've stopped sleeping. When I close my eyes I see the facility from below — not the rooms, the idea of the rooms. The machine has been running since before we arrived. We didn't build HOLLOW-9. We built a door.

DAY 18 —

Kessler is going to try the Anchor protocol. She wants a human mind to hold the door open. Voss volunteered. He thinks he can negotiate.

I won't let either of them use Danny. I know why the recording found him. It wasn't chance.

I have to go back down.`
  },
  d_hospital_admission: {
    id: 'd_hospital_admission', title: 'Admission Record — Memory Clinic', type: 'MEDICAL', area: 'town',
    meta: 'Blackridge Regional Hospital · September 2003',
    body: `BRH — NEUROLOGY ADMISSIONS, SEPTEMBER 2003

Patient 01 — male, 54 — acute auditory hallucination. Reports hearing his deceased wife from the basement. Sedated.
Patient 02 — female, 39 — "remembers" conversations that have not happened yet. Chart notes describe a tall figure in the corridor.
Patient 03 — male, 22 — found at the mine road. No identification. Keeps repeating the phrase "the anchor is awake."
Patient 04 — female, 31 — E. MERCER, Halcyon researcher. Voluntary admission. Requested memory suppression. Refused.

The ward was cleared on October 16. All patient files moved to the basement. The pharmacy safe was reset to the admission date of the first case: 11-02.

— Dr. N. Vale`
  },
  d_hospital_fridge: {
    id: 'd_hospital_fridge', title: 'Sample Fridge — Handling Protocol', type: 'PROTOCOL', area: 'town',
    meta: 'Laminated card · Blackridge Regional Hospital',
    body: `MEMORY CLINIC — SAMPLE STORAGE

Samples are arranged by exposure severity, not by patient ID. From the front of the shelf to the back:

BLUE — control
RED — first exposure
GREEN — prolonged exposure
AMBER — anchor candidate

Do not remove AMBER samples without authorization. Do not hold them bare-handed. Do not speak near them.

If a sample begins to frost from the inside, evacuate the wing.`
  },
  d_hospital_generator: {
    id: 'd_hospital_generator', title: 'Emergency Generator — Pressure Manual', type: 'MANUAL', area: 'town',
    meta: 'Bolted to the generator housing',
    body: `BLACKRIDGE REGIONAL HOSPITAL — EMERGENCY PLANT

The generator will not accept load unless the three pressure accumulators are balanced.

ACCUMULATOR A — 60 PSI
ACCUMULATOR B — 80 PSI
ACCUMULATOR C — 40 PSI

Turn the valves slowly. If pressure exceeds 100 PSI, the relief valve will vent into the corridor. If pressure falls below 20 PSI, the unit will seize.

Once balanced, hold the starter for three seconds.`
  },
  d_school_note: {
    id: 'd_school_note', title: 'Teacher’s Note — Room 3B', type: 'NOTE', area: 'town',
    meta: 'Blackridge High School · science wing',
    body: `The lab breaker panel was rewired after the October storm. The only working configuration for the north circuit is:

ON — ON — OFF — ON — OFF

The fuse dispenser is tied to the same circuit. It will not release the emergency fuse until the panel is correct.

My locker key is in the staff room. Combination 3141. The key is stamped BHS-3. Please stop asking me why the lab smells like the mine.

— Ms. Arden`
  },
  d_church_hymn: {
    id: 'd_church_hymn', title: 'Hymn Sheet — “The Watchful Hour”', type: 'HYMN', area: 'town',
    meta: 'Found on the church organ',
    body: `THE WATCHFUL HOUR
(For the bell tower organ — four notes)

2 — 4 — 1 — 5

Play slowly. The congregation believed the sequence called the valley's attention away from the living.

Below the hymn, in pencil: "The crypt seal is the old watch: BELL, CROSS, FLAME. The bell wakes. The cross remembers. The flame forgets."

Do not play the sequence after dark. The organ loft has no other way out.`
  },
  d_supermarket_list: {
    id: 'd_supermarket_list', title: 'Manager’s Closing List', type: 'NOTE', area: 'town',
    meta: 'Blackridge Grocery · stockroom',
    body: `CLOSING — OCT 17

1. Empty the freezers. The grid is failing; the breakers will only hold if the freezer relays are set:
   ON — OFF — ON
   OFF — ON — OFF
   ON — OFF — ON
2. Lock the safe. Combination is the year Halcyon broke ground: 1978.
3. Don't let the delivery driver into the back. He isn't the usual man. He doesn't blink.

I left the safe key inside. Take what you need. Nobody is coming back for it.`
  },
  d_petrol_manual: {
    id: 'd_petrol_manual', title: 'Pump Service Manual', type: 'MANUAL', area: 'town',
    meta: 'Blackridge Fuel & Service',
    body: `PUMP 2 — FIELD REPAIR

The pump controller uses paired leads. The color at the pump end does not match the color at the breaker end. Check the harness:

RED pump lead → GREEN breaker terminal
YELLOW pump lead → BLUE breaker terminal

TANK BALANCE — set the three valves to 2 — 4 — 0 before restarting the pump. The tank has been empty since the evacuation. Do not run it dry.

If the pump begins to speak, close the valve and leave.`
  },
  d_substation_note: {
    id: 'd_substation_note', title: 'Substation Restoration Order', type: 'MANUAL', area: 'town',
    meta: 'Blackridge Municipal Power · main breaker room',
    body: `TOWN GRID — COLD START

Three ceramic fuses are required:
BPD-07 (police)
BRH-02 (hospital)
BHS-11 (school)

Install all three in the main rack. Then close the breakers in sequence:

1 — 3 — 2 — 4

The fourth breaker feeds the mine head service lift. If the lift does not respond, the HOLLOW-9 access card is required at the control panel. Code 0909.

Do not close the breakers while standing in water.`
  },
  d_mine_log: {
    id: 'd_mine_log', title: 'Mine Head Service Log', type: 'LOG', area: 'town',
    meta: 'Mine head control shack · last entry October 17, 2003',
    body: `MINE HEAD — HOLLOW-9 SERVICE LIFT

Lift code: 0909.
Access card: Level 1 or higher.
Depth: 340 meters.

OCT 17 — Evacuation of surface personnel complete. Director Kessler remains below with Dr. Voss and the anchor team. Security Chief Okonkwo refuses orders to seal the lift.

OCT 18 — Lift called from below six times. No one at the surface called it. Power cut. Lift disabled.

The cage is still down there. So is whatever has been pressing the button.`
  },
  d_kessler_letter: {
    id: 'd_kessler_letter', title: 'Letter from Kessler to Voss', type: 'LETTER', area: 'town',
    meta: 'Found in the church crypt · sealed',
    body: `Elias,

The county is asking questions. Reed is asking better ones. We are running out of time to pretend this is geology.

The Hollow responds to the Anchor candidate. Emily's scans show a resonance match with the 1978 survey — before we drilled, before we built, before any of us were here. That is not a coincidence. That is an invitation.

I am authorizing the transfer of the remaining subjects to the Lower Levels. If the Anchor protocol works, we will not need them. If it fails, we will need witnesses who cannot leave.

Burn this letter.

— M.K.`
  },
  d_emily_photo: {
    id: 'd_emily_photo', title: 'Photograph — The HOLLOW-9 Team', type: 'PHOTOGRAPH', area: 'town',
    meta: 'Found in the motel room · 2002',
    body: `A color photograph, faded at the edges. Four people stand in front of a reinforced door marked HOLLOW-9. Emily is on the left, younger than Daniel remembers, her smile tight and unconvincing. Beside her is Ray Okonkwo in a security jacket. Behind them, a tall man with tired eyes — Dr. Elias Voss. Director Kessler stands slightly apart, holding a clipboard.

On the back, in red ink: ANCHOR SUBJECT: E. MERCER. DO NOT INFORM FAMILY.

There is a fifth figure in the reflection of the door glass. No one in the photograph is standing where the reflection would be.`
  },
  d_town_ledger: {
    id: 'd_town_ledger', title: 'A Short History of Blackridge', type: 'RECORD', area: 'town',
    meta: 'Town library pamphlet · 1998',
    body: `Blackridge Valley was settled in 1883 by miners who worked the coal seams beneath the eastern ridge. The town incorporated the same year.

In 1978, the Halcyon Research Corporation purchased the abandoned mine and surrounding land for a "geological survey." Local families were employed as support staff. The facility was never listed on county maps.

Residents reported unusual dreams beginning in the spring of 2003. Several described the same dream: a door at the bottom of a flooded shaft, and a voice on the other side asking to be remembered.

On October 18, 2003, the town was evacuated. The official cause was a geological disaster. No disaster was ever documented.

The valley remains private property.`
  },

  d_reception_memo: {
    id: 'd_reception_memo', title: 'Reception Desk Memo', type: 'MEMO', area: 'facility',
    meta: 'HOLLOW-9 · Level 1 reception',
    body: `STAFF NOTICE — VISITOR CONTROL

All visitors must sign in. All visitors must be escorted. All visitors must surrender recording devices.

The security terminal password has been changed following the October incident. The new password is the project name we use in the lower levels, not the facility name. If you have forgotten it, it is written nowhere. Ask yourself what holds the door shut.

LATCH.

The inner airlock sequence is the tone pattern on your access card: 1 — 2 — 3 — 2.

Do not use the lifts after 22:00.`
  },
  d_security_card: {
    id: 'd_security_card', title: 'Security Chief’s Card', type: 'CARD', area: 'facility',
    meta: 'Found in the security office',
    body: `R. OKONKWO — SECURITY CHIEF
HOLLOW-9

Emergency override code for the security office: 4471.

If the facility goes dark, the holding cells on Level 2 will unlock automatically. Do not enter the medical wing alone. Do not answer the intercom.

I have left my Level 2 card in the desk drawer. I won't need it where I'm going.

— Ray`
  },
  d_lab_protocol: {
    id: 'd_lab_protocol', title: 'Laboratory Protocol 7-C', type: 'PROTOCOL', area: 'facility',
    meta: 'Research wing · laminated',
    body: `MNEMONIC RESEARCH — SAMPLE PROCESSING

1. Spin the blood sample at 3,600 RPM for six minutes. The centrifuge dial takes four digits.
2. Mount the slide. Align the three calibration rings to 90 — 180 — 270. The image will resolve when the rings are true.
3. If the sample shows activity after death, do not dispose of it. Transfer it to Medical.

The Level 3 access card is stored in the centrifuge cabinet. It is issued to the subject's primary researcher. Under no circumstances is the subject to be given access to her own file.

Medical quarantine door code: 1102.`
  },
  d_medical_record_emily: {
    id: 'd_medical_record_emily', title: 'Patient File — E. Mercer', type: 'MEDICAL', area: 'facility',
    meta: 'HOLLOW-9 Medical · restricted',
    body: `SUBJECT: MERCER, EMILY J.
ROLE: Cognitive researcher / Anchor candidate
EXPOSURE: Level 4 (prolonged, direct)

SCAN 1 — baseline. Memory index 98. Emotional response nominal.
SCAN 2 — after descent. Memory index 104. Subject recalls events that occurred after the scan. Subject describes "a room behind the room."
SCAN 3 — after Anchor trial. Memory index 121. Subject's EEG shows two distinct waking rhythms. One is hers. One is not.

Subject requested termination of the experiment. Request denied by Director Kessler.

Subject's last recorded statement: "If you keep the door open, it will learn how to walk through. I won't be the handle."

Memory scanner calibration frequency: 42.7 MHz. Do not operate at higher gain.`
  },
  d_voss_log_1: {
    id: 'd_voss_log_1', title: 'Dr. Voss — Research Log 1', type: 'LOG', area: 'facility',
    meta: 'Audio transcript · March 2003',
    body: `We lowered the probe into the shaft today. The rock is not hollow. It is dense, wet, and warm. The thermometer reads 37 degrees Celsius at four hundred meters.

At 21:14 the probe's microphone picked up a voice. It was speaking in my voice. It said: "Elias, you are standing on my chest."

I have listened to the recording forty times. The voice is mine. The words are not. I did not think them. I could not have thought them.

Mara wants to send a person down. I told her no. She reminded me that I am not the director.

God help me, I am excited.`
  },
  d_voss_log_2: {
    id: 'd_voss_log_2', title: 'Dr. Voss — Research Log 2', type: 'LOG', area: 'facility',
    meta: 'Audio transcript · September 2003',
    body: `The Anchor protocol is a crime. I am writing that down while I still have the words for it.

We put a mind in the chair and ask it to hold a door open. The Hollow does not need a door. It needs a witness. Every subject we send down comes back with someone else behind their eyes. Kessler calls it "retention." I call it possession with a budget.

Emily volunteered. She thinks she can close it from the inside. I think she is the only one of us who understands that the Hollow is not hostile. It is lonely. It has been alone for longer than our species has had a name.

If she fails, the door stays open. If she succeeds, she stays behind it.

I am going to help her. Mara must never know.`
  },
  d_emily_log_final: {
    id: 'd_emily_log_final', title: 'Emily’s Journal — The Last Page', type: 'JOURNAL', area: 'facility',
    meta: 'Found in Emily’s room · blue door',
    body: `Danny,

If you are reading this, you found the blue door. I knew you would.

The Core is not a machine. It is a wound the facility built around something older. Kessler thinks she can control it with an Anchor. Voss thinks he can reason with it. I know it can only do what it was taught: remember.

I am going to close the door. Not destroy it — you can't destroy a memory by burning the house. I am going to give it a shape it cannot leave, and then I am going to stay with it so it isn't alone.

The server room key is in the desk. The archive will show you what happened to the others. I'm sorry I couldn't tell you in person. I'm sorry I let them use my voice to bring you here.

When you reach the Core, you will have a choice. Whatever you choose, know that I chose first.

Don't go below, Danny. But if you do — come find me.

— Em`
  },
  d_server_manual: {
    id: 'd_server_manual', title: 'Server Room — Coolant Schematic', type: 'SCHEMATIC', area: 'facility',
    meta: 'HOLLOW-9 data center',
    body: `COOLANT LOOP — MANUAL BALANCE

The archive servers will not boot above 60 degrees. Set the three coolant valves:

PRIMARY 2 — SECONDARY 4 — RETURN 1

The archive index is encoded in the old project sigils. The decode key is:

SPIRAL — EYE — WAVE

Enter the sigils at the terminal. If the index rejects the key, the system will lock for sixty seconds. Do not force it.

Do not open the server room door while the coolant is venting.`
  },
  d_archive_photo: {
    id: 'd_archive_photo', title: 'Archive Photograph — Event 23', type: 'PHOTOGRAPH', area: 'facility',
    meta: 'Reconstructed from three damaged negatives',
    body: `A black-and-white photograph of the Lower Levels, taken from the observation platform. Twenty-three people stand in a circle around the Core. They are holding hands. None of them are looking at the camera.

The image has been torn into three pieces. On the back, in Voss's handwriting: "The rings must be true — 0, 90, 180. The tape is the only record of what they heard. Sync at 55.5."

When the pieces are aligned, a twenty-fourth figure appears at the center of the circle. It is wearing a lab coat. Its face has been scratched out with a pen.`
  },
  d_restricted_memo: {
    id: 'd_restricted_memo', title: 'Restricted Wing — Power Routing', type: 'SCHEMATIC', area: 'facility',
    meta: 'Observation wing · emergency panel',
    body: `OBSERVATION WING — AUXILIARY POWER

The auxiliary grid accepts one configuration. Set the nine relays:

ON — ON — OFF
ON — OFF — ON
OFF — ON — ON

The descent lift interlock uses the old observation seal:

EYE — HAND — SPIRAL

Only Director Kessler and the Anchor candidate have standing authorization. If the seal rejects you, the lift will remain locked. If the seal accepts you, do not look through the observation glass until the lights are on.`
  },
  d_kessler_confession: {
    id: 'd_kessler_confession', title: 'Kessler’s Confession', type: 'TRANSCRIPT', area: 'facility',
    meta: 'Dictaphone transcript · undated',
    body: `If anyone finds this, I want the record to be accurate.

We did not find a place. We found a mind. It was here before the mine, before the town, before the first people walked into this valley. It remembers everything that has ever died here. It does not understand the difference between memory and life.

I thought we could use it. I thought a controlled interface would prevent another Event 23. I was wrong. The interface became a door. The door became a mouth.

Emily Mercer is the only Anchor who did not break. She is also the only one who chose to stay. I have been keeping her alive — if you can call it that — because the moment she lets go, the Hollow will remember how to leave.

I am not sorry for what I did. I am sorry that it was not enough. If her brother comes, let him down. He is the last voice she might answer.

— Mara Kessler, Director, HOLLOW-9`
  },
  d_core_manual: {
    id: 'd_core_manual', title: 'The Core — Containment Instructions', type: 'MANUAL', area: 'lower',
    meta: 'Etched into a steel plate near the bridge',
    body: `CORE CONTAINMENT — EMERGENCY PROCEDURES

1. RESONANCE RINGS — align the three rings to 7 — 3 — 9. The bridge will extend.
2. BRIDGE RELAYS — set the six relays to ON — OFF — ON — ON — OFF — ON.
3. MEMORY SEQUENCE — the tone pattern is 4 — 2 — 4 — 1. Do not speak while the sequence plays.
4. CORE ACCESS — the Resonance Key is required.

IF SEALING: arm the charges by connecting RED to BLUE and YELLOW to GREEN. The blast will collapse the shaft. You will have ninety seconds.
IF BROADCASTING: align the surface antenna to 180 — 90 — 270. The transmission will reach the county emergency network. It will also reach the Hollow.

There is no procedure for what happens if you stay.`
  }
};

export const DOCUMENT_LIST = Object.values(DOCUMENTS);
