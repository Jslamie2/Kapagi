// Server-side proxy to ElevenLabs text-to-speech so the API key never
// reaches the browser. Voice and delivery come from the chosen host.
//
// Two quality tiers:
//  - "fast"  (roast / fact): Flash model, ~instant, used for the lines
//    spoken right after each answer so the game never waits on narration.
//  - "drama" (welcome / story / recap / preview): Eleven v3 with audio
//    tags for a full theatrical performance. These are prefetched while
//    the player reads, so their slower generation is hidden.
import { getHost } from "../../../src/data/hosts";

const DRAMA_KINDS = new Set(["welcome", "story", "recap", "preview"]);

export async function POST(request: Request) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return new Response("Missing ELEVENLABS_API_KEY", { status: 500 });

  let text = "";
  let kind = "roast";
  let hostId = "";
  try {
    const body = await request.json();
    text = typeof body?.text === "string" ? body.text.trim().slice(0, 900) : "";
    if (typeof body?.kind === "string") kind = body.kind;
    if (typeof body?.hostId === "string") hostId = body.hostId;
  } catch {
    /* fall through */
  }
  if (!text) return new Response("Missing text", { status: 400 });

  const host = getHost(hostId);
  const voiceId = host.voiceId;
  const drama = DRAMA_KINDS.has(kind);

  const payload = drama
    ? {
        // v3 reads bracketed audio tags as performance directions.
        text: host.tags.story + text,
        model_id: "eleven_v3",
        voice_settings: { stability: 0.0, similarity_boost: 0.8, style: 0.85, use_speaker_boost: true },
      }
    : {
        text,
        model_id: "eleven_flash_v2_5",
        voice_settings: { stability: 0.3, similarity_boost: 0.8, style: 0.7, use_speaker_boost: true },
      };

  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_64`,
    {
      method: "POST",
      headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
  if (!res.ok) return new Response("ElevenLabs request failed", { status: 502 });

  return new Response(res.body, {
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
  });
}
