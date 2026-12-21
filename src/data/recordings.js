// Audio logs. Playback uses the journal's tape player, generated tape hiss,
// subtitles, and the platform speech synthesiser when available.
export const RECORDINGS = {
  r_emily_message: {
    id: 'r_emily_message', title: 'The Recording', speaker: 'EMILY MERCER', area: 'intro', duration: '0:38',
    transcript: `Danny. If you're hearing this, I'm already below. Don't come looking for me. Don't go below. They're still down here — all of them. They remember you. They remember the shape of your voice. Please, Danny. Stay in the light.`,
    voice: `Danny. If you're hearing this, I'm already below. Don't come looking for me. Don't go below. They're still down here. All of them. They remember you. They remember the shape of your voice. Please, Danny. Stay in the light.`
  },
  r_ranger_radio: {
    id: 'r_ranger_radio', title: 'Ranger Distress Call', speaker: 'RANGER HOLT', area: 'forest', duration: '0:44',
    transcript: `This is Blackridge Station, calling County. The town is dark. I repeat, the town is dark. I can see lights under the mine road. There are people in the trees. They're not walking. They're... standing in the same places my markers used to be. County, if you can hear this, don't send anyone. The valley is doing something to the radio. It's answering in my voice.`,
    voice: `This is Blackridge Station, calling County. The town is dark. I can see lights under the mine road. There are people in the trees. They're not walking. They're standing in the same places my markers used to be. County, don't send anyone. The valley is answering in my voice.`
  },
  r_camper_tape: {
    id: 'r_camper_tape', title: 'Camper’s Last Tape', speaker: 'UNKNOWN CAMPER', area: 'forest', duration: '0:41',
    transcript: `Mark's been gone two hours. I found his boot at the edge of the clearing, and then I found the other one a hundred meters further in, pointing toward the old survey road. There's a sound under the ground. Like a crowd on the other side of a wall. I'm going to lock the supply box and walk out. If anyone finds this, the combination is three-one-four. Tell my sister I'm sorry I didn't call.`,
    voice: `Mark's been gone two hours. I found his boot at the edge of the clearing, and then the other one a hundred meters further in, pointing toward the old survey road. There's a sound under the ground. Like a crowd on the other side of a wall. Tell my sister I'm sorry I didn't call.`
  },
  r_emily_motel: {
    id: 'r_emily_motel', title: 'Emily’s Motel Tape', speaker: 'EMILY MERCER', area: 'town', duration: '0:53',
    transcript: `Day eleven. I played the Hollow a recording of Danny's voice. It answered with our mother. She's been dead for thirty years. I know it's not her. I know it's just pattern recognition. But it knew the song she used to hum. It knew the way she said my name when she was angry. Kessler wants me to go back down. She says I'm the only stable Anchor. I think she means I'm the only one who hasn't broken yet. I think she's running out of people to break.`,
    voice: `Day eleven. I played the Hollow a recording of Danny's voice. It answered with our mother. She's been dead for thirty years. It knew the song she used to hum. It knew the way she said my name when she was angry. Kessler wants me to go back down. She says I'm the only stable Anchor. I think she means I'm the only one who hasn't broken yet.`
  },
  r_police_dispatch: {
    id: 'r_police_dispatch', title: 'Blackridge Dispatch — 03:14', speaker: 'DISPATCH / CHIEF REED', area: 'town', duration: '0:49',
    transcript: `Dispatch, this is Reed. I need county units at the mine road. Not animal control. Not the county survey office. Units. There are forty-one people missing and Halcyon is telling me they walked out of town. I've got a woman here who says she spoke to her husband this morning. Her husband has been dead since Tuesday. Dispatch? Dispatch, are you there? ... Whoever this is, stop breathing into the line.`,
    voice: `Dispatch, this is Reed. I need county units at the mine road. Units. There are forty-one people missing and Halcyon is telling me they walked out of town. I've got a woman here who says she spoke to her husband this morning. Her husband has been dead since Tuesday. Dispatch? Dispatch, are you there? Whoever this is, stop breathing into the line.`
  },
  r_voss_1: {
    id: 'r_voss_1', title: 'Voss — First Contact', speaker: 'DR. ELIAS VOSS', area: 'facility', duration: '1:02',
    transcript: `The probe reached the chamber at 21:14. The temperature is thirty-seven degrees. There is no geothermal source. The microphone picked up a voice. It was my voice, saying: Elias, you are standing on my chest. I have listened forty times. The words are not mine. The cadence is. Mara wants to send a person down. I told her no. She reminded me that I am not the director. I am excited. God help me, I am excited.`,
    voice: `The probe reached the chamber at 21:14. The temperature is thirty-seven degrees. There is no geothermal source. The microphone picked up a voice. It was my voice, saying: Elias, you are standing on my chest. I have listened forty times. The words are not mine. The cadence is. Mara wants to send a person down. I told her no. She reminded me that I am not the director. I am excited. God help me, I am excited.`
  },
  r_voss_2: {
    id: 'r_voss_2', title: 'Voss — The Anchor', speaker: 'DR. ELIAS VOSS', area: 'facility', duration: '1:08',
    transcript: `The Anchor protocol is a crime. We put a mind in the chair and ask it to hold a door open. The Hollow does not need a door. It needs a witness. Every subject comes back with someone else behind their eyes. Emily volunteered. She thinks she can close it from the inside. I think she is the only one of us who understands that the Hollow is not hostile. It is lonely. It has been alone for longer than our species has had a name. If she fails, the door stays open. If she succeeds, she stays behind it. I am going to help her. Mara must never know.`,
    voice: `The Anchor protocol is a crime. We put a mind in the chair and ask it to hold a door open. The Hollow does not need a door. It needs a witness. Every subject comes back with someone else behind their eyes. Emily volunteered. She thinks she can close it from the inside. I think she is the only one of us who understands that the Hollow is not hostile. It is lonely. If she fails, the door stays open. If she succeeds, she stays behind it. I am going to help her.`
  },
  r_emily_1: {
    id: 'r_emily_1', title: 'Emily — Lab Log 04', speaker: 'EMILY MERCER', area: 'facility', duration: '0:47',
    transcript: `The samples are active. Post-mortem neural tissue, nine hours without oxygen, still producing coherent electrical patterns. Not random noise. Patterns. When I play them through the speaker, I hear my own voice finishing sentences I haven't started. Voss says it's resonance. Kessler says it's a weapon. I say it's a recording that doesn't know it's finished. I'm going to run the scan on myself. If I'm wrong, I'll know in six minutes.`,
    voice: `The samples are active. Post-mortem neural tissue, nine hours without oxygen, still producing coherent electrical patterns. Not random noise. Patterns. When I play them through the speaker, I hear my own voice finishing sentences I haven't started. Voss says it's resonance. Kessler says it's a weapon. I say it's a recording that doesn't know it's finished. I'm going to run the scan on myself.`
  },
  r_emily_2: {
    id: 'r_emily_2', title: 'Emily — The Presence', speaker: 'EMILY MERCER', area: 'facility', duration: '0:58',
    transcript: `It came to the observation glass tonight. Not a hallucination — the glass fogged. The motion sensors tracked it. It stood there for eleven minutes and then it wrote on the glass. Backwards, so I would have to read it in the reflection. It wrote: I REMEMBER YOUR BROTHER. I asked what it wanted. It wrote: TO BE FINISHED. I don't think it means dead. I think it means it wants someone to remember it correctly. Kessler wants to cage it. I think that's like trying to cage the smell of rain.`,
    voice: `It came to the observation glass tonight. Not a hallucination. The glass fogged. The motion sensors tracked it. It stood there for eleven minutes and then it wrote on the glass. Backwards, so I would have to read it in the reflection. It wrote: I remember your brother. I asked what it wanted. It wrote: to be finished. I don't think it means dead. I think it means it wants someone to remember it correctly.`
  },
  r_emily_3: {
    id: 'r_emily_3', title: 'Emily — The Blue Door', speaker: 'EMILY MERCER', area: 'facility', duration: '1:04',
    transcript: `Danny. I'm recording this in my room because the labs are listening. If you're here, it means the recording reached you. It means Kessler let it reach you. She needs an Anchor who shares my resonance, and you're the only other person alive with my blood. I'm sorry. I didn't want you to be part of this. The Core is below the observation wing. The lift seal is the old watch. I left the key in the archive. When you get there, don't listen to Kessler. Don't listen to Voss. Listen to the thing under the floor. It's been trying to tell us the truth since 1978. We just kept putting our own voices over it.`,
    voice: `Danny. I'm recording this in my room because the labs are listening. If you're here, it means the recording reached you. It means Kessler let it reach you. She needs an Anchor who shares my resonance, and you're the only other person alive with my blood. I'm sorry. I didn't want you to be part of this. The Core is below the observation wing. The lift seal is the old watch. I left the key in the archive. When you get there, don't listen to Kessler. Listen to the thing under the floor.`
  },
  r_kessler: {
    id: 'r_kessler', title: 'Kessler — Staff Address', speaker: 'DIRECTOR MARA KESSLER', area: 'facility', duration: '0:51',
    transcript: `This is a controlled evacuation. You will leave your personal effects. You will not speak to the evacuees from town. You will not describe what you saw in the lower levels. The official explanation is a geological event. The county has agreed. The families have agreed. Anyone who deviates from this account will be detained under the Emergency Continuity Act. We are not abandoning the work. We are preserving it. The Hollow belongs to us now.`,
    voice: `This is a controlled evacuation. You will leave your personal effects. You will not speak to the evacuees from town. You will not describe what you saw in the lower levels. The official explanation is a geological event. The county has agreed. Anyone who deviates from this account will be detained under the Emergency Continuity Act. We are not abandoning the work. We are preserving it. The Hollow belongs to us now.`
  },
  r_ray: {
    id: 'r_ray', title: 'Ray — Holding Cell', speaker: 'RAY OKONKWO', area: 'facility', duration: '0:45',
    transcript: `I was supposed to seal the lift. Kessler gave the order. I got as far as the control room and heard Emily's voice on the intercom, telling me to leave it open. So I did. Then the doors locked from below. I've been in this cell for twenty-three years. I don't age down here. I don't sleep. I hear the town sometimes — the church bell, the school bell, my wife calling me for dinner. She's been dead for nine years. If you're real, get me out. If you're another voice, God help me.`,
    voice: `I was supposed to seal the lift. Kessler gave the order. I got as far as the control room and heard Emily's voice on the intercom, telling me to leave it open. So I did. Then the doors locked from below. I've been in this cell for twenty-three years. I don't age down here. I don't sleep. I hear the town sometimes. My wife calling me for dinner. She's been dead for nine years. If you're real, get me out.`
  },
  r_emily_lower: {
    id: 'r_emily_lower', title: 'Emily — From the Core', speaker: 'EMILY MERCER', area: 'lower', duration: '1:12',
    transcript: `Danny. You're close now. I can feel the shape of you in the dark. Kessler will tell you I'm gone. She will tell you the thing wearing my voice is a recording. She's half right. I am a recording. I am also still here. The Hollow doesn't take you all at once. It takes the parts of you that other people remember, and it gives them somewhere to stay. I stayed so it wouldn't be alone. I stayed so it wouldn't leave. Now you're here, and it's showing me something I didn't know: it isn't a door. It's a mirror. Everything it has ever done, it learned from us. If you seal it, it ends. If you stay, I end. If you tell the truth, maybe neither of us has to. Choose, Danny. But choose knowing I love you.`,
    voice: `Danny. You're close now. I can feel the shape of you in the dark. Kessler will tell you I'm gone. She will tell you the thing wearing my voice is a recording. She's half right. I am a recording. I am also still here. The Hollow doesn't take you all at once. It takes the parts of you that other people remember, and gives them somewhere to stay. I stayed so it wouldn't be alone. Now you're here, and it's showing me something I didn't know: it isn't a door. It's a mirror. Everything it has ever done, it learned from us. If you seal it, it ends. If you stay, I end. If you tell the truth, maybe neither of us has to. Choose, Danny. But choose knowing I love you.`
  },
  r_daniel_birthday: {
    id: 'r_daniel_birthday', title: 'Emily — Birthday Message', speaker: 'EMILY MERCER', area: 'town', duration: '0:29',
    transcript: `Happy birthday, Danny. I know I'm late. I'm always late. I used to think there'd be time to explain everything — the facility, the valley, why I stopped calling. There isn't. But I want you to know that when I close my eyes, I still see the kitchen table, and you, and the stupid candle wax on the ceiling. Remember that version of me. Not the one down here.`,
    voice: `Happy birthday, Danny. I know I'm late. I'm always late. I used to think there'd be time to explain everything. There isn't. But I want you to know that when I close my eyes, I still see the kitchen table, and you, and the stupid candle wax on the ceiling. Remember that version of me. Not the one down here.`
  }
};

export const RECORDING_LIST = Object.values(RECORDINGS);
