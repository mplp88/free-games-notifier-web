const API_URL =
  'https://free-games-notifier-api.martinponce.com.ar/api/games/current';

const gamesList = document.getElementById('games-list');
const gamesStatus = document.getElementById('games-status');

const params = new URLSearchParams(window.location.search);

const currentLanguage =
  params.get('lang') === 'es'
    ? 'es'
    : params.get('lang') === 'en'
      ? 'en'
      : navigator.language.toLowerCase().startsWith('es')
        ? 'es'
        : 'en';

let currentGames = [];

// --------------------------------------------------
// Translations
// --------------------------------------------------

function translate(en, es) {
  return currentLanguage === 'en' ? en : es;
}

function setLanguage() {
  document.documentElement.lang = currentLanguage;

  document.querySelectorAll('[data-en][data-es]').forEach((element) => {
    element.textContent = element.dataset[currentLanguage];
  });

  document.title = 'Free Games Notifier';
}

// --------------------------------------------------
// Status
// --------------------------------------------------

function setGamesStatus(message, isError = false, showRetry = false) {
  gamesStatus.replaceChildren();
  gamesStatus.classList.toggle('error', isError);

  const text = document.createElement('span');
  text.textContent = message;

  gamesStatus.appendChild(text);

  if (showRetry) {
    const button = document.createElement('button');

    button.type = 'button';
    button.textContent = translate('Try again', 'Reintentar');
    button.addEventListener('click', loadGames);

    gamesStatus.appendChild(button);
  }
}

// --------------------------------------------------
// Date and image helpers
// --------------------------------------------------

