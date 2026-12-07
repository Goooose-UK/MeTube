# MeTube

MeTube is a small, responsive, static video shelf. It reads a list of YouTube links from `videos.txt`, shows thumbnail cards, and opens an embedded player when a card is selected. It is an independent project and is not affiliated with YouTube.

## Add videos

Edit `videos.txt` in the project root and add one YouTube URL per line. Standard watch links, `youtu.be` links, and Shorts links are supported. Blank lines and lines beginning with `#` are ignored. Invalid URLs are skipped with a helpful notice; duplicate video IDs appear only once. Titles default to `Video 1`, `Video 2`, and so on because no metadata API is used.

## Preview locally

Because browsers may block fetching a text file from a `file://` page, serve the project through a local web server (for example, `python3 -m http.server 8000`) and open `http://localhost:8000`.

## Publish with GitHub Pages

1. Push the files to the repository's default branch.
2. Open the repository's **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Choose the default branch and the `/(root)` folder, then save.
5. Wait for the Pages deployment and open the published URL.

All project asset and data references are relative, so the site works from a GitHub Pages repository subpath as well as a custom domain.
