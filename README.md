# MeTube

MeTube is a responsive, static video shelf. It fetches `videos.txt` on each page load, shows cards for individual YouTube videos, and opens an embedded player when selected. It does not store video data locally and is not affiliated with YouTube.

## Add videos

Add one individual YouTube video URL per line in the root `videos.txt`. Standard watch links, `youtu.be` links, Shorts, live-video links, embed URLs, and copied YouTube iframe snippets are accepted. Blank lines and lines beginning with `#` are ignored. Invalid lines, channel links, and playlist links are skipped with a notice. Duplicate video IDs are shown only once.

MeTube tries YouTube's public oEmbed endpoint to display each video's title. If the request is unavailable due to network or browser cross-origin restrictions, the card uses a `Video 1`-style fallback. No API key, backend, or local storage is used.

## Preview locally

Browsers may block fetching a text file from a `file://` page. Serve the project through a local web server (for example, `python3 -m http.server 8000`) and open `http://localhost:8000`.

## Publish with GitHub Pages

1. Push the files to the repository's default branch.
2. Open the repository's **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Choose the default branch and the `/(root)` folder, then save.
5. Wait for the Pages deployment and open the published URL.

All project asset and data references are relative, so the site works from a GitHub Pages repository subpath as well as a custom domain.