function getGameDate(date) {
  if (!date) {
    return translate(
      'End date unavailable',
      'Fecha de finalización no disponible',
    );
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return translate(
      'End date unavailable',
      'Fecha de finalización no disponible',
    );
  }

  return new Intl.DateTimeFormat(currentLanguage === 'en' ? 'en-US' : 'es-AR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsedDate);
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

// --------------------------------------------------
// Game card
// --------------------------------------------------

function createGameCard(game) {
  const card = document.createElement('article');
  card.className = 'game-card';

  // Image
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

  // Platform badge
  const platform = document.createElement('span');
  platform.className = 'game-platform';
  platform.textContent = game.source;

  imageContainer.appendChild(platform);

  // DLC badge
  if (game.isDlc) {
    const dlcBadge = document.createElement('span');

    dlcBadge.className = 'game-dlc-badge';
    dlcBadge.textContent = 'DLC';

    imageContainer.appendChild(dlcBadge);
  }

  // Content
  const content = document.createElement('div');
  content.className = 'game-content';

  const information = document.createElement('div');

  // Game title
  const title = document.createElement('h2');
  title.className = 'game-title';
  title.textContent = game.title;

  information.appendChild(title);

  // Base game reference (DLC only)
  if (game.isDlc && game.baseGame && game.baseGameId) {
    const baseGame = document.createElement('p');
    baseGame.className = 'game-base-title';

    const label = document.createElement('span');
    label.textContent = translate('DLC for: ', 'DLC para: ');

    const link = document.createElement('a');
    link.href = `https://store.steampowered.com/app/${encodeURIComponent(game.baseGameId)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = game.baseGame;

    baseGame.append(label, link);
    information.appendChild(baseGame);
  }

  // Expiration
  const expiration = document.createElement('div');
  expiration.className = 'game-expiration';
  expiration.dataset.endDate = game.endDate || '';

  // Game URL validation
  let gameUrl;

  try {
    gameUrl = new URL(game.url);

    if (gameUrl.protocol !== 'https:') {
      gameUrl = null;
    }
  } catch {
    gameUrl = null;
  }

  content.append(information, expiration);

  // Get game button
  if (gameUrl) {
    const link = document.createElement('a');

    link.className = 'game-button';
    link.href = gameUrl.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    const text = document.createElement('span');
    text.textContent = translate('Get game', 'Obtener juego');

    const icon = document.createElement('i');
    icon.className = 'fa-solid fa-arrow-up-right-from-square';
    icon.setAttribute('aria-hidden', 'true');

    link.append(text, icon);
    content.appendChild(link);
  }

  card.append(imageContainer, content);

  updateGameExpiration(expiration, game.endDate);

  return card;
}

// --------------------------------------------------
// Render games
// --------------------------------------------------

function renderGames() {
  gamesList.replaceChildren();

  if (currentGames.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'games-empty';

    const icon = document.createElement('i');
    icon.className = 'fa-solid fa-gift';
    icon.setAttribute('aria-hidden', 'true');

    const title = document.createElement('h2');
    title.textContent = translate(
      'No free games available right now',
      'No hay juegos gratis disponibles en este momento',
    );

    const description = document.createElement('p');
    description.textContent = translate(
      'Check back later for new offers.',
      'Volvé más tarde para descubrir nuevas promociones.',
    );

    empty.append(icon, title, description);
    gamesList.appendChild(empty);

    return;
  }

  const fragment = document.createDocumentFragment();

  currentGames.forEach((game) => {
    fragment.appendChild(createGameCard(game));
  });

  gamesList.appendChild(fragment);
}

// --------------------------------------------------
// Expiration
// --------------------------------------------------

function updateGameExpiration(element, endDate) {
  element.replaceChildren();
  element.classList.remove('urgent');

  if (!endDate) {
    element.textContent = translate(
      'End date unavailable',
      'Fecha de finalización no disponible',
    );

    return;
  }

  const expirationDate = new Date(endDate);
  const remainingMs = expirationDate.getTime() - Date.now();

  if (Number.isNaN(expirationDate.getTime())) {
    element.textContent = translate(
      'End date unavailable',
      'Fecha de finalización no disponible',
    );

    return;
  }

  if (remainingMs > 0 && remainingMs < 60 * 60 * 1000) {
    element.classList.add('urgent');

    const minutes = Math.ceil(remainingMs / (60 * 1000));

    const icon = document.createElement('i');
    icon.className = 'fa-solid fa-clock';
    icon.setAttribute('aria-hidden', 'true');

    const message = document.createElement('span');

    message.textContent =
      currentLanguage === 'en'
        ? minutes > 1
          ? `Last minutes! ${minutes} min left`
          : 'Last minute! Less than 1 min left'
        : minutes > 1
          ? `¡Últimos minutos! Quedan ${minutes} min`
          : '¡Último minuto! Menos de 1 min';

    element.append(icon, message);

    return;
  }

  element.textContent =
    `${translate('Available until', 'Disponible hasta')}: ` +
    getGameDate(endDate);
}

function updateAllGameExpirations() {
  const now = Date.now();

  const activeGames = currentGames.filter((game) => {
    if (!game.endDate) return true;

    const endDate = new Date(game.endDate).getTime();

    return !Number.isNaN(endDate) && endDate > now;
  });

  // Remove expired games and render again if necessary.
  if (activeGames.length !== currentGames.length) {
    currentGames = activeGames;
    renderGames();
  }

  // Update expiration labels.
  document.querySelectorAll('.game-expiration').forEach((element) => {
    updateGameExpiration(element, element.dataset.endDate);
  });
}

// --------------------------------------------------
// Load games
// --------------------------------------------------

async function loadGames() {
  setGamesStatus(
    translate('Loading free games...', 'Cargando juegos gratis...'),
  );

  gamesList.replaceChildren();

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

    // Remove already expired games.
    currentGames = currentGames.filter((game) => {
      if (!game.endDate) {
        return true;
      }

      const endDate = new Date(game.endDate).getTime();

      return Number.isNaN(endDate) || endDate > Date.now();
    });

    gamesStatus.replaceChildren();
    gamesStatus.classList.remove('error');

    renderGames();
  } catch (error) {
    console.error('Unable to load free games:', error);

    currentGames = [];
    gamesList.replaceChildren();

    setGamesStatus(
      translate(
        'Unable to load free games.',
        'No pudimos cargar los juegos gratis.',
      ),
      true,
      true,
    );
  }
}

// --------------------------------------------------
// Initialization
// --------------------------------------------------

setLanguage();
loadGames();

setInterval(updateAllGameExpirations, 30000);
