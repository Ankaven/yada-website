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
})();
