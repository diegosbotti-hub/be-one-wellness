/* BE ONE wellness. The HTML has no remote players. Enable a provider only
   after specific consent. Bump version when providers or purposes change. */
(() => {
  'use strict';
  const base = new URL('../', document.currentScript.src);
  const policy = new URL('privacy.html#cookie', base);
  const version = 'v1';
  const name = 'beone_consent';
  const videos = document.querySelectorAll('[data-be-video]');
  const cookiePage = !!document.querySelector('[data-be-policy]');
  let temporary = null;
  let channel;
  try { channel = new BroadcastChannel('beone-preferences-' + base.pathname); } catch { /* Optional. */ }

  function expiry(time) {
    const d = new Date(time);
    d.setUTCMonth(d.getUTCMonth() + 6);
    return d;
  }

  function read() {
    try {
      const pair = document.cookie.split(/;\s*/).find(item => item.startsWith(name + '='));
      if (!pair) return null;
      const [v, flag, stamp, extra] = pair.slice(name.length + 1).split('.');
      const time = Number(stamp) * 1000;
      if (v !== version || !['yes','no'].includes(flag) || extra !== undefined ||
          !(time > 0 && time <= Date.now() && expiry(time).getTime() > Date.now())) return null;
      return {youtube: flag === 'yes', time};
    } catch { return null; }
  }

  function write(choice) {
    const value = [version, choice.youtube ? 'yes' : 'no', choice.time / 1000].join('.');
    try {
      const secure = location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = name + '=' + value + '; Path=' + base.pathname +
        '; Expires=' + expiry(choice.time).toUTCString() + '; SameSite=Lax' + secure;
      const result = read();
      return result?.youtube === choice.youtube && result.time === choice.time;
    } catch { return false; }
  }

  const ui = document.createElement('div');
  ui.id = 'be-privacy';
  ui.innerHTML = `
    <div id="be-banner" role="region" aria-labelledby="be-summary" hidden>
      <button type="button" class="be-x" data-action="no" aria-label="Chiudi e continua solo con i cookie tecnici">×</button>
      <div>
        <strong id="be-summary">Cookie e privacy</strong>
        <p>Un cookie tecnico salva la scelta. Se accetti i video, YouTube (Google) può usare cookie e tecnologie simili. La X lascia attivi solo i cookie tecnici. <a class="be-info">Privacy e cookie</a></p>
      </div>
      <div class="be-buttons">
        <button type="button" data-action="no">Rifiuta tutti</button>
        <button type="button" data-action="settings" aria-haspopup="dialog">Personalizza</button>
        <button type="button" data-action="yes">Accetta tutti</button>
      </div>
    </div>
    <dialog id="be-dialog" aria-labelledby="be-title" aria-describedby="be-explain">
      <button type="button" class="be-x" data-action="close" aria-label="Chiudi le preferenze">×</button>
      <strong id="be-title">Preferenze cookie</strong>
      <p id="be-explain">Puoi cambiare idea da “Gestisci cookie” in fondo a ogni pagina.</p>
      <div class="be-option">
        <b>Cookie tecnici · sempre attivi</b>
        <p>Salviamo la scelta su questo browser per sei mesi. Prezzi e contatti sono disponibili anche se rifiuti i video.</p>
      </div>
      <div class="be-option">
        <label><input id="be-youtube" type="checkbox" aria-describedby="be-video-info" autocomplete="off"> Video YouTube · facoltativi</label>
        <p id="be-video-info">Se accetti, il lettore in modalità di privacy avanzata comunica a Google l’indirizzo IP e dati del browser. Google può usare cookie o memoria locale per la riproduzione, la sicurezza e le statistiche del video.</p>
      </div>
      <p id="be-status"></p>
      <a class="be-info">Leggi l’informativa privacy e cookie</a>
      <div class="be-buttons">
        <button type="button" data-action="no">Rifiuta tutti</button>
        <button type="button" data-action="yes">Accetta tutti</button>
        <button type="button" data-action="save">Salva la scelta</button>
      </div>
    </dialog>
    <div id="be-notice" role="status"></div>`;
  ui.querySelectorAll('.be-info').forEach(a => { a.href = policy.href; });
  document.body.prepend(ui);
  const banner = ui.querySelector('#be-banner');
  const dialog = ui.querySelector('#be-dialog');
  const checkbox = ui.querySelector('#be-youtube');
  const notice = ui.querySelector('#be-notice');
  let timer, expiryTimer;
  function notify(message) {
    clearTimeout(timer);
    notice.textContent = message;
    timer = setTimeout(() => { notice.textContent = ''; }, 3300);
  }
  function sizeBanner() {
    const height = banner.hidden ? 0 : banner.offsetHeight + 20;
    document.documentElement.style.setProperty('--be-space', height + 'px');
  }
  if ('ResizeObserver' in window) new ResizeObserver(sizeBanner).observe(banner);
  window.addEventListener('resize', sizeBanner);

  function setPlayers(enabled) {
    for (const video of videos) {
      let player = video.querySelector('iframe');
      if (!enabled) {
        player?.remove();
        video.firstElementChild.hidden = false;
      } else if (!player) {
        player = document.createElement('iframe');
        player.title = video.dataset.title;
        player.width = '560';
        player.height = '315';
        player.loading = 'lazy';
        player.referrerPolicy = 'strict-origin-when-cross-origin';
        player.allow = 'encrypted-media; picture-in-picture';
        player.allowFullscreen = true;
        player.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(video.dataset.beVideo);
        video.firstElementChild.hidden = true;
        video.append(player);
      }
    }
  }

  function sync() {
    const choice = temporary || read();
    banner.hidden = !!choice || cookiePage || dialog.open;
    sizeBanner();
    setPlayers(choice?.youtube === true);
    document.querySelectorAll('[data-be-state]').forEach(el => {
      el.textContent = choice?.youtube ? 'Video YouTube attivi' : 'Solo cookie tecnici';
    });
    clearTimeout(expiryTimer);
    if (choice && !temporary) {
      const wait = expiry(choice.time).getTime() - Date.now();
      expiryTimer = setTimeout(sync, Math.max(1000, Math.min(wait, 2147483647)));
    }
  }

  function settings() {
    const current = temporary || read();
    checkbox.checked = !!current?.youtube;
    ui.querySelector('#be-status').textContent = current
      ? (current.youtube ? 'Video consentiti' : 'Solo cookie tecnici') +
        (temporary ? ' · scelta temporanea' : ' · scelta del ' + new Date(current.time).toLocaleDateString('it-IT')) +
        '. La X mantiene la scelta.'
      : 'Se chiudi senza scegliere, restano attivi solo i cookie tecnici.';
    banner.hidden = true;
    sizeBanner();
    dialog.showModal();
  }
  function choose(youtube) {
    const choice = {youtube, time: Math.floor(Date.now()/1000)*1000};
    temporary = write(choice) ? null : choice;
    if (dialog.open) dialog.close();
    sync();
    if (!temporary) channel?.postMessage('refresh');
    notify(temporary ? 'Il browser non salva i cookie. La scelta vale solo per questa pagina.' :
      (youtube ? 'Video YouTube consentiti.' : 'Restano attivi solo i cookie tecnici.'));
  }
  function closeSettings() {
    if (!temporary && !read()) choose(false);
    else { dialog.close(); sync(); }
  }
  ui.addEventListener('click', event => {
    switch (event.target.dataset.action) {
      case 'yes': choose(true); break;
      case 'no': choose(false); break;
      case 'save': choose(checkbox.checked); break;
      case 'settings': settings(); break;
      case 'close': closeSettings(); break;
    }
  });
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeSettings(); });
  dialog.querySelector('.be-info').addEventListener('click', () => dialog.close());
  document.querySelectorAll('[data-be-settings]').forEach(link => {
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      settings();
    });
  });
  if (channel) channel.onmessage = () => {
    if (dialog.open) dialog.close();
    temporary = null;
    sync();
  };
  window.addEventListener('pageshow', sync);
  window.addEventListener('focus', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  sync();
})();
