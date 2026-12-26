const API_URL =
  'https://free-games-notifier-api.martinponce.com.ar/api/games/current';

const languageToggle = document.getElementById('language-toggle');
const gamesGrid = document.getElementById('games-grid');
const gamesStatus = document.getElementById('games-status');
const embedLanguageToggle = document.getElementById('embed-language-toggle');

let currentLanguage = 'en';
let currentGames = [];

function setLanguage(language) {
  currentLanguage = language;

  document.documentElement.lang = language;

  document.querySelectorAll('[data-en][data-es]').forEach((element) => {
    element.textContent = element.dataset[language];
  });

  const toggleText = language === 'en' ? 'ES' : 'EN';

  languageToggle.textContent = toggleText;
  embedLanguageToggle.textContent = toggleText;

  const ariaLabel =
    language === 'en'
      ? 'Cambiar idioma a español'
      : 'Switch language to English';

  languageToggle.setAttribute('aria-label', ariaLabel);
  embedLanguageToggle.setAttribute('aria-label', ariaLabel);

  document.title =
    language === 'en'
      ? 'Free Games Notifier | Never miss a free game'
      : 'Free Games Notifier | No te pierdas ningún juego gratis';

  embedCode.value = getEmbedCode();
  renderGames();
}

languageToggle.addEventListener('click', () => {
  setLanguage(currentLanguage === 'en' ? 'es' : 'en');
});

embedLanguageToggle.addEventListener('click', () => {
  setLanguage(currentLanguage === 'en' ? 'es' : 'en');
});

document.getElementById('current-year').textContent = new Date().getFullYear();

function setGamesStatus(message, isError = false, showRetry = false) {
  gamesStatus.replaceChildren();
  gamesStatus.classList.toggle('error', isError);

  const text = document.createElement('p');
  text.textContent = message;
  gamesStatus.appendChild(text);

  if (showRetry) {
    const button = document.createElement('button');

    button.type = 'button';
    button.textContent = currentLanguage === 'en' ? 'Try again' : 'Reintentar';
    button.addEventListener('click', loadGames);

    gamesStatus.appendChild(button);
  }
}

function getGameImageUrl(game) {
  if (!game.imageUrl) {
    return null;
  }

  try {
    const imageUrl = new URL(game.imageUrl);

    if (imageUrl.protocol !== 'https:') {
      return null;
    }

    return `/api/image?url=${encodeURIComponent(imageUrl.href)}`;
  } catch {
    return null;
  }
}

function getGameDate(date) {
  if (!date) {
    return currentLanguage === 'en'
      ? 'End date unavailable'
      : 'Fecha de finalización no disponible';
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return currentLanguage === 'en'
      ? 'End date unavailable'
      : 'Fecha de finalización no disponible';
  }

  const locale = currentLanguage === 'en' ? 'en-US' : 'es-AR';

  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsedDate);
}

let toastTimeout;

function showToast(message) {
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toast-message');

  toastMessage.textContent = message;

  toast.classList.add('show');

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 2000);
}

