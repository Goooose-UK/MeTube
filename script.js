'use strict';

const grid = document.querySelector('#video-grid');
const statusMessage = document.querySelector('#status-message');
const searchInput = document.querySelector('#search-input');
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const browseView = document.querySelector('#browse-view');
const watchView = document.querySelector('#watch-view');
const playerFrame = document.querySelector('#player-frame');
const watchTitle = document.querySelector('#watch-title');
const watchId = document.querySelector('#watch-id');
const menuToggle = document.querySelector('#menu-toggle');
const sideNav = document.querySelector('#side-nav');

let videos = [];
let activeFilter = 'all';
let invalidCount = 0;

function parseVideoUrl(line, order) {
  try {
    // Accept a URL, a URL without its scheme, or YouTube's copied iframe snippet.
    const iframeSrc = line.match(/<iframe\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
    const raw = iframeSrc || line;
    const normalized = /^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
    const url = new URL(normalized);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');

    if (!['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'youtu.be'].includes(host)) {
      return null;
    }

    const parts = url.pathname.split('/').filter(Boolean);
    let id = '';

    if (host === 'youtu.be') id = parts[0] || '';
    else if (url.pathname === '/watch') id = url.searchParams.get('v') || '';
    else if (['embed', 'shorts', 'live', 'v'].includes(parts[0])) id = parts[1] || '';

    // Only video IDs are accepted; channel and playlist URLs are not treated as videos.
    if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) return null;

    return {
      id,
      title: `Video ${order}`,
      kind: parts[0] === 'shorts' ? 'shorts' : 'standard'
    };
  } catch {
    return null;
  }
}

function createCard(video) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'video-card';
  card.setAttribute('aria-label', `Play ${video.title}`);

  const thumbnail = document.createElement('div');
  thumbnail.className = 'thumbnail';

  const image = document.createElement('img');
  image.src = `https://i.ytimg.com/vi/${encodeURIComponent(video.id)}/hqdefault.jpg`;
  image.alt = '';
  image.loading = 'lazy';
  image.addEventListener('error', () => {
    const fallback = document.createElement('div');
    fallback.className = 'thumbnail-fallback';
    fallback.textContent = 'VIDEO PREVIEW';
    image.replaceWith(fallback);
  }, { once: true });
  thumbnail.append(image);

  const playBadge = document.createElement('span');
  playBadge.className = 'thumbnail-play';
  playBadge.setAttribute('aria-hidden', 'true');
  playBadge.innerHTML = '<svg viewBox="0 0 24 24"><path d="m8 5 12 7-12 7z"/></svg>';
  thumbnail.append(playBadge);

  const copy = document.createElement('div');
  copy.className = 'card-copy';

  const avatar = document.createElement('span');
  avatar.className = 'card-avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = 'M';

  const text = document.createElement('div');
  text.className = 'card-text';

  const title = document.createElement('p');
  title.className = 'card-title';
  title.textContent = video.title;

  const meta = document.createElement('p');
  meta.className = 'card-meta';
  meta.textContent = `${video.id} · ${video.kind === 'shorts' ? 'Short' : 'Video'}`;

  text.append(title, meta);
  copy.append(avatar, text);
  card.append(thumbnail, copy);
  card.addEventListener('click', () => openVideo(video));

  return card;
}

function updateStatus() {
  statusMessage.textContent = invalidCount
    ? `${invalidCount} invalid or unsupported ${invalidCount === 1 ? 'entry was' : 'entries were'} skipped. Add individual YouTube video links (not channel or playlist links) to videos.txt.`
    : '';
}

function renderVideos() {
  const query = searchInput.value.trim().toLowerCase();

  const shown = videos.filter(video => {
    const matchesText = `${video.title} ${video.id}`.toLowerCase().includes(query);
    const matchesKind = activeFilter === 'all' || video.kind === activeFilter;
    return matchesText && matchesKind;
  });

  grid.replaceChildren();

  if (shown.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';

    if (videos.length === 0) {
      empty.innerHTML = '<strong>Your shelf is waiting for its first video.</strong><br>Add YouTube video links to <code>videos.txt</code> in the project root, one link per line.';
    } else {
      empty.textContent = query
        ? 'No videos match your search. Try another title or video ID.'
        : 'No videos in this category yet. Try another filter.';
    }

    grid.append(empty);
  } else {
    shown.forEach(video => grid.append(createCard(video)));
  }

  updateStatus();
}

