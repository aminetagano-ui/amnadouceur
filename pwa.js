/* Amna Douceur · installation et mode hors connexion */
(function () {
  'use strict';
  var secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';

  /* 1. Service worker (mode hors connexion) */
  if ('serviceWorker' in navigator && secure) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  /* 2. Message simple quand la connexion tombe ou revient */
  function say(msg) {
    var box = document.getElementById('toasts'); if (!box) return;
    box.innerHTML = '';
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); }, 3200); setTimeout(function () { t.remove(); }, 3700);
  }
  window.addEventListener('offline', function () { say('Vous êtes hors connexion. L’application reste disponible.'); });
  window.addEventListener('online', function () { say('Connexion rétablie.'); });

  /* 3. Bouton « Installer l’application » */
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (standalone) return;
  var DISMISS = 'amna-install-dismissed';
  function dismissed() { try { return localStorage.getItem(DISMISS) === '1'; } catch (e) { return false; } }
  function remember() { try { localStorage.setItem(DISMISS, '1'); } catch (e) {} }

  var deferred = null;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;

  function bar(text, actionLabel, onAction) {
    if (document.getElementById('install-bar') || dismissed()) return;
    var el = document.createElement('div');
    el.id = 'install-bar'; el.className = 'install-bar'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Installer l’application');
    var p = document.createElement('p'); p.textContent = text; el.appendChild(p);
    var row = document.createElement('div'); row.className = 'install-actions';
    if (actionLabel) {
      var go = document.createElement('button'); go.type = 'button'; go.className = 'btn primary'; go.textContent = actionLabel;
      go.addEventListener('click', function () { onAction(); el.remove(); }); row.appendChild(go);
    }
    var no = document.createElement('button'); no.type = 'button'; no.className = 'link'; no.textContent = 'Plus tard';
    no.addEventListener('click', function () { remember(); el.remove(); }); row.appendChild(no);
    el.appendChild(row); document.body.appendChild(el);
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    setTimeout(function () {
      bar('Installez Amna Douceur sur votre téléphone pour y accéder en un geste, même sans connexion.', 'Installer', function () {
        if (!deferred) return; deferred.prompt();
        deferred.userChoice.then(function () { deferred = null; remember(); });
      });
    }, 8000);
  });
  window.addEventListener('appinstalled', function () { var b = document.getElementById('install-bar'); if (b) b.remove(); remember(); say('Application installée.'); });

  /* iPhone / iPad : pas de bouton automatique, on explique le geste */
  if (ios) {
    setTimeout(function () {
      bar('Pour installer l’application : touchez « Partager » puis « Sur l’écran d’accueil ».', null, null);
    }, 8000);
  }
})();