function createGameCard(game) {
  const card = document.createElement('article');
  card.className = 'game-card';
  card.id = `game-${game.id}`;
  card.dataset.gameId = game.id;

  const imageContainer = document.createElement('div');
  imageContainer.className = 'game-image-container';

  const imageUrl = getGameImageUrl(game);

  if (imageUrl) {
    const image = document.createElement('img');

    image.className = 'game-image';
    image.src = imageUrl;
    image.alt = game.title;
    image.loading = 'lazy';
    image.decoding = 'async';

    image.addEventListener('error', () => {
      image.remove();
    });

    imageContainer.appendChild(image);
  }

  const platform = document.createElement('span');
  platform.className = 'game-platform';
  platform.textContent = game.source;

  imageContainer.appendChild(platform);

  if (game.isDlc) {
    const dlcBadge = document.createElement('span');

    dlcBadge.className = 'game-dlc-badge';
    dlcBadge.textContent = 'DLC';

    imageContainer.appendChild(dlcBadge);
  }

  const content = document.createElement('div');
  content.className = 'game-content';

  const title = document.createElement('h3');
  title.textContent = game.title;

  const expiration = document.createElement('p');
  expiration.className = 'game-expiration';
  expiration.dataset.endDate = game.endDate;

  expiration.textContent =
    `${currentLanguage === 'en' ? 'Available until' : 'Disponible hasta'}: ` +
    getGameDate(game.endDate);

  content.append(title, expiration);

  if (game.isDlc && game.baseGame && game.baseGameId) {
    const baseGame = document.createElement('p');
    baseGame.className = 'game-base-title';

    const label = document.createElement('span');
    label.textContent = currentLanguage === 'en' ? 'DLC for: ' : 'DLC para: ';

    const link = document.createElement('a');

    link.href = `https://store.steampowered.com/app/${encodeURIComponent(game.baseGameId)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = game.baseGame;

    baseGame.append(label, link);

    content.insertBefore(baseGame, expiration);
  }

  const actions = document.createElement('div');
  actions.className = 'game-actions';

  let gameUrl;

  try {
    gameUrl = new URL(game.url);

    if (gameUrl.protocol !== 'https:') {
      gameUrl = null;
    }
  } catch {
    gameUrl = null;
  }

  if (gameUrl) {
    const link = document.createElement('a');

    link.className = 'game-button';
    link.href = gameUrl.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    const linkText = document.createElement('span');
    linkText.textContent =
      currentLanguage === 'en' ? 'Get game' : 'Obtener juego';

    const icon = document.createElement('i');
    icon.className = 'fa-solid fa-arrow-up-right-from-square';
    icon.setAttribute('aria-hidden', 'true');

    link.append(linkText, icon);
    actions.appendChild(link);
  }

  const shareLink = document.createElement('button');

  shareLink.type = 'button';
  shareLink.className = 'game-share-button';
  shareLink.title = currentLanguage === 'en' ? 'Share game' : 'Compartir juego';

  shareLink.setAttribute(
    'aria-label',
    currentLanguage === 'en' ? 'Share game' : 'Compartir juego',
  );

  const shareIcon = document.createElement('i');
  shareIcon.className = 'fa-solid fa-share-nodes';
  shareIcon.setAttribute('aria-hidden', 'true');

  shareLink.appendChild(shareIcon);

  shareLink.addEventListener('click', async () => {
    const shareUrl = new URL(window.location.href);
    shareUrl.hash = card.id;

    try {
      await navigator.clipboard.writeText(shareUrl.href);

      showToast(currentLanguage === 'en' ? 'Link copied!' : '¡Link copiado!');
    } catch (error) {
      console.error('Unable to copy game link:', error);

      showToast(
        currentLanguage === 'en'
          ? 'Unable to copy link'
          : 'No se pudo copiar el enlace',
      );
    }
  });

  actions.appendChild(shareLink);

  content.appendChild(actions);

  card.append(imageContainer, content);

  return card;
}

function renderGames() {
  gamesGrid.replaceChildren();

  if (currentGames.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'games-empty';

    const icon = document.createElement('i');
    icon.className = 'fa-solid fa-gift';

    const title = document.createElement('h3');
    title.textContent =
      currentLanguage === 'en'
        ? 'No free games available right now'
        : 'No hay juegos gratis disponibles en este momento';

    const description = document.createElement('p');
    description.textContent =
      currentLanguage === 'en'
        ? 'Check back later for new offers.'
        : 'Volvé más tarde para descubrir nuevas promociones.';

    empty.append(icon, title, description);
    gamesGrid.appendChild(empty);

    return;
  }

  const fragment = document.createDocumentFragment();

  currentGames.forEach((game) => {
    fragment.appendChild(createGameCard(game));
  });

  gamesGrid.appendChild(fragment);

  // Navigate to the selected game when opening a direct link.
  if (window.location.hash) {
    let targetId;

    try {
      targetId = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }

    const target = document.getElementById(targetId);

    target?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  }
}

async function loadGames() {
  setGamesStatus(
    currentLanguage === 'en'
      ? 'Loading free games...'
      : 'Cargando juegos gratis...',
  );

  gamesGrid.replaceChildren();

  try {
    const response = await fetch(API_URL, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    const games = await response.json();

    if (!Array.isArray(games)) {
      throw new Error('Invalid API response');
    }

    currentGames = games.filter(
      (game) =>
        game &&
        typeof game.id === 'string' &&
        typeof game.title === 'string' &&
        typeof game.url === 'string' &&
        typeof game.source === 'string',
    );

    gamesStatus.replaceChildren();
    gamesStatus.classList.remove('error');

    renderGames();
    updateAllGameExpirations();
  } catch (error) {
    console.error('Unable to load free games:', error);

    currentGames = [];
    gamesGrid.replaceChildren();

    setGamesStatus(
      currentLanguage === 'en'
        ? 'Unable to load free games. Please try again later.'
        : 'No pudimos cargar los juegos gratis. Intentá nuevamente más tarde.',
      true,
      true,
    );
  }
}

function updateGameExpiration(element, endDate) {
  const expirationDate = new Date(endDate);
  const remainingMs = expirationDate.getTime() - Date.now();

  element.replaceChildren();
  element.classList.remove('urgent');

  if (Number.isNaN(expirationDate.getTime())) {
    element.textContent =
      currentLanguage === 'en'
        ? 'End date unavailable'
        : 'Fecha de finalización no disponible';

    return;
  }

  if (remainingMs > 0 && remainingMs < 60 * 60 * 1000) {
    element.classList.add('urgent');

    const minutes = Math.ceil(remainingMs / (60 * 1000));

    const icon = document.createElement('i');
    icon.className = 'fa-solid fa-clock';
    icon.setAttribute('aria-hidden', 'true');

    const message = document.createElement('span');

    if (currentLanguage === 'en') {
      message.textContent =
        minutes > 1
          ? `Last minutes! ${minutes} min left`
          : 'Last minute! Less than 1 min left';
    } else {
      message.textContent =
        minutes > 1
          ? `¡Últimos minutos! Quedan ${minutes} min`
          : '¡Último minuto! Menos de 1 min';
    }

    element.append(icon, message);

    return;
  }

  element.textContent =
    `${currentLanguage === 'en' ? 'Available until' : 'Disponible hasta'}: ` +
    getGameDate(endDate);
}

function updateAllGameExpirations() {
  const now = Date.now();

  const activeGames = currentGames.filter((game) => {
    if (!game.endDate) return true;

    const endDate = new Date(game.endDate).getTime();

    return !Number.isNaN(endDate) && endDate > now;
  });

  // Si venció algún juego, actualizamos el estado y renderizamos.
  if (activeGames.length !== currentGames.length) {
    currentGames = activeGames;
    renderGames();
  }

  // Actualizamos las fechas de expiración de las tarjetas restantes.
  document.querySelectorAll('.game-expiration').forEach((element) => {
    updateGameExpiration(element, element.dataset.endDate);
  });
}

const embedModal = document.getElementById('embed-modal');
const openEmbedModalButton = document.getElementById('open-embed-modal');
const closeEmbedModalButton = document.getElementById('close-embed-modal');
const embedCode = document.getElementById('embed-code');
const copyEmbedCodeButton = document.getElementById('copy-embed-code');
const embedCopyStatus = document.getElementById('embed-copy-status');

const EMBED_URL =
  'https://free-games-notifier.martinponce.com.ar/embed/free-games';

function getEmbedCode() {
  const languageParam = currentLanguage === 'es' ? '?lang=es' : '';
  const widgetUrl = `${EMBED_URL}${languageParam}`;

  return `<iframe
  src="${widgetUrl}"
  width="100%"
  height="520"
  style="border: none; border-radius: 12px;"
  title="Free Games Notifier - Free Games"
  loading="lazy"
></iframe>`;
}

openEmbedModalButton.addEventListener('click', () => {
  embedCode.value = getEmbedCode();
  embedCopyStatus.textContent = '';
  embedModal.showModal();
});

closeEmbedModalButton.addEventListener('click', () => {
  embedModal.close();
});

embedModal.addEventListener('click', (event) => {
  if (event.target === embedModal) {
    embedModal.close();
  }
});

copyEmbedCodeButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(embedCode.value);

    embedCopyStatus.textContent =
      currentLanguage === 'en'
        ? 'Code copied to clipboard!'
        : '¡Código copiado al portapapeles!';
  } catch (error) {
    console.error('Unable to copy embed code:', error);

    embedCode.select();

    embedCopyStatus.textContent =
      currentLanguage === 'en'
        ? 'Select and copy the code manually.'
        : 'Seleccioná y copiá el código manualmente.';
  }
});

document.getElementById('current-year').textContent = new Date().getFullYear();
loadGames();
setLanguage('en');

// Update expiration indicators every 30 seconds.
setInterval(updateAllGameExpirations, 30000);