function openVideo(video, fromHistory = false) {
  browseView.hidden = true;
  watchView.hidden = false;
  watchTitle.textContent = video.title;
  watchId.textContent = `Video ID: ${video.id}`;
  playerFrame.replaceChildren();

  const iframe = document.createElement('iframe');
  iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(video.id)}?${fromHistory ? 'rel=0' : 'autoplay=1&rel=0'}`;
  iframe.title = video.title;
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.setAttribute('allowfullscreen', '');
  playerFrame.append(iframe);

  document.title = `${video.title} — MeTube`;

  if (!fromHistory) {
    history.pushState({ videoId: video.id }, '', `#watch-${encodeURIComponent(video.id)}`);
  }

  watchView.scrollIntoView({ block: 'start' });
}

function closeVideo(updateHistory = true) {
  if (watchView.hidden) return;

  watchView.hidden = true;
  browseView.hidden = false;
  playerFrame.replaceChildren();
  document.title = 'MeTube — your video shelf';

  if (updateHistory && location.hash.startsWith('#watch-')) {
    history.back();
  }

  document.querySelector('#page-title').focus?.({ preventScroll: true });
}

document.querySelector('#back-button').addEventListener('click', () => closeVideo());

document.querySelector('#search-form').addEventListener('submit', event => {
  event.preventDefault();
  renderVideos();
});

searchInput.addEventListener('input', renderVideos);

filterButtons.forEach(button => button.addEventListener('click', () => {
  activeFilter = button.dataset.filter;

  filterButtons.forEach(item => {
    const selected = item === button;
    item.classList.toggle('selected', selected);
    item.setAttribute('aria-pressed', String(selected));
  });

  renderVideos();
}));

menuToggle.addEventListener('click', () => {
  const open = sideNav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
});

document.querySelectorAll('[data-home-link]').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  closeVideo();
  sideNav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));

window.addEventListener('popstate', () => {
  if (location.hash.startsWith('#watch-')) {
    const id = decodeURIComponent(location.hash.slice('#watch-'.length));
    const video = videos.find(item => item.id === id);
    if (video) openVideo(video, true);
  } else {
    closeVideo(false);
  }
});

window.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (!watchView.hidden) {
      closeVideo();
    } else if (sideNav.classList.contains('open')) {
      sideNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.focus();
    }
  }
});

async function loadVideoTitles() {
  await Promise.all(videos.map(async video => {
    try {
      const oEmbedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${video.id}`)}&format=json`;
      const response = await fetch(oEmbedUrl);

      if (!response.ok) return;

      const data = await response.json();
      if (typeof data.title === 'string' && data.title.trim()) {
        video.title = data.title.trim();
      }
    } catch {
      // Keep the Video N fallback if oEmbed is unavailable.
    }
  }));

  renderVideos();

  if (!watchView.hidden && location.hash.startsWith('#watch-')) {
    const id = decodeURIComponent(location.hash.slice('#watch-'.length));
    const current = videos.find(video => video.id === id);

    if (current) {
      watchTitle.textContent = current.title;
      document.title = `${current.title} — MeTube`;
    }
  }
}

async function loadVideos() {
  try {
    const url = new URL('./videos.txt', document.baseURI);
    url.searchParams.set('_', Date.now().toString());

    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Could not load videos.txt (${response.status})`);
    }

    const lines = (await response.text())
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => line && !line.startsWith('#'));

    const seen = new Set();
    invalidCount = 0;

    videos = lines.flatMap(line => {
      const video = parseVideoUrl(line, seen.size + 1);

      if (!video) {
        invalidCount += 1;
        return [];
      }

      if (seen.has(video.id)) return [];

      seen.add(video.id);
      return [video];
    });

    renderVideos();
    await loadVideoTitles();
  } catch (error) {
    console.error('MeTube could not load videos.txt:', error);
    statusMessage.textContent = 'Could not load videos.txt. The file must be served from a web server or GitHub Pages; browsers may block it when you open index.html directly as a local file.';
    grid.replaceChildren();
  }
}

// Show the full-screen GIF, then remove it after a random delay from 2 to 9 seconds.
const introOverlay = document.createElement('div');
introOverlay.className = 'intro-overlay';
introOverlay.setAttribute('aria-hidden', 'true');

const introGif = document.createElement('img');
introGif.src = './assets/Gif.gif';
introGif.alt = '';

introOverlay.append(introGif);
document.body.append(introOverlay);

const introDelay = Math.floor(Math.random() * 7000) + 2000;

window.setTimeout(() => {
  introOverlay.remove();
}, introDelay);

loadVideos();
