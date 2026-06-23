(function () {
  'use strict';

  var MOBILE_BP = 980;
  var debounceTimer;

  function isMobileViewport() {
    return window.innerWidth <= MOBILE_BP;
  }

  function updateScreenBlocks() {
    document.querySelectorAll('.r[data-screen-min], .r[data-screen-max]').forEach(function (rec) {
      var hidden = window.getComputedStyle(rec).display === 'none';
      rec.setAttribute('aria-hidden', hidden ? 'true' : 'false');
      rec.querySelectorAll('a, button, input, select, textarea, [tabindex]').forEach(function (el) {
        if (hidden) {
          if (!el.hasAttribute('data-mobile-fix-tabindex')) {
            el.setAttribute('data-mobile-fix-tabindex', el.getAttribute('tabindex') || '');
          }
          el.setAttribute('tabindex', '-1');
        } else if (el.hasAttribute('data-mobile-fix-tabindex')) {
          var prev = el.getAttribute('data-mobile-fix-tabindex');
          if (prev) el.setAttribute('tabindex', prev);
          else el.removeAttribute('tabindex');
          el.removeAttribute('data-mobile-fix-tabindex');
        }
      });
    });
  }

  function reinitT396() {
    document.querySelectorAll('[data-record-type="396"]').forEach(function (rec) {
      var id = rec.id && rec.id.replace(/^rec/, '');
      if (!id) return;
      if (typeof window.t396_init === 'function') {
        try {
          window.t396_init(id);
        } catch (e) {
          /* ignore per-block init errors */
        }
      }
      if (typeof window.t396_initialScale === 'function') {
        try {
          window.t396_initialScale(id);
        } catch (e) {
          /* ignore */
        }
      }
    });
  }

  function syncTildaMobileMode() {
    if (typeof window.t_menusub__isDesktopMode !== 'undefined') {
      window.t_menusub__isDesktopMode = !isMobileViewport();
    }
  }

  function onViewportChange() {
    syncTildaMobileMode();
    updateScreenBlocks();
    reinitT396();
    if (typeof window.t396_setOverflowToAllRecords === 'function') {
      window.t396_setOverflowToAllRecords();
    }
  }

  function debouncedChange() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(onViewportChange, 150);
  }

  function boot() {
    onViewportChange();
    window.addEventListener('resize', debouncedChange);
    window.addEventListener('orientationchange', debouncedChange);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* Re-run after Tilda lazy inits */
  window.addEventListener('load', function () {
    setTimeout(onViewportChange, 300);
  });
})();
