import { router } from "./router";
import { createAction, createPiece, PieceAuth, Property } from "@activepieces/pieces-framework";

const auth = PieceAuth.SecretText({ displayName: "PixelDojo or PixelRouter API key", required: true });
async function request(key: string, path: string, params?: Record<string, unknown>) {
  const headers = new Headers({ Authorization: "Bearer " + key });
  if (params) {
    headers.set("Content-Type", "application/json");
    headers.set("Idempotency-Key", crypto.randomUUID());
  }
  const r = await fetch("https://pixeldojo.ai/api/v1/" + path, {
    headers,
    method: params ? "POST" : "GET",
    body: params ? JSON.stringify(params) : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(60000),
  });
  if (!r.ok)
    throw new Error("PixelDojo HTTP " + r.status + ". Check your job history before retrying.");
  const { jobId, status, output } = await r.json();
  if (!/^job_[a-zA-Z0-9_-]+$/.test(jobId))
    throw new Error("Invalid job receipt. Check PixelDojo before retrying.");
  return { jobId, status, image: output?.images?.[0], video: output?.video };
}
const prompt = Property.LongText({ displayName: "Prompt", required: true });
const image = Property.ShortText({ displayName: "Source image (HTTPS URL)", required: false });
function validate(text: string, url?: string) {
  if (!text.trim() || (url && new URL(url).protocol !== "https:"))
    throw new Error("Enter a prompt and use HTTPS for images.");
}
const still = createAction({
  name: "generate_image",
  displayName: "Generate or Edit Image",
  description: "Generate with the connected provider. Live jobs spend credits. PixelRouter limit $0.25.",
  auth,
  props: { prompt, image },
  async run({ auth, propsValue: { prompt, image } }) {
    validate(prompt, image);
    if (auth.secret_text.startsWith("pr_")) return router(auth.secret_text, prompt, image);
    return request(auth.secret_text, "models/" + (image ? "p-image-edit" : "p-image") + "/run", {
      prompt,
      aspect_ratio: "16:9",
      images: image ? [image] : undefined,
    });
  },
});
const clip = createAction({
  name: "generate_video",
  displayName: "Generate Video",
  description: "PixelDojo only. Submit one paid 720p P-Video job. Optionally animate a first frame.",
  auth,
  props: {
    prompt,
    image,
    duration: Property.Number({ displayName: "Seconds (1–20)", required: true, defaultValue: 5 }),
  },
  async run({ auth, propsValue: { prompt, image, duration } }) {
    validate(prompt, image);
    if (!Number.isInteger(duration) || duration < 1 || duration > 20)
      throw new Error("Use 1–20 whole seconds.");
    if (auth.secret_text.startsWith("pr_")) throw Error("Video requires a PixelDojo connection");
    return request(auth.secret_text, "models/p-video/run", {
      prompt,
      image: image || undefined,
      duration,
      resolution: "720p",
      aspect_ratio: "16:9",
    });
  },
});
const status = createAction({
  name: "get_job",
  displayName: "Get Job",
  description: "Read a job status and its output URLs without generating again.",
  auth,
  props: { jobId: Property.ShortText({ displayName: "Job ID", required: true }) },
  async run({ auth, propsValue: { jobId } }) {
    if (auth.secret_text.startsWith("pr_")) {
      if (!jobId) throw Error("Enter a job ID");
      return router(auth.secret_text, undefined, undefined, jobId);
    }
    if (!/^job_[a-zA-Z0-9_-]+$/.test(jobId)) throw new Error("Invalid job ID");
    return request(auth.secret_text, "jobs/" + jobId);
  },
});
export const pixeldojo = createPiece({
  displayName: "PixelDojo and PixelRouter",
  description: "Generate images with either provider. Create videos with PixelDojo.",
  auth,
  minimumSupportedRelease: "0.96.2",
  logoUrl: "https://pixeldojo.ai/pdlogo.png",
  authors: ["blovett80"],
  actions: [still, clip, status],
  triggers: [],
});
