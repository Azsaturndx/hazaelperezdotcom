(function () {
  'use strict';
  const config = window.AuroraConfig, time = window.AuroraTime;
  const byId = id => document.getElementById(id);
  const waitingDeck = byId('hero-deck').innerHTML, waitingMessage = byId('hero-message').textContent;
  let lastPhase = '', lastAge = '', lastLetters = -1;
  const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function birthdayText(year) {
    const day = time.addMonths(time.birthParts(config), year * 12);
    return `${day.day} de ${months[day.month - 1]} de ${day.year}`;
  }
  /* Decorative 3D envelope; its seal carries the birthday number. */
  function envelope(number) {
    const scene = el('span', 'env-scene'), float = el('span', 'env-float'), tilt = el('span', 'env-tilt env');
    scene.setAttribute('aria-hidden', 'true');
    const paper = el('span', 'env-paper'), front = el('span', 'env-front'), flap = el('span', 'env-flap'), seal = el('span', 'env-seal');
    paper.append(el('span', 'env-greet', 'Mi Aurora:'), el('span', 'env-lines'));
    front.append(el('i'), el('b')); flap.append(el('i')); seal.append(el('b', '', number));
    tilt.append(el('span', 'env-back'), paper, front, flap, seal, el('span', 'env-sheen'));
    float.append(tilt); scene.append(float);
    return scene;
  }
  function render(now = Date.now()) {
    const state = time.stateAt(now, config);
    const phase = state.born ? (state.arrivalDay ? 'arrival' : 'born') : (state.arrivalDay ? 'today' : 'waiting');
    Object.entries(state.countdown).forEach(([unit, value]) => { byId(`count-${unit}`).textContent = String(value).padStart(unit === 'days' ? 3 : 2, '0'); });
    const text = time.ageText(state.age);
    if (lastAge !== text) { byId('age-value').textContent = text; lastAge = text; }
    if (phase !== lastPhase) {
      document.body.dataset.phase = phase;
      byId('countdown').hidden = state.born && !state.arrivalDay;
      byId('age-panel').hidden = !state.born;
      byId('today-message').hidden = !state.arrivalDay;
      byId('cartas').hidden = !state.born;
      byId('letters-nav').hidden = !state.born;
      byId('mission-phase').textContent = state.born ? 'BIENVENIDA A NUESTRO UNIVERSO' : 'EN CAMINO A NUESTROS BRAZOS';
      byId('clock-heading').textContent = state.born ? 'NUESTRO GRAN COMIENZO' : 'CUENTA REGRESIVA PARA CONOCERTE';
      byId('clock-context').hidden = state.born;
      if (state.born) {
        byId('hero-deck').replaceChildren(document.createTextNode('Nuestro universo '), Object.assign(document.createElement('em'), { textContent: 'ya tiene tu luz.' }));
        byId('hero-message').textContent = 'Teníamos el 11 de noviembre marcado en el calendario. Tú te nos adelantaste. El 7, a las 6:32 de la tarde, ya estabas aquí. Bienvenida, Aurora.';
      } else {
        byId('hero-deck').innerHTML = waitingDeck;
        byId('hero-message').textContent = waitingMessage;
      }
      byId('mission-status').textContent = state.born ? `Bienvenida, Aurora. Hoy tienes ${text}.` : 'Te estamos esperando, Aurora.';
      lastPhase = phase;
    }
    if (state.unlockedLetters !== lastLetters) {
      const list = byId('letter-list');
      const fragment = document.createDocumentFragment();
      for (let year = 1; year <= state.unlockedLetters; year++) {
        const li = document.createElement('li'), link = document.createElement('a');
        const number = String(year).padStart(2, '0');
        link.href = `/aurora/cartas/${number}/`;
        link.className = 'envelope-link';
        link.dataset.envelope = '';
        const caption = el('span', 'env-caption');
        caption.append(el('span', 'env-label', birthdayText(year)), el('strong', '', year === 1 ? 'Tu primera vuelta al sol' : `Para tus ${year} años`), el('span', 'env-action', 'Abrir y leer'));
        link.append(envelope(number), caption); li.append(link); fragment.append(li);
      }
      list.replaceChildren(fragment);
      list.hidden = state.unlockedLetters === 0;
      lastLetters = state.unlockedLetters;
    }
    return state;
  }
  try {
    const birth = time.instantFor(time.birthParts(config), config.timeZone);
    const date = byId('birth-date');
    date.dateTime = `${config.birthDate}T${config.birthTime}`;
    date.textContent = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: config.timeZone }).format(birth);
    byId('birth-time').textContent = `${config.birthTime} · ${config.timeZone === 'America/Mexico_City' ? 'CIUDAD DE MÉXICO' : config.timeZone}`;
    render();
    window.setInterval(() => { if (!document.hidden) render(); }, 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
    window.addEventListener('pageshow', () => render());
  } catch (_) {
    byId('countdown').hidden = true;
    byId('clock-error').hidden = false;
  }
  const dialog = byId('photo-dialog');
  if (dialog && typeof dialog.showModal === 'function') {
    document.querySelectorAll('[data-photo]').forEach(button => {
      button.addEventListener('click', () => {
        const image = button.querySelector('img');
        byId('photo-image').src = image.src; byId('photo-image').alt = image.alt;
        byId('photo-caption').textContent = button.closest('figure').querySelector('h3').textContent;
        dialog.showModal();
      });
    });
    byId('photo-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { byId('photo-image').removeAttribute('src'); });
  }
})();
