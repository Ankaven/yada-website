/* YADA Oral Care — site behaviour. Vanilla JS, no dependencies. */
(function () {
  'use strict';

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector('[data-nav-toggle]');
  var nav = document.getElementById('primary-nav');

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a') && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  /* ---------- Footer product categories (mobile accordion) ---------- */
  document.querySelectorAll('.footer-cat__toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
  });

  /* ---------- Google Map (loaded on demand, never before consent) ---------- */
  var mapBox = document.querySelector('[data-map]');
  var loadMap = function () {
    if (!mapBox || mapBox.getAttribute('data-loaded') === '1') return;
    var iframe = document.createElement('iframe');
    iframe.title = 'Map showing the location of YADA Oral Care at Fuhai Industrial Park, Fuyong, Shenzhen';
    iframe.src = mapBox.getAttribute('data-map-src');
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    iframe.setAttribute('allowfullscreen', '');
    mapBox.innerHTML = '';
    mapBox.appendChild(iframe);
    mapBox.setAttribute('data-loaded', '1');
  };

  if (mapBox) {
    var loadBtn = mapBox.querySelector('[data-map-load]');
    if (loadBtn) {
      loadBtn.addEventListener('click', loadMap);
    }
    if (readChoice() === 'accepted') {
      loadMap();
    }
  }

  /* ---------- Cookie notice ---------- */
  var KEY = 'yada_cookie_choice';
  var banner = document.querySelector('[data-cookie]');

  function readChoice() {
    try { return window.localStorage.getItem(KEY); } catch (err) { return null; }
  }
  function saveChoice(value) {
    try { window.localStorage.setItem(KEY, value); } catch (err) { /* private mode */ }
  }

  if (banner) {
    if (!readChoice()) {
      banner.classList.add('is-visible');
    }
    banner.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cookie-choice]');
      if (!btn) return;
      var choice = btn.getAttribute('data-cookie-choice');
      saveChoice(choice);
      banner.classList.remove('is-visible');
      if (choice === 'accepted') {
        loadMap();
      }
    });
  }

  /* ---------- Enquiry form (static site: composes an email) ---------- */
  var form = document.querySelector('[data-enquiry-form]');
  if (form) {
    var status = form.querySelector('[data-form-status]');

    var setError = function (field, message) {
      var wrap = field.closest('.field');
      var err = wrap ? wrap.querySelector('.err') : null;
      if (err) err.textContent = message || '';
      if (message) {
        field.setAttribute('aria-invalid', 'true');
      } else {
        field.removeAttribute('aria-invalid');
      }
    };

    var validators = {
      name: function (v) { return v.trim().length >= 2 ? '' : 'Please enter your name.'; },
      email: function (v) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Please enter a valid business email address.';
      },
      company: function (v) { return v.trim().length >= 2 ? '' : 'Please enter your company name.'; },
      message: function (v) { return v.trim().length >= 10 ? '' : 'Please add a few details (at least 10 characters).'; }
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstInvalid = null;

      Object.keys(validators).forEach(function (name) {
        var field = form.elements[name];
        if (!field) return;
        var msg = validators[name](field.value || '');
        setError(field, msg);
        if (msg && !firstInvalid) firstInvalid = field;
      });

      if (firstInvalid) {
        if (status) {
          status.className = 'form-status is-err';
          status.textContent = 'Please check the highlighted fields and try again.';
        }
        firstInvalid.focus();
        return;
      }

      var get = function (n) { return (form.elements[n] && form.elements[n].value || '').trim(); };

      // Build the mailto: fallback first — used when the API is unreachable.
      var lines = [
        'Name: ' + get('name'),
        'Company: ' + get('company'),
        'Email: ' + get('email'),
        'Country / Market: ' + (get('country') || '-'),
        'Product interest: ' + (get('product') || '-'),
        'Estimated order volume: ' + (get('volume') || '-'),
        '',
        'Enquiry:',
        get('message')
      ];
      var subject = 'Enquiry from ' + (get('company') || get('name')) + ' — YADA Oral Care';
      var href = 'mailto:wendy@jyyada.com?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(lines.join('\r\n'));

      var payload = {
        name: get('name'),
        company: get('company'),
        email: get('email'),
        country: get('country'),
        product: get('product'),
        volume: get('volume'),
        message: get('message'),
        website: get('website') // honeypot, must stay empty
      };

      var submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      if (status) {
        status.className = 'form-status';
        status.textContent = 'Sending your enquiry…';
      }

      fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (data) {
          if (data && data.ok) {
            if (status) {
              status.className = 'form-status is-ok';
              status.textContent = 'Thank you — your enquiry has been sent. We usually reply within one business day.';
            }
            // Conversion tracking: dataLayer event for GTM/Ads, plus the
            // GA4 "generate_lead" event — fires only on a real success.
            try {
              window.dataLayer = window.dataLayer || [];
              window.dataLayer.push({
                event: 'lead_submitted',
                form_name: 'enquiry',
                product: payload.product || 'unspecified'
              });
            } catch (e) {}
            if (typeof window.gtag === 'function') {
              window.gtag('event', 'generate_lead', {
                event_category: 'enquiry',
                event_label: payload.product || 'unspecified',
                value: 50,
                currency: 'USD'
              });
            }
            form.reset();
          } else {
            throw new Error('api');
          }
        })
        .catch(function () {
          // API unreachable or provider error — fall back to the mail client.
          if (status) {
            status.className = 'form-status is-ok';
            status.textContent = 'Your email client is opening with the enquiry pre-filled. If nothing happens, please email wendy@jyyada.com directly.';
          }
          window.location.href = href;
          form.reset();
        })
        .finally(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  }

  /* ---------- Footer year ---------- */
  var yearEl = document.querySelector('[data-year]');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* ---------- Language switcher ---------- */
  document.querySelectorAll('.lang-switch').forEach(function (box) {
    var toggle = box.querySelector('.lang-switch__toggle');
    var menu = box.querySelector('.lang-switch__menu');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = menu.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    document.addEventListener('click', function () {
      menu.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        menu.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  });

  /* ---------- Product category filter (products index) ---------- */
  var catNav = document.querySelector('[data-product-cats]');
  if (catNav) {
    var catLinks = Array.prototype.slice.call(catNav.querySelectorAll('[data-cat]'));
    var catBlocks = Array.prototype.slice.call(document.querySelectorAll('.product-category'));
    var catList = document.querySelector('[data-product-list]');
    var activeCat = 'all';

    if (!catBlocks.length) return;

    var applyCat = function (key, updateHash) {
      activeCat = key || 'all';
      catLinks.forEach(function (a) {
        var on = a.getAttribute('data-cat') === activeCat;
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        a.classList.toggle('is-active', on);
      });
      // 1) show/hide blocks: only the active category stays in the flow.
      var shown = 0;
      catBlocks.forEach(function (b) {
        var on = activeCat === 'all' || b.getAttribute('data-cat') === activeCat;
        if (on) { b.removeAttribute('hidden'); shown += 1; } else { b.setAttribute('hidden', ''); }
      });
      // Nothing to show (unknown / removed category) -> fall back to all so the
      // page never ends up blank.
      if (!shown) { activeCat = 'all'; catLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('data-cat') === 'all'); }); catBlocks.forEach(function (b) { b.removeAttribute('hidden'); }); }
      try {
        if (updateHash && window.history && window.history.replaceState) {
          var clean = activeCat === 'all' ? window.location.pathname + window.location.search : '#' + activeCat;
          window.history.replaceState(null, '', clean);
        }
      } catch (e) { /* file:// or sandboxed */ }
    };

    catNav.addEventListener('click', function (e) {
      var a = e.target.closest('[data-cat]');
      if (!a) return;
      e.preventDefault();
      applyCat(a.getAttribute('data-cat'), true);
      // Bring the filtered list (chip row + category heading) into view.
      // Jump instantly: a smooth scroll across a list that just collapsed to
      // a fraction of its height gets clamped and reads as a jitter.
      if (catList) {
        var top = catList.getBoundingClientRect().top + window.pageYOffset - 90;
        window.scrollTo(0, Math.max(0, top));
      }
    });

    // Deep link: /products#cat-whitening (or #cat-gloss) opens that category.
    // Slice by key: "#cat-floss" -> the block with data-cat="cat-floss", or a
    // product grid left over after a hash-based scroll. Unknown hashes are
    // ignored so the list is never collapsed.
    window.__yadaCat = { value: function () { return activeCat; } };
    var hash = (window.location.hash || '').replace(/^#/, '');
    if (hash) {
      var targetBlock = catBlocks.filter(function (b) {
        return b.id === hash || b.getAttribute('data-cat') === hash || b.querySelector('#' + hash.replace(/[^A-Za-z0-9_-]/g, '')) !== null;
      })[0];
      if (targetBlock) {
        applyCat(targetBlock.getAttribute('data-cat'), false);
        var t = targetBlock.getBoundingClientRect().top + window.pageYOffset - 96;
        window.scrollTo(0, Math.max(0, t));
      }
    }
    // Header "Products" link on this page: back to the full list.
    var herePath = window.location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
    document.querySelectorAll('.nav a, .footer-more, .footer-products a, .brand').forEach(function (a) {
      var u;
      try { u = new URL(a.href, window.location.href); } catch (err) { return; }
      var p = u.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
      if (u.origin !== window.location.origin || p !== herePath) return;
      a.addEventListener('click', function (e) {
        if (activeCat === 'all') return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
        e.preventDefault();
        applyCat('all', true);
        var top = catList ? catList.getBoundingClientRect().top + window.pageYOffset - 90 : 0;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      });
    });
  }

  /* ---------- Back to top ---------- */
  var topBtn = document.querySelector('[data-back-to-top]');
  if (topBtn) {
    topBtn.addEventListener('click', function () {
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
      var h1 = document.querySelector('main h1');
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    });
  }

  /* ---------- Share toolbar ---------- */
  var shareToggle = document.querySelector('[data-share-toggle]');
  var sharePanel = document.querySelector('[data-floating-share]');
  if (shareToggle && sharePanel) {
    var copied = sharePanel.querySelector('[data-share-copied]');
    // UI strings per language. The build writes the same sentences as
    // window.yadaShareText (translated from the dictionaries); the table
    // below is the fallback if that object is missing.
    var LABELS = {
      copy: 'Copy link', copied: 'Link copied!', copyFail: 'Copy failed — long-press the link to copy it.',
      emailSubject: 'YADA Oral Care', title: 'Share this page', close: 'Close', top: 'Back to top'
    };
    var T = {
      en: LABELS,
      de: { copy: 'Link kopieren', copied: 'Link kopiert!', copyFail: 'Kopieren fehlgeschlagen — Link gedrückt halten und manuell kopieren.', emailSubject: 'YADA Oral Care', title: 'Diese Seite teilen', close: 'Schließen', top: 'Nach oben' },
      fr: { copy: 'Copier le lien', copied: 'Lien copié !', copyFail: 'Copie impossible — appuyez longuement sur le lien pour le copier.', emailSubject: 'YADA Oral Care', title: 'Partager cette page', close: 'Fermer', top: 'Retour en haut' },
      es: { copy: 'Copiar enlace', copied: '¡Enlace copiado!', copyFail: 'No se pudo copiar: mantén pulsado el enlace para copiarlo.', emailSubject: 'YADA Oral Care', title: 'Compartir esta página', close: 'Cerrar', top: 'Volver arriba' },
      ru: { copy: 'Скопировать ссылку', copied: 'Ссылка скопирована!', copyFail: 'Не удалось скопировать — удерживайте ссылку, чтобы скопировать её.', emailSubject: 'YADA Oral Care', title: 'Поделиться страницей', close: 'Закрыть', top: 'Наверх' },
      it: { copy: 'Copia link', copied: 'Link copiato!', copyFail: 'Copia non riuscita: tieni premuto il link per copiarlo.', emailSubject: 'YADA Oral Care', title: 'Condividi questa pagina', close: 'Chiudi', top: 'Torna su' },
      ja: { copy: 'リンクをコピー', copied: 'リンクをコピーしました！', copyFail: 'コピーできませんでした。リンクを長押ししてコピーしてください。', emailSubject: 'YADA Oral Care', title: 'このページをシェア', close: '閉じる', top: 'ページの先頭へ' },
      ko: { copy: '링크 복사', copied: '링크가 복사되었습니다!', copyFail: '복사하지 못했습니다. 링크를 길게 눌러 복사하세요.', emailSubject: 'YADA Oral Care', title: '이 페이지 공유', close: '닫기', top: '맨 위로' },
      ar: { copy: 'نسخ الرابط', copied: 'تم نسخ الرابط!', copyFail: 'تعذّر النسخ — اضغط مطولاً على الرابط لنسخه.', emailSubject: 'YADA Oral Care', title: 'شارك هذه الصفحة', close: 'إغلاق', top: 'العودة إلى الأعلى' },
      th: { copy: 'คัดลอกลิงก์', copied: 'คัดลอกลิงก์แล้ว!', copyFail: 'คัดลอกไม่สำเร็จ — กดค้างที่ลิงก์เพื่อคัดลอก', emailSubject: 'YADA Oral Care', title: 'แชร์หน้านี้', close: 'ปิด', top: 'กลับขึ้นด้านบน' }
    };
    var langCode = (document.documentElement.getAttribute('lang') || 'en').split('-')[0];
    var tr = T[langCode] || T.en;
    try { if (window.yadaShareText) Object.keys(window.yadaShareText).forEach(function (k) { if (window.yadaShareText[k]) tr[k] = window.yadaShareText[k]; }); } catch (e) {}
    LABELS = tr;

    // Visible labels: the shared markup carries English text, translate it
    // here so a /de/ page never shows an English tooltip.
    var titleEl = sharePanel.querySelector('[data-share-title]');
    if (titleEl) titleEl.textContent = LABELS.title;
    sharePanel.setAttribute('aria-label', LABELS.title);
    var copyLabel = sharePanel.querySelector('[data-share="copy"] span');
    if (copyLabel) copyLabel.textContent = LABELS.copy;
    var shareBtn = document.querySelector('[data-share-toggle]');
    if (shareBtn) { shareBtn.setAttribute('aria-label', LABELS.title); shareBtn.setAttribute('title', LABELS.title); }
    var topEl = document.querySelector('[data-back-to-top]');
    if (topEl) { topEl.setAttribute('aria-label', LABELS.top); topEl.setAttribute('title', LABELS.top); }

    var pageUrl = function () {
      try { return window.location.href.split('#')[0]; } catch (e) { return window.location.href; }
    };
    var pageTitle = document.title || 'YADA Oral Care';

    var linkFor = function (kind, url, title) {
      var u = encodeURIComponent(url);
      var t = encodeURIComponent(title);
      switch (kind) {
        case 'whatsapp': return 'https://wa.me/?text=' + t + '%20' + u;
        case 'facebook': return 'https://www.facebook.com/sharer/sharer.php?u=' + u;
        case 'x': return 'https://twitter.com/intent/tweet?text=' + t + '&url=' + u;
        case 'linkedin': return 'https://www.linkedin.com/sharing/share-offsite/?url=' + u;
        case 'telegram': return 'https://t.me/share/url?url=' + u + '&text=' + t;
        case 'pinterest': return 'https://www.pinterest.com/pin/create/button/?url=' + u + '&description=' + t;
        case 'reddit': return 'https://www.reddit.com/submit?url=' + u + '&title=' + t;
        case 'vk': return 'https://vk.com/share.php?url=' + u + '&title=' + t;
        case 'line': return 'https://social-plugins.line.me/lineit/share?url=' + u + '&text=' + t;
        case 'zhihu': return 'https://share.zhihu.com/share?url=' + u + '&title=' + t;
        case 'email': return 'mailto:?subject=' + encodeURIComponent(LABELS.emailSubject + ' — ' + title) + '&body=' + encodeURIComponent(title + '\n' + url);
        default: return '';
      }
    };

    var fillLinks = function () {
      var url = pageUrl();
      sharePanel.querySelectorAll('[data-share]').forEach(function (a) {
        var kind = a.getAttribute('data-share');
        if (kind === 'copy') return;
        a.setAttribute('href', linkFor(kind, url, pageTitle));
      });
    };

    var closePanel = function (refocus) {
      sharePanel.setAttribute('hidden', '');
      shareToggle.setAttribute('aria-expanded', 'false');
      if (refocus && shareToggle.focus) shareToggle.focus();
    };
    var openPanel = function () {
      fillLinks();
      sharePanel.removeAttribute('hidden');
      shareToggle.setAttribute('aria-expanded', 'true');
      var first = sharePanel.querySelector('[data-share]');
      if (first && first.focus) first.focus();
    };

    shareToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      if (sharePanel.hasAttribute('hidden')) openPanel(); else closePanel(false);
    });

    document.addEventListener('click', function (e) {
      if (sharePanel.hasAttribute('hidden')) return;
      if (sharePanel.contains(e.target) || shareToggle.contains(e.target)) return;
      closePanel(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !sharePanel.hasAttribute('hidden')) closePanel(true);
    });

    var copyLink = function () {
      var url = pageUrl();
      var done = function () {
        if (copied) copied.textContent = LABELS.copied;
        try { if (navigator.clipboard && navigator.clipboard.writeText) { /* already copied */ } } catch (e) {}
      };
      var fallback = function () {
        try {
          var ta = document.createElement('textarea');
          ta.value = url; ta.setAttribute('readonly', '');
          ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select();
          var ok = document.execCommand('copy');
          document.body.removeChild(ta);
          if (ok) done(); else if (copied) copied.textContent = LABELS.copyFail;
        } catch (e) {
          if (copied) copied.textContent = LABELS.copyFail;
        }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, fallback);
      } else { fallback(); }
    };

    sharePanel.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-share]');
      if (!btn) return;
      if (btn.getAttribute('data-share') === 'copy') { e.preventDefault(); copyLink(); }
    });
  }
})();
