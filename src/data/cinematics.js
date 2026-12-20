// Cinematic scripts, voice-over/subtitle lines and ending texts.
export const CINEMATICS = {
  intro: {
    lines: [
      { t: 1.0, d: 4.4, speaker: 'EMILY — RECORDING', text: 'Danny. If you’re hearing this… don’t go below.' },
      { t: 6.0, d: 4.4, speaker: 'EMILY — RECORDING', text: 'They’re still down here. I’m still down here.' },
      { t: 12.0, d: 5.2, speaker: 'DANIEL', text: 'Twenty-three years ago, the town of Blackridge was evacuated overnight.' },
      { t: 18.0, d: 5.2, speaker: 'DANIEL', text: 'The official report blamed a geological collapse. No bodies were ever recovered.' },
      { t: 24.0, d: 5.4, speaker: 'DANIEL', text: 'Last week, a recording arrived at my office. It was my sister’s voice.' },
      { t: 30.4, d: 4.2, speaker: 'DANIEL', text: 'She sounded exactly as she did the day she disappeared.' },
      { t: 36.0, d: 4.8, speaker: 'DANIEL', text: 'So I came to Blackridge Valley to find out what happened to her.' }
    ],
    titles: [
      { t: 0.4, d: 5.0, kicker: 'A RECORDING RECOVERED', main: '“Don’t go below.”', sub: 'BLACKRIDGE VALLEY · 2003' },
      { t: 10.8, d: 4.6, kicker: 'OCTOBER 17, 2026', main: 'THE HOLLOW BELOW', sub: 'BLACKRIDGE FOREST' }
    ]
  },
  forest_sighting: {
    lines: [
      { t: 1.2, d: 4.0, speaker: 'DANIEL', text: 'There. Between the trees.' },
      { t: 6.0, d: 4.2, speaker: 'DANIEL', text: 'It’s… waiting for me to look away.' }
    ]
  },
  town_sighting: {
    lines: [
      { t: 1.2, d: 4.0, speaker: 'DANIEL', text: 'That’s not a survivor.' },
      { t: 6.0, d: 4.4, speaker: 'DANIEL', text: 'It’s wearing a coat. It’s wearing someone.' }
    ]
  },
  facility_reveal: {
    lines: [
      { t: 1.2, d: 4.6, speaker: 'DANIEL', text: 'HOLLOW-9. Twenty-three years underground, and the lights are still on.' }
    ]
  },
  kessler_reveal: {
    lines: [
      { t: 0.8, d: 4.4, speaker: 'KESSLER — INTERCOM', text: 'Daniel Mercer. You have your sister’s stubbornness.' },
      { t: 6.0, d: 5.2, speaker: 'KESSLER — INTERCOM', text: 'I let that recording reach you because I need you alive and willing.' },
      { t: 12.0, d: 5.0, speaker: 'KESSLER — INTERCOM', text: 'The Core is failing. Emily is the Anchor, and she is letting go.' },
      { t: 18.0, d: 4.8, speaker: 'KESSLER — INTERCOM', text: 'Take her place. Hold the door closed. The valley will let you forget.' },
      { t: 24.0, d: 4.2, speaker: 'DANIEL', text: 'You kept her down here for twenty-three years.' },
      { t: 29.0, d: 4.4, speaker: 'KESSLER — INTERCOM', text: 'I kept the world outside from becoming part of it.' }
    ]
  },
  finale_reveal: {
    lines: [
      { t: 1.0, d: 4.6, speaker: 'EMILY — FROM THE CORE', text: 'Danny. You came down.' },
      { t: 6.2, d: 4.8, speaker: 'EMILY — FROM THE CORE', text: 'It isn’t a monster. It’s everyone who was ever forgotten here.' },
      { t: 11.6, d: 4.8, speaker: 'EMILY — FROM THE CORE', text: 'I stayed so it wouldn’t be alone. I can’t stay much longer.' },
      { t: 17.0, d: 4.4, speaker: 'KESSLER — INTERCOM', text: 'Choose, Mr. Mercer. Seal it, join it, or tell the world.' },
      { t: 22.0, d: 4.2, speaker: 'DANIEL', text: 'And if I tell the world the truth?' },
      { t: 26.8, d: 4.8, speaker: 'EMILY — FROM THE CORE', text: 'Then maybe it finally gets to be remembered instead of kept.' }
    ]
  }
};

