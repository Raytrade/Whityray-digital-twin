module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const key = process.env.TREBLO_API_KEY;
  if (!key) return res.status(503).json({ error: "Treblo API key is not configured for this deployment." });

  const clean = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";
  try {
    const body = req.body || {};
    const idea = clean(body.idea, 5000);
    const lyrics = clean(body.lyrics, 12000);
    const options = body.options && typeof body.options === "object" ? body.options : {};
    if (!idea && !lyrics) return res.status(400).json({ error: "Add a song idea or lyrics." });

    const allowed = (value, choices, fallback) => choices.includes(value) ? value : fallback;
    const mood = clean(options.mood, 180) || "Let the song idea determine the mood";
    const genre = clean(options.genre, 180) || "Choose the best genre for the song";
    const energy = clean(options.energy, 100) || "Choose energy from the song";
    const tempo = clean(options.tempo, 100) || "Choose tempo to fit the groove";
    const delivery = clean(options.delivery, 180) || "Choose delivery to fit the song";
    const language = clean(options.language, 180) || "Use natural language based on the story";
    const rhymes = clean(options.rhymes, 180) || "Use only when natural";
    const production = clean(options.production, 1200);
    const structure = clean(options.structure, 140) || "Choose structure based on the song";
    const instrumental = options.instrumental === true;
    const format = allowed(options.output_format, ["mp3", "wav", "m4a", "ogg", "flac"], "mp3");

    const identity = `WHITYRAY — PERMANENT ARTIST IDENTITY:
The artist identity is WHITYRAY. IMMORTAL BEAST is the creative force; THE IJAW WAVE is the cultural and artistic world. Preserve one recognizable human artist identity across every record. The artist is singer-first and melody-led, with natural Nigerian Pidgin and English, authentic conversational phrasing, emotional truth, street intelligence, original wordplay and tasteful Ijaw/Niger Delta identity only when it belongs. Do not imitate another artist, voice, melody, lyrics or signature style. Do not invent personal memories or claim a voice clone is attached. Do not force river imagery, spirituality, aggression, slang, Ijaw elements or any one genre into every song. Identity is carried by the artist's point of view, phrasing, melodic instincts and emotional honesty—not by repeating the same production template or catchphrases.

INFINITE SOUND ENGINE — THIS SONG'S CREATIVE BRIEF:
Story / concept: ${idea || "Develop the musical direction from the supplied lyrics."}
Emotional world: ${mood}
Genre / lane: ${genre}
Energy: ${energy}
Tempo: ${tempo}
Vocal delivery: ${delivery}
Language: ${language}
Rhyme / wordplay: ${rhymes}
Production: ${production || "Choose instruments, bass, drums, harmony, textures and space specifically for this song. Avoid a default preset."}
Structure: ${structure}

SONG-SPECIFIC ARRANGEMENT:
Invent a distinct melody, hook architecture, groove, harmonic movement, bass design, drum pattern, instrumentation and emotional progression for this exact song. Make the chorus memorable and performable. Leave breathing room for the lead vocal. Use call-and-response, ad-libs and backing vocals only when musically useful. If the selected direction is experimental, take a coherent creative risk. Do not default to the same Afrobeats/Afropiano arrangement on every track. Do not use a fixed BPM or key unless the song idea calls for it.

ORIGINALITY AND LYRIC RULES:
If lyrics are supplied, preserve their wording, language, order and meaning exactly. Do not rewrite, replace, add verses to, or paraphrase the user's lyrics. Build the music around them. If lyrics are not supplied, write original, singable lyrics based on the concept, with fresh imagery and natural Nigerian phrasing. Rhyme and street slang must arise naturally; never force them. A freestyle or loose structure should remain loose when selected. Avoid recycling familiar hooks, punchlines, metaphors or code phrases.`;

    const payload = { prompt: identity, output_format: format, instrumental };
    if (lyrics && !instrumental) payload.lyrics = lyrics;
    const upstream = await fetch("https://api.treblo.com/v1/generations/v3", {
      method: "POST",
      headers: { "Authorization": "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const raw = await upstream.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch { data = { message: raw.slice(0, 400) }; }
    if (!upstream.ok) return res.status(upstream.status).json({ error: data.message || data.error || "Treblo rejected the request." });
    if (!data.task_id) return res.status(502).json({ error: "Treblo did not return a task ID." });
    return res.status(200).json({ task_id: data.task_id });
  } catch (error) {
    console.error("WHITYRAY Infinite Sound request failed:", error && error.message ? error.message : "unknown error");
    return res.status(500).json({ error: "Generation request failed. Check server runtime logs." });
  }
};