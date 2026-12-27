const ALLOWED_ORIGIN = "https://fadalstore.online";
const MAX_CHARS = 5000;
const ALLOWED_LANGUAGES = new Set(["so-SO", "en-US", "en-GB"]);

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function json(data, status, origin = ALLOWED_ORIGIN) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(origin) });
    if (request.method !== "POST") return json({ error: "Only POST is supported." }, 405, origin);
    if (origin && origin !== ALLOWED_ORIGIN) return json({ error: "Origin not allowed." }, 403, origin);
    if (!env.ELEVENLABS_API_KEY) return json({ error: "TTS service is not configured." }, 503, origin);

    let body;
    try { body = await request.json(); } catch (_) { return json({ error: "Invalid JSON." }, 400, origin); }
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const language = ALLOWED_LANGUAGES.has(body.language) ? body.language : "en-US";
    if (!text) return json({ error: "Text is required." }, 400, origin);
    if (text.length > MAX_CHARS) return json({ error: `Maximum ${MAX_CHARS} characters per request.` }, 413, origin);

    // Keep voice IDs in Worker secrets. Never expose ElevenLabs keys in GitHub Pages.
    const voiceId = language === "so-SO" ? env.ELEVENLABS_VOICE_SO : env.ELEVENLABS_VOICE_EN;
    if (!voiceId) return json({ error: `No voice is configured for ${language}.` }, 503, origin);
    const modelId = env.ELEVENLABS_MODEL_ID || "eleven_v3";
    const rate = Math.min(1.2, Math.max(0.8, Number(body.rate) || 1));

    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_22050_32`, {
      method: "POST",
      headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({
        text,
        model_id: modelId,
        language_code: language.slice(0, 2),
        voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true, speed: rate }
      })
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("ElevenLabs error", response.status, detail.slice(0, 500));
      return json({ error: "The TTS provider could not create audio. Try again or use a shorter text." }, response.status >= 500 ? 502 : response.status, origin);
    }

    return new Response(response.body, {
      status: 200,
      headers: { "Content-Type": "audio/mpeg", "Content-Disposition": "attachment; filename=fadal-store-voice.mp3", "Cache-Control": "no-store", ...corsHeaders(origin) }
    });
  }
};
