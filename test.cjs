const { test } = require("node:test"),
  assert = require("node:assert/strict");
const actions = require("./dist").pixeldojo.actions();
test("submit once, retrieve separately and reject invalid jobs before charging", async (t) => {
  const calls = [];
  t.mock.method(global, "fetch", async (url, opts) => {
    calls.push([url, opts.method, JSON.parse(opts.body || "{}")]);
    return Response.json({ jobId: "job_123", status: "pending" });
  });
  const run = (name, propsValue) =>
    actions[name].run({ auth: { secret_text: "fixture" }, propsValue });
  for (const image of [undefined, "https://example.org/ref.jpg"]) {
    await run("generate_image", { prompt: "boat", image });
    await run("generate_video", { prompt: "boat", image, duration: 3 });
  }
  await run("get_job", { jobId: "job_123" });
  await assert.rejects(run("get_job", { jobId: "../bad" }));
  await assert.rejects(run("generate_video", { prompt: "boat", duration: 0 }));
  assert.deepEqual(
    calls.map((x) => x[1]),
    ["POST", "POST", "POST", "POST", "GET"],
  );
  assert.match(calls[2][0], /p-image-edit/);
  assert.deepEqual(calls[2][2].images, ["https://example.org/ref.jpg"]);
  assert.equal(calls[3][2].image, "https://example.org/ref.jpg");
});
