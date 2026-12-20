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

test("Router uses a pinned quote, never forwards the key to Dojo, and can resume",async t=>{
  const key="pr_test_"+"a".repeat(48);
  const calls=[];
  let cost=0;
  t.mock.method(global,"fetch",async(url,opts)=>{
    assert.ok(url.startsWith("https://pixelrouter.ai/v1/"));
    assert.equal(opts.headers.get("authorization"),"Bearer "+key);
    calls.push(url);
    if(url.endsWith("/quotes"))return Response.json({type:"image",sandbox:true,cost_usd:cost,model:"demo/demo"});
    if(opts.method==="POST"){
      assert.equal(JSON.parse(opts.body).model,"demo/demo");
      assert.ok(opts.headers.has("Idempotency-Key"));
    }
    return Response.json({sandbox:true,type:"image",id:"gen_123",output:"/media/test.jpg",status:"completed"});
  });
  const run=(name,propsValue)=>actions[name].run({auth:{secret_text:key},propsValue});
  assert.equal((await run("generate_image",{prompt:"cup"})).image,"https://pixelrouter.ai/media/test.jpg");
  await run("get_job",{jobId:"gen_123"});
  await assert.rejects(run("get_job",{jobId:"../x"}));
  await assert.rejects(run("generate_video",{prompt:"cup",duration:5}));
  assert.equal(calls.length,4);
  cost=0.26;
  await assert.rejects(run("generate_image",{prompt:"cup"}));
  assert.equal(calls.length,5);
});
