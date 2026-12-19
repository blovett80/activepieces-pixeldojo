# PixelDojo for Activepieces

Run `npm install && npm test` with Node 24, then `npm pack`. Install the tarball on an Activepieces instance supporting custom pieces. Connect a PixelDojo API key through the secret text field.

Generate or Edit Image and Generate Video each submit one paid 16:9 job. An optional HTTPS image selects editing or first-frame animation. The prompt and URL go to PixelDojo. Use Delay then Get Job with the original jobId until completed or failed. Limit the number of polls. Save the resulting image or video URL promptly. Disable automatic retries on submission actions to avoid duplicate charges.