export const RAY_DIALOGUE = {
  lines: [
    { speaker: 'RAY OKONKWO', text: 'You’re real. I can tell. The others don’t blink right.' },
    { speaker: 'DANIEL', text: 'Ray Okonkwo? You’re supposed to be dead for twenty-three years.' },
    { speaker: 'RAY OKONKWO', text: 'I was supposed to seal the lift. Emily asked me not to. Then the doors locked from below.' },
    { speaker: 'RAY OKONKWO', text: 'She’s still in there, you know. Not the body. The part that matters.' },
    { speaker: 'RAY OKONKWO', text: 'Get me out of this cell and I’ll help you reach the Core. I know the wiring. I know Kessler’s tricks.' }
  ],
  accept: 'Free him',
  decline: 'Leave him'
};

export const CHOICES = {
  ray: {
    title: 'Security Chief Ray Okonkwo',
    prompt: 'Ray grips the bars of the holding cell. The magnetic lock is tied to the scanner console — and the older man is terrified.',
    accept: 'Free Ray Okonkwo',
    decline: 'Leave him in the cell'
  },
  finale: {
    title: 'The Core',
    prompt: 'Emily’s voice moves through the chamber like wind through a ribcage. Three paths remain. Each one will be remembered.',
    seal: 'Seal the Hollow',
    descend: 'Descend into the Core',
    broadcast: 'Broadcast the truth'
  }
};

export const ENDINGS = {
  seal: {
    kicker: 'ENDING I',
    title: 'The Hollow Sleeps',
    text: 'You arm the containment charges and pull the lift lever as the world below folds in on itself. Emily’s voice follows you up the shaft, growing quieter with every meter — not afraid, only grateful.',
    epilogue: 'Blackridge Valley was declared unstable and sealed by the county. No further evacuations were ordered because there was no one left to evacuate. You filed your story. No one printed it. Some nights, when the rain comes through the city, you hear her humming a song from the kitchen table.',
    withRay: 'Ray Okonkwo was pulled from the lift coughing black water. He never spoke about what he saw below. He never went near a mine again.',
    withoutRay: 'The security office stayed dark. Somewhere on Level 1 a holding cell remained locked, and the man inside kept listening to the intercom.'
  },
  descend: {
    kicker: 'ENDING II',
    title: 'Not Alone',
    text: 'You step into the Core and let the dark take your name. Emily is there — not a recording, not a ghost, but the part of her that stayed. Around you, twenty-three years of lost voices fall quiet for the first time.',
    epilogue: 'The lift rose empty. The facility went dark. In Blackridge Valley, the fog thickened, and the town was never sold. Those who walked the ridge after that autumn said the trees stood differently, as though someone inside them was finally listening to a story with a happy ending.',
    withRay: 'Ray Okonkwo made it to the surface. He told the county a priest and a journalist had gone down to close the mine. It was not a lie, exactly.',
    withoutRay: 'No one left the mine that night. The lift cage sat at the surface with its doors open, waiting for passengers who would never come.'
  },
  broadcast: {
    kicker: 'ENDING III',
    title: 'The World Remembers',
    text: 'The antenna bites into the sky. Every screen in Blackridge County lights with twenty-three years of forgotten voices — names, faces, confessions. The Hollow does not fight you. For the first time, it is being heard.',
    epilogue: 'Halcyon Research was dissolved within a week. Kessler vanished before the hearings. What happened at the Core is still debated: some say it collapsed, some say it emptied. The official record now lists the forty-one missing residents by name. You added one more at the end: Emily Mercer, remembered.',
    withRay: 'Ray Okonkwo sat beside you in the county emergency office and corroborated every word. He is the only surviving member of HOLLOW-9 who has never once called the valley quiet.',
    withoutRay: 'Without a witness from inside HOLLOW-9, the story took months to be believed. You spent those months alone with Emily’s final recording, playing it for anyone who would listen.'
  }
};
