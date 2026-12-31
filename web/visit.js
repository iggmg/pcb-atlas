'use strict';

// Classic script. One callback per dashboard tab, including reloads and back/forward restores.
var onDashboardAnniversary = (() => {
  const key = 'kontur-BN44-visit-v1';
  const duration = 300000;
  let elapsed = 0, since = null, timer, callback, away = false, done = false;

  function save(value) {
    try { window.sessionStorage.setItem(key, String(value)); }
    catch { /* The in-memory clock also works with storage disabled. */ }
  }

  function finish() {
    done = true;
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', sync);
    window.removeEventListener('pagehide', leave);
    window.removeEventListener('pageshow', enter);
    callback = null;
  }

  function pause() {
    clearTimeout(timer);
    if (since === null) return;
    elapsed = Math.min(duration, elapsed + performance.now() - since);
    since = null;
    save(elapsed);
  }

  function check() {
    if (done || away || document.visibilityState !== 'visible') return;
    const remaining = duration - elapsed - (performance.now() - since);
    if (remaining > 0) {
      timer = setTimeout(check, Math.ceil(remaining));
      return;
    }
    const focus = document.activeElement;
    if (document.querySelector('dialog[open]') || focus?.form || focus?.isContentEditable ||
        focus?.closest('form,input,textarea,select')) {
      // Also handles forms or dialogs removed by navigation without blur/close events.
      timer = setTimeout(check, 500);
      return;
    }
    const notify = callback;
    save('done');
    finish();
    notify();
  }

  function sync() {
    if (away || document.visibilityState !== 'visible') return pause();
    if (done || since !== null) return;
    // Another history entry in this tab may have advanced or finished the clock.
    try {
      const raw = window.sessionStorage.getItem(key);
      if (raw === 'done') return finish();
      const saved = Number(raw);
      if (saved >= 0 && saved <= duration) elapsed = Math.max(elapsed, saved);
    } catch { /* Keep this document's elapsed time. */ }
    since = performance.now();
    timer = setTimeout(check, Math.ceil(duration - elapsed));
  }

  function leave() { away = true; pause(); }
  function enter() { away = false; sync(); }

  return function onDashboardAnniversary(handler) {
    if (done || callback || typeof handler !== 'function') return;
    callback = handler;
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pagehide', leave);
    window.addEventListener('pageshow', enter);
    sync();
  };
})();
