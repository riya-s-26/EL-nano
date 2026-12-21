/* ==========================================================================
   El Ñaño Miami — Lunch & Brunch Page JavaScript
   ========================================================================== */

(function () {
  'use strict';

  // Elements
  const tabLunchBtn = document.getElementById('lb-tab-lunch');
  const tabBrunchBtn = document.getElementById('lb-tab-brunch');
  const dayMonThuBtn = document.getElementById('lb-day-monthu');
  const dayFridayBtn = document.getElementById('lb-day-friday');

  const heroEyebrow = document.getElementById('lb-hero-eyebrow');
  const heroTitle = document.getElementById('lb-hero-title');
  const heroDayWrap = document.getElementById('lb-hero-day-wrap');
  const heroTbdBadge = document.getElementById('lb-hero-tbd-badge');

  const priceBadge = document.getElementById('lb-price-badge');
  const priceAmount = document.getElementById('lb-price-amount');
  const priceSub = document.getElementById('lb-price-sub');

  const viewLunch = document.getElementById('lb-view-lunch');
  const viewBrunch = document.getElementById('lb-view-brunch');

  const fridayBanner = document.getElementById('lb-friday-banner');
  const caldoCard = document.getElementById('lb-card-caldo');
  const course1Grid = document.getElementById('lb-course1-grid');

  const bannerKicker = document.getElementById('lb-banner-kicker');
  const bannerTitle = document.getElementById('lb-banner-title');
  const bannerToggleBtn = document.getElementById('lb-banner-toggle-btn');

  let currentTab = (window.location.hash === '#lb-view-brunch' || window.location.hash === '#sunday-brunch') ? 'brunch' : 'lunch';
  let currentDay = 'friday'; // Friday is active by default to showcase the celebrated Caldo de Bola special

  function updateView() {
    const isEs = document.documentElement.lang === 'es';

    if (currentTab === 'lunch') {
      tabLunchBtn.classList.add('active');
      tabLunchBtn.setAttribute('aria-selected', 'true');
      tabBrunchBtn.classList.remove('active');
      tabBrunchBtn.setAttribute('aria-selected', 'false');

      heroEyebrow.textContent = isEs ? '12 PM – 4 PM · MIRACLE MILE' : '12 PM – 4 PM · MIRACLE MILE';
      heroTitle.textContent = isEs ? 'Almuerzo' : 'Lunch';

      if (heroDayWrap) heroDayWrap.style.display = 'inline-flex';
      if (heroTbdBadge) heroTbdBadge.style.display = 'none';

      if (priceBadge) {
        priceBadge.style.display = '';
        priceBadge.removeAttribute('aria-hidden');
        priceBadge.classList.remove('is-text');
        priceBadge.removeAttribute('data-text');
      }
      priceAmount.textContent = '$26';
      priceSub.textContent = isEs ? '3 TIEMPOS' : '3 COURSES';

      if (viewLunch) viewLunch.style.display = 'block';
      if (viewBrunch) viewBrunch.style.display = 'none';

      // Bottom banner
      if (bannerKicker) bannerKicker.textContent = isEs ? 'TAMBIÉN EN EL ÑAÑO' : 'ALSO AT EL ÑAÑO';
      if (bannerTitle) bannerTitle.textContent = isEs ? '¿Buscas brunch?' : 'Looking for brunch?';
      if (bannerToggleBtn) bannerToggleBtn.textContent = isEs ? 'VER MENÚ DE BRUNCH →' : 'SEE THE BRUNCH MENU →';

      // Day selection logic
      if (currentDay === 'friday') {
        if (dayFridayBtn) dayFridayBtn.classList.add('active');
        if (dayMonThuBtn) dayMonThuBtn.classList.remove('active');
        if (fridayBanner) fridayBanner.classList.remove('hidden');
        if (caldoCard) caldoCard.style.display = 'flex';
        if (course1Grid) {
          course1Grid.classList.remove('lb-grid-4');
          course1Grid.classList.add('lb-grid-5');
        }
      } else {
        if (dayMonThuBtn) dayMonThuBtn.classList.add('active');
        if (dayFridayBtn) dayFridayBtn.classList.remove('active');
        if (fridayBanner) fridayBanner.classList.add('hidden');
        if (caldoCard) caldoCard.style.display = 'none';
        if (course1Grid) {
          course1Grid.classList.remove('lb-grid-5');
          course1Grid.classList.add('lb-grid-4');
        }
      }
    } else {
      // Brunch view
      tabBrunchBtn.classList.add('active');
      tabBrunchBtn.setAttribute('aria-selected', 'true');
      tabLunchBtn.classList.remove('active');
      tabLunchBtn.setAttribute('aria-selected', 'false');

      heroEyebrow.textContent = '10AM–1PM · MIRACLE MILE';
      heroTitle.textContent = isEs ? 'Desayuno tardío' : 'Brunch';

      if (heroDayWrap) heroDayWrap.style.display = 'none';
      if (heroTbdBadge) heroTbdBadge.style.display = 'inline-flex';

      if (priceBadge) {
        priceBadge.style.display = 'none';
        priceBadge.setAttribute('aria-hidden', 'true');
        priceBadge.classList.remove('is-text');
        priceBadge.removeAttribute('data-text');
      }

      if (viewLunch) viewLunch.style.display = 'none';
      if (viewBrunch) viewBrunch.style.display = 'block';

      // Bottom banner
      if (bannerKicker) bannerKicker.textContent = isEs ? 'TAMBIÉN EN EL ÑAÑO' : 'ALSO AT EL ÑAÑO';
      if (bannerTitle) bannerTitle.textContent = isEs ? '¿Volver al almuerzo?' : 'Back to lunch?';
      if (bannerToggleBtn) bannerToggleBtn.textContent = isEs ? 'VER MENÚ DE ALMUERZO →' : 'SEE THE LUNCH MENU →';
    }
  }

  // Event Listeners
  if (tabLunchBtn && tabBrunchBtn) {
    tabLunchBtn.addEventListener('click', function () {
      currentTab = 'lunch';
      updateView();
    });

    tabBrunchBtn.addEventListener('click', function () {
      currentTab = 'brunch';
      updateView();
    });
  }

  if (dayMonThuBtn && dayFridayBtn) {
    dayMonThuBtn.addEventListener('click', function () {
      currentDay = 'monthu';
      updateView();
    });

    dayFridayBtn.addEventListener('click', function () {
      currentDay = 'friday';
      updateView();
    });
  }

  if (bannerToggleBtn) {
    bannerToggleBtn.addEventListener('click', function () {
      currentTab = (currentTab === 'lunch') ? 'brunch' : 'lunch';
      updateView();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Listen for language changes if language switcher is triggered
  
    // Safeguard check for text length overflow
    if (priceBadge && priceAmount) {
      if (priceAmount.textContent.trim().length > 3) {
        priceBadge.classList.add('is-text');
        priceBadge.setAttribute('data-text', 'true');
      } else {
        priceBadge.classList.remove('is-text');
        priceBadge.removeAttribute('data-text');
      }
    }

  document.addEventListener('languageChanged', updateView);
  window.addEventListener('load', updateView);

  // Initial call
  updateView();
})();
