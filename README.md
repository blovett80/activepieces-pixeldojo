# PixelDojo and PixelRouter for Activepieces

[Download the custom piece](https://github.com/blovett80/activepieces-pixeldojo/releases/download/v1.1.0/pixeldojo-piece-pixeldojo-1.1.0.tgz) and install it on an Activepieces instance that supports custom pieces. For a source build, run `npm install && npm test && npm pack` on Node 24.

Create a secret connection for each provider you use. In **Generate or Edit Image**, choose the connection and enter a prompt. Each run submits one 16:9 job. Use a PixelRouter test key for sandbox samples. Live PixelRouter requests are capped at USD 0.25. PixelDojo uses P-Image credits. Including a public HTTPS source image with a live connection enables editing. The selected provider receives the prompt, ratio and optional image URL. Use only content you have permission to share.

Use a Delay step followed by **Get Job** with the original jobId and connection until completed or failed. Limit polls and save the output URL promptly. Re-running a submission can incur a new charge. Disable automatic retries on generation actions. **Generate Video** uses PixelDojo only.

Router submission and retrieval were exercised on the local sandbox. PixelDojo calls were tested using fixtures. This is an independent package.
