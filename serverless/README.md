# Fadal Store TTS API setup

The GitHub Pages site is static, so the ElevenLabs key must stay in a serverless proxy. This folder contains a Cloudflare Worker that accepts text from `https://fadalstore.online`, asks ElevenLabs for MP3 audio, and returns the MP3 to the browser.

## What is needed

1. Create an ElevenLabs account and API key. The current API pricing page lists a Free allowance of 10,000 characters for Eleven v4, v3 and Multilingual v2, or 20,000 characters for Turbo-class models. The allowance and provider terms can change, so check the official pricing page before launch.
2. Create or choose one ElevenLabs voice for Somali and one for English. The Free API plan does not allow Voice Library voices through the API, so use voices available to your account or create permitted voices in ElevenLabs.
3. Create a Cloudflare Worker and paste `serverless/tts-worker.js` into it.
4. Add these Worker secrets/variables in Cloudflare. Do not put the API key in `_config.yml`, HTML, JavaScript, or GitHub:

```text
ELEVENLABS_API_KEY   Secret: your ElevenLabs API key
ELEVENLABS_VOICE_SO  Secret/variable: Somali voice ID
ELEVENLABS_VOICE_EN  Secret/variable: English voice ID
ELEVENLABS_MODEL_ID  Variable: eleven_v3
```

5. Deploy the Worker and copy its HTTPS URL, for example:

```text
https://fadalstore-tts.<your-subdomain>.workers.dev
```

6. Put that public Worker URL into `_config.yml` as `tts_api_url`, commit and push the site again:

```yaml
tts_api_url: "https://fadalstore-tts.<your-subdomain>.workers.dev"
```

The page already limits a single request to 5,000 characters and the Worker repeats that limit. The Worker also restricts CORS to `https://fadalstore.online`, validates the language, returns MP3 at `mp3_22050_32`, and never sends the ElevenLabs key to the visitor.

## Test checklist

- Open `/text-to-voice/` on the live site.
- Enter a short Somali sentence and click **Generate MP3**.
- Confirm the audio preview plays and **Download MP3** downloads an `.mp3` file.
- Repeat with English.
- Test a blank request and a request above 5,000 characters.
- In Cloudflare, set a request-rate limit or usage alert so the free quota cannot be consumed unexpectedly.

Official references:

- [ElevenLabs language support](https://elevenlabs.io/docs/help-center/other/what-languages-do-you-support)
- [ElevenLabs Create speech API](https://elevenlabs.io/docs/api-reference/text-to-speech/convert)
- [ElevenLabs API pricing](https://elevenlabs.io/pricing/api)
