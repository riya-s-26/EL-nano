/**
 * El Ñaño Miami — Editorial Blog Script (blogs.js)
 * Implements: Category filtering and Client-side newsletter validation
 * with EN/ES bilingual support.
 */

(function () {
  'use strict';

  function getCurrentLang() {
    return document.documentElement.lang === 'es' ? 'es' : 'en';
  }

  function initCategoryFilters() {
    var filterBtns = document.querySelectorAll('.blog-filter-btn');
    var filterableCards = document.querySelectorAll('[data-category]');
    var blogGrid = document.querySelector('.blog-grid');

    if (!filterBtns.length) return;

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var filterVal = btn.getAttribute('data-filter') || 'all';

        if (blogGrid) {
          blogGrid.classList.toggle('blog-grid--all-stories', filterVal === 'all');
        }

        filterBtns.forEach(function (b) {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');

        filterableCards.forEach(function (card) {
          var cardCat = card.getAttribute('data-category') || '';
          if (filterVal === 'all' || cardCat === filterVal) {
            card.style.display = '';
            card.classList.remove('filtered-out');
          } else {
            card.style.display = 'none';
            card.classList.add('filtered-out');
          }
        });
      });
    });
  }

  function initNewsletterForm() {
    var form = document.querySelector('.blog-newsletter-form');
    if (!form) return;

    var input = form.querySelector('.blog-newsletter-input');
    var msg = form.parentNode.querySelector('.blog-newsletter-msg') || form.querySelector('.blog-newsletter-msg');
    if (!msg) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = (input.value || '').trim();
      var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      var lang = getCurrentLang();
      var dict = window.I18N_DATA && window.I18N_DATA[lang] ? window.I18N_DATA[lang] : {};

      if (!val || !emailRegex.test(val)) {
        msg.className = 'blog-newsletter-msg error';
        msg.textContent = dict['blog_newsletter_invalid'] || 'Please enter a valid email address.';
        input.focus();
      } else {
        msg.className = 'blog-newsletter-msg success';
        msg.textContent = dict['blog_newsletter_success'] || 'Thank you for subscribing to El Ñaño Miami food stories!';
        input.value = '';
      }
    });
  }

  function initCuisineEdgeExtensions() {
    var containers = document.querySelectorAll('.blog-card-media--cuisine-extend');
    if (!containers.length) return;

    containers.forEach(function (container) {
      var img = container.querySelector('img');
      var canvas = container.querySelector('.blog-card-edge-canvas');
      if (!img || !canvas) return;

      function renderExtension() {
        var W = img.naturalWidth;
        var H = img.naturalHeight;
        if (!W || !H) return;

        var targetW = 800;
        var targetH = 534;
        canvas.width = targetW;
        canvas.height = targetH;

        var ctx = canvas.getContext('2d');
        if (!ctx) return;

        var drawW = targetH * (W / H);
        var sideW = (targetW - drawW) / 2;
        if (sideW <= 0) return;

        var srcSideW = Math.min(W, W * (sideW / drawW));

        ctx.clearRect(0, 0, targetW, targetH);

        // Seamless mirrored left extension (subpixel overlap under centered img)
        ctx.save();
        ctx.translate(sideW + 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, srcSideW, H, 0, 0, sideW + 2, targetH);
        ctx.restore();

        // Seamless mirrored right extension
        ctx.save();
        ctx.translate(targetW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, W - srcSideW, 0, srcSideW, H, 0, 0, sideW + 2, targetH);
        ctx.restore();
      }

      if (img.complete && img.naturalWidth) {
        renderExtension();
      } else {
        img.addEventListener('load', renderExtension);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initCategoryFilters();
    initNewsletterForm();
    initCuisineEdgeExtensions();
  });
})();
