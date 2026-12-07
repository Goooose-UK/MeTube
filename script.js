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
let previousTitle = document.title;

function videoIdFromUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    let candidate = '';

    if (host === 'youtu.be') {
      candidate = url.pathname.split('/').filter(Boolean)[0] || '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      if (url.pathname === '/watch') candidate = url.searchParams.get('v') || '';
      else if (['shorts', 'embed', 'live', 'v'].includes(parts[0])) candidate = parts[1] || '';
    }

    return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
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

function renderVideos() {
  const query = searchInput.value.trim().toLowerCase();
  const shown = videos.filter(video => {
    const matchesText = `${video.title} ${video.id}`.toLowerCase().includes(query);
    const matchesKind = activeFilter === 'all' || video.kind === activeFilter;
    return matchesText && matchesKind;
  });
  grid.replaceChildren();
  statusMessage.textContent = '';

  if (shown.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    if (videos.length === 0) {
      empty.innerHTML = '<strong>Your shelf is waiting for its first video.</strong><br>Add YouTube links to <code>videos.txt</code> in the project root, one link per line.';
    } else {
      empty.textContent = query ? 'No videos match your search. Try another title or video ID.' : 'No videos in this category yet. Try another filter.';
    }
    grid.append(empty);
    return;
  }
  shown.forEach(video => grid.append(createCard(video)));
}

function openVideo(video) {
  previousTitle = document.title;
  browseView.hidden = true;
  watchView.hidden = false;
  watchTitle.textContent = video.title;
  watchId.textContent = `Video ID: ${video.id}`;
  playerFrame.replaceChildren();
  const iframe = document.createElement('iframe');
  iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(video.id)}?autoplay=1&rel=0`;
  iframe.title = video.title;
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.setAttribute('allowfullscreen', '');
  playerFrame.append(iframe);
  document.title = `${video.title} — MeTube`;
  history.pushState({ videoId: video.id }, '', `#watch-${encodeURIComponent(video.id)}`);
  watchTitle.focus?.({ preventScroll: true });
  watchView.scrollIntoView({ block: 'start' });
}

function closeVideo(updateHistory = true) {
  if (watchView.hidden) return;
  watchView.hidden = true;
  browseView.hidden = false;
  playerFrame.replaceChildren();
  document.title = 'MeTube — your video shelf';
  if (updateHistory && location.hash.startsWith('#watch-')) history.back();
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
    if (video) openVideoFromHistory(video);
  } else closeVideo(false);
});
function openVideoFromHistory(video) {
  browseView.hidden = true;
  watchView.hidden = false;
  watchTitle.textContent = video.title;
  watchId.textContent = `Video ID: ${video.id}`;
  playerFrame.replaceChildren();
  const iframe = document.createElement('iframe');
  iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(video.id)}?rel=0`;
  iframe.title = video.title;
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.setAttribute('allowfullscreen', '');
  playerFrame.append(iframe);
  document.title = `${video.title} — MeTube`;
}
window.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (!watchView.hidden) closeVideo();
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
      const id = videoIdFromUrl(line);
      if (!id) { invalidCount += 1; return []; }
      if (seen.has(id)) return [];
      seen.add(id);
      const title = `Video ${seen.size}`;
      return [{ id, title, kind: /\/shorts\//i.test(line) ? 'shorts' : 'standard' }];
    });
    if (invalidCount > 0) statusMessage.textContent = `${invalidCount} invalid ${invalidCount === 1 ? 'link was' : 'links were'} skipped. Check that each entry in videos.txt is a valid YouTube URL.`;
    renderVideos();
    if (invalidCount > 0) statusMessage.textContent = `${invalidCount} invalid ${invalidCount === 1 ? 'link was' : 'links were'} skipped. Check that each entry in videos.txt is a valid YouTube URL.`;
  } catch (error) {
    console.error('MeTube could not load videos.txt:', error);
    statusMessage.textContent = 'Could not load videos.txt. The file must be served from a web server or GitHub Pages; browsers may block it when you open index.html directly as a local file.';
    grid.replaceChildren();
  }
}

loadVideos();
