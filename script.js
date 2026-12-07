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

function parseYouTubeEntry(rawUrl, order) {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    const parts = url.pathname.split('/').filter(Boolean);
    const isYouTube = ['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com'].includes(host);

    // A channel ID can be converted to YouTube's uploads playlist ID (UC… -> UU…).
    // Playlist embeds then show that channel's uploads without an API key or backend.
    if (isYouTube && parts[0] === 'channel' && /^UC[a-zA-Z0-9_-]{22}$/.test(parts[1] || '')) {
      const channelId = parts[1];
      const label = parts[2] ? decodeURIComponent(parts[2]).replace(/[-_]+/g, ' ') : `Channel ${channelId}`;
      return { type: 'channel', channelId, playlistId: `UU${channelId.slice(2)}`, title: label, id: channelId, kind: 'channel' };
    }

    let candidate = '';
    if (host === 'youtu.be') {
      candidate = parts[0] || '';
    } else if (isYouTube) {
      if (url.pathname === '/watch') candidate = url.searchParams.get('v') || '';
      else if (['shorts', 'embed', 'live', 'v'].includes(parts[0])) candidate = parts[1] || '';
    }

    if (!/^[a-zA-Z0-9_-]{11}$/.test(candidate)) return null;
    return {
      type: 'video', id: candidate, title: `Video ${order}`,
      kind: /\/shorts\//i.test(url.pathname) ? 'shorts' : 'standard'
    };
  } catch {
    return null;
  }
}

function createCard(entry) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'video-card';
  card.setAttribute('aria-label', entry.type === 'channel' ? `Open uploads from ${entry.title}` : `Play ${entry.title}`);

  const thumbnail = document.createElement('div');
  thumbnail.className = 'thumbnail';
  if (entry.type === 'video') {
    const image = document.createElement('img');
    image.src = `https://i.ytimg.com/vi/${encodeURIComponent(entry.id)}/hqdefault.jpg`;
    image.alt = '';
    image.loading = 'lazy';
    image.addEventListener('error', () => {
      const fallback = document.createElement('div');
      fallback.className = 'thumbnail-fallback';
      fallback.textContent = 'VIDEO PREVIEW';
      image.replaceWith(fallback);
    }, { once: true });
    thumbnail.append(image);
  } else {
    const fallback = document.createElement('div');
    fallback.className = 'thumbnail-fallback';
    fallback.textContent = 'CHANNEL UPLOADS';
    thumbnail.append(fallback);
  }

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
  avatar.textContent = entry.type === 'channel' ? '↗' : 'M';
  const text = document.createElement('div');
  text.className = 'card-text';
  const title = document.createElement('p');
  title.className = 'card-title';
  title.textContent = entry.type === 'channel' ? `${entry.title} — all uploads` : entry.title;
  const meta = document.createElement('p');
  meta.className = 'card-meta';
  meta.textContent = entry.type === 'channel' ? 'Channel uploads' : `${entry.id} · ${entry.kind === 'shorts' ? 'Short' : 'Video'}`;
  text.append(title, meta);
  copy.append(avatar, text);
  card.append(thumbnail, copy);
  card.addEventListener('click', () => openEntry(entry));
  return card;
}

function renderVideos() {
  const query = searchInput.value.trim().toLowerCase();
  const shown = videos.filter(entry => {
    const searchable = `${entry.title} ${entry.id} ${entry.channelId || ''}`.toLowerCase();
    const matchesText = searchable.includes(query);
    const matchesKind = activeFilter === 'all' || entry.kind === activeFilter;
    return matchesText && matchesKind;
  });
  grid.replaceChildren();
  statusMessage.textContent = '';

  if (shown.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    if (videos.length === 0) {
      empty.innerHTML = '<strong>Your shelf is waiting for its first video.</strong><br>Add YouTube video links or channel links to <code>videos.txt</code> in the project root, one link per line.';
    } else {
      empty.textContent = query ? 'No videos match your search. Try another title or video ID.' : 'No videos in this category yet. Try another filter.';
    }
    grid.append(empty);
    return;
  }
  shown.forEach(entry => grid.append(createCard(entry)));
}

function openEntry(entry, fromHistory = false) {
  browseView.hidden = true;
  watchView.hidden = false;
  const isChannel = entry.type === 'channel';
  const title = isChannel ? `${entry.title} — all uploads` : entry.title;
  watchTitle.textContent = title;
  watchId.textContent = isChannel ? `Channel ID: ${entry.channelId} · Uploads playlist` : `Video ID: ${entry.id}`;
  playerFrame.replaceChildren();

  const iframe = document.createElement('iframe');
  iframe.src = isChannel
    ? `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(entry.playlistId)}`
    : `https://www.youtube.com/embed/${encodeURIComponent(entry.id)}?${fromHistory ? 'rel=0' : 'autoplay=1&rel=0'}`;
  iframe.title = isChannel ? `${entry.title} channel uploads` : entry.title;
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.setAttribute('allowfullscreen', '');
  playerFrame.append(iframe);
  document.title = `${title} — MeTube`;

  if (!fromHistory) history.pushState({ entryId: entry.id, type: entry.type }, '', `#watch-${encodeURIComponent(entry.id)}`);
  watchView.scrollIntoView({ block: 'start' });
}

function closeEntry(updateHistory = true) {
  if (watchView.hidden) return;
  watchView.hidden = true;
  browseView.hidden = false;
  playerFrame.replaceChildren();
  document.title = 'MeTube — your video shelf';
  if (updateHistory && location.hash.startsWith('#watch-')) history.back();
  document.querySelector('#page-title').focus?.({ preventScroll: true });
}

document.querySelector('#back-button').addEventListener('click', () => closeEntry());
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
  closeEntry();
  sideNav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));
window.addEventListener('popstate', () => {
  if (location.hash.startsWith('#watch-')) {
    const id = decodeURIComponent(location.hash.slice('#watch-'.length));
    const entry = videos.find(item => item.id === id);
    if (entry) openEntry(entry, true);
  } else closeEntry(false);
});
window.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (!watchView.hidden) closeEntry();
    else if (sideNav.classList.contains('open')) {
      sideNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.focus();
    }
  }
});

async function loadVideos() {
  try {
    const response = await fetch(new URL('./videos.txt', document.baseURI));
    if (!response.ok) throw new Error(`Could not load videos.txt (${response.status})`);
    const contents = await response.text();
    const lines = contents.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'));
    let invalidCount = 0;
    const seen = new Set();
    videos = lines.flatMap(line => {
      const entry = parseYouTubeEntry(line, seen.size + 1);
      if (!entry) { invalidCount += 1; return []; }
      const uniqueKey = `${entry.type}:${entry.id}`;
      if (seen.has(uniqueKey)) return [];
      seen.add(uniqueKey);
      return [entry];
    });
    renderVideos();
    if (invalidCount > 0) statusMessage.textContent = `${invalidCount} invalid ${invalidCount === 1 ? 'link was' : 'links were'} skipped. For channel uploads, use a channel URL in the format youtube.com/channel/UC… (channel ID links).`;
  } catch (error) {
    console.error('MeTube could not load videos.txt:', error);
    statusMessage.textContent = 'Could not load videos.txt. The file must be served from a web server or GitHub Pages; browsers may block it when you open index.html directly as a local file.';
    grid.replaceChildren();
  }
}

loadVideos();
