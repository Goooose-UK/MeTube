# MeTube

MeTube is a responsive, static video shelf. It reads YouTube links from `videos.txt`, shows thumbnail cards for videos, and opens an embedded player when a card is selected. It can also show a channel's uploads through YouTube's playlist embed. MeTube is an independent project and is not affiliated with YouTube.

## Add videos and channels

Edit `videos.txt` in the project root. Add one YouTube URL per line. Standard watch links, `youtu.be` links, Shorts links, and channel URLs are supported. Blank lines and lines beginning with `#` are ignored. Invalid URLs are skipped and duplicates appear only once. Video titles default to `Video 1`, `Video 2`, and so on because no metadata API is used.

For a channel, use its channel-ID URL, for example `https://www.youtube.com/channel/UCxxxxxxxxxxxxxxxxxxxxxx`. MeTube converts the channel ID's `UC…` prefix to YouTube's uploads playlist ID (`UU…`) and opens that uploads playlist in the embedded player. This uses no API key or backend. Handle URLs such as `youtube.com/@name` do not expose the channel ID in the URL, so use the channel's canonical `/channel/UC…` URL instead. The playlist is rendered and updated by YouTube; videos are browsed in the embedded playlist player rather than expanded into individual MeTube cards.

## Preview locally

Browsers may block fetching a text file from a `file://` page. Serve the project through a local web server (for example, `python3 -m http.server 8000`) and open `http://localhost:8000`.

## Publish with GitHub Pages

1. Push the files to the repository's default branch.
2. Open the repository's **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Choose the default branch and the `/(root)` folder, then save.
5. Wait for the Pages deployment and open the published URL.

All project asset and data references are relative, so the site works from a GitHub Pages repository subpath as well as a custom domain.
