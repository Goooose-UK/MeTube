# MeTube

MeTube is a responsive, static video shelf. It reads YouTube links from `videos.txt` each time the page loads, shows video thumbnail cards, and opens an embedded player when a card is selected. It does not store the list in local storage. MeTube is an independent project and is not affiliated with YouTube.

## Add videos and channels

Edit `videos.txt` in the project root and add one YouTube URL per line. Standard watch links, `youtu.be` links, Shorts links, and canonical channel-ID URLs are supported. Blank lines and lines beginning with `#` are ignored. Invalid entries are skipped with a notice and duplicate links appear only once.

For video links, MeTube tries YouTube's public oEmbed endpoint to display the actual video title. If that request is unavailable (for example, due to browser cross-origin restrictions), it displays a fallback such as `Video 1`. No API key or backend is used. Video metadata is not saved locally.

For channel uploads, use the channel's canonical URL in the form `https://www.youtube.com/channel/UC…`. MeTube converts the channel ID's `UC…` prefix to YouTube's uploads playlist ID (`UU…`) and opens that uploads playlist in the embedded player. Handle links such as `youtube.com/@name` cannot be resolved into channel IDs by this static site without YouTube API/server access; those lines are called out with a notice. A channel playlist appears inside the player, not as individual MeTube video cards.

## Preview locally

Browsers may block fetching a text file from a `file://` page. Serve the project through a local web server (for example, `python3 -m http.server 8000`) and open `http://localhost:8000`.

## Publish with GitHub Pages

1. Push the files to the repository's default branch.
2. Open the repository's **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Choose the default branch and the `/(root)` folder, then save.
5. Wait for the Pages deployment and open the published URL.

All project asset and data references are relative, so the site works from a GitHub Pages repository subpath as well as a custom domain.
