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

    if (!filterBtns.length) return;

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var filterVal = btn.getAttribute('data-filter') || 'all';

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

  document.addEventListener('DOMContentLoaded', function () {
    initCategoryFilters();
    initNewsletterForm();
  });
})();
