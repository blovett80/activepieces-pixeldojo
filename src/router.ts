type Body = Record<string,unknown>;

export async function router(key:string, prompt?:string, image?:string, receipt?:string) {
  const sandbox = key.startsWith("pr_test_");
  if (!/^pr_(test_[a-f0-9]{48}|live_[a-f0-9]{64})$/.test(key)) throw Error("Invalid PixelRouter key");
  async function api(path:string, body?:Body) {
    const headers = new Headers({Authorization:"Bearer "+key, "Content-Type":"application/json"});
    if(path==="generations") headers.set("Idempotency-Key",crypto.randomUUID());
    const res = await fetch("https://pixelrouter.ai/v1/"+path,{
      headers, method:body?"POST":"GET",body:body?JSON.stringify(body):undefined,
      redirect:"error",signal:AbortSignal.timeout(60000)
    });
    if(!res.ok) throw Error("PixelRouter HTTP "+res.status+". Check account activity before retrying.");
    const row = await res.json();
    if(row.sandbox!==sandbox || row.type!=="image") throw Error("Unexpected response. Check account activity.");
    return row;
  }
  let row;
  if(receipt) {
    if(!/^[a-zA-Z0-9_-]{1,160}$/.test(receipt)) throw Error("Invalid job ID");
    row=await api("generations/"+receipt);
  } else {
    if(!prompt?.trim() || (image && sandbox)) throw Error("Enter a prompt. References require a live key.");
    const body={prompt,aspect_ratio:"16:9",model:"auto",type:"image",max_cost:0.25,
                reference_images:image?[image]:undefined};
    for(let i=0;i<2;i++){
      const q=await api("quotes",body);
      if(!/^[\w.-]+\/[\w.-]+$/.test(q.model) || (i && body.model!==q.model) ||
         !Number.isFinite(q.cost_usd) || q.cost_usd<0 || q.cost_usd>body.max_cost) throw Error("Invalid quote or price above limit");
      body.model=q.model;
      body.max_cost=q.cost_usd || 0.000001;
    }
    row=await api("generations",body);
  }
  if(typeof row.id!=="string" || !/^[a-zA-Z0-9_-]{1,160}$/.test(row.id) || (receipt && row.id!==receipt))
    throw Error("Unexpected job ID. Check account activity.");
  let output=row.status==="completed"?row.output:undefined;
  if(sandbox && typeof output==="string" && output.startsWith("/media/")) output="https://pixelrouter.ai"+output;
  if(output && (typeof output!=="string" || !/^https:\/\/[a-z0-9.-]+\//i.test(output) || (sandbox && !output.startsWith("https://pixelrouter.ai/media/"))))
    throw Error("Invalid result URL.");
  return {jobId:row.id,status:row.status,image:output,sandbox};
}
