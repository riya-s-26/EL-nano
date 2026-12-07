/**
 * El Ñaño Miami — Sunday Brunch Digital Flipbook
 * Renders the client-supplied 11x17 two-spread PDF (ElNano-Brunch-Menu-11x17-PRINT.pdf)
 * into a 4-page interactive digital book using PDF.js 3.11.174 + StPageFlip 2.0.7.
 *
 * Mandatory 4-page order:
 *   Page 1 (Front Cover):  PDF Page 1, Right Half
 *   Page 2 (Inside Left):  PDF Page 2, Left Half
 *   Page 3 (Inside Right): PDF Page 2, Right Half
 *   Page 4 (Back Cover):   PDF Page 1, Left Half
 */
(function () {
  'use strict';

  var PDF_URL = '../assets/pdf/ElNano-Brunch-Menu-11x17-PRINT.pdf';
  var WORKER_URL = '../assets/vendor/pdfjs/pdf.worker.min.js';
  var LOGO_URL = '../assets/logo/el-nano-miami-green.svg';
  var TOTAL_PAGES = 4;
  var ZOOM_STEPS = [1, 1.35, 1.75, 2.2];
  var MIN_ZOOM = 1;
  var MAX_ZOOM = 2.2;
  var BREAKPOINT_PX = 881;

  var sectionEl = document.getElementById('sunday-brunch');
  if (!sectionEl) return;

  var viewportEl = document.getElementById('mc-brunch-viewport');
  var zoomWrapEl = document.getElementById('mc-brunch-zoom-wrap');
  var bookEl = document.getElementById('mc-brunch-book');
  var loaderEl = document.getElementById('mc-brunch-loader');
  var errorEl = document.getElementById('mc-brunch-error');

  var prevBtn = document.getElementById('mc-brunch-prev');
  var nextBtn = document.getElementById('mc-brunch-next');
  var sidePrevBtn = document.getElementById('mc-brunch-side-prev');
  var sideNextBtn = document.getElementById('mc-brunch-side-next');
  var indicatorEl = document.getElementById('mc-brunch-page-indicator');
  var zoomInBtn = document.getElementById('mc-brunch-zoom-in');
  var zoomOutBtn = document.getElementById('mc-brunch-zoom-out');
  var zoomResetBtn = document.getElementById('mc-brunch-zoom-reset');
  var fsBtn = document.getElementById('mc-brunch-fullscreen');
  var fsCloseBtn = document.getElementById('mc-brunch-fs-close');

  var initialized = false;
  var initializing = false;
  var pageFlip = null;
  var pageCanvases = [];
  var cleanCoverCanvas = null;
  var fullCoverEl = null;
  var currentPageIndex = 0; // 0-based (0..3)
  var currentPortraitMode = window.innerWidth < BREAKPOINT_PX;
  var lastWindowWidth = window.innerWidth;
  var currentZoom = 1;
  var lockedBaseSize = null;
  var isPinching = false;
  var resizeTimer = null;

  function getTranslation(key, fallback) {
    var lang = document.documentElement.lang === 'es' ? 'es' : 'en';
    var dict = window.I18N_DATA && window.I18N_DATA[lang];
    return (dict && dict[key] !== undefined) ? dict[key] : fallback;
  }

  function updateIndicator() {
    if (!indicatorEl) return;
    var pageWord = getTranslation('brunch_page_word', 'Page');
    var ofWord = getTranslation('brunch_of_word', 'of');
    var displayNum = currentPageIndex + 1;
    indicatorEl.textContent = pageWord + ' ' + displayNum + ' ' + ofWord + ' ' + TOTAL_PAGES;

    var atStart = currentPageIndex <= 0;
    var atEnd = currentPageIndex >= TOTAL_PAGES - 1;
    if (prevBtn) prevBtn.disabled = atStart;
    if (sidePrevBtn) sidePrevBtn.disabled = atStart;
    if (nextBtn) nextBtn.disabled = atEnd;
    if (sideNextBtn) sideNextBtn.disabled = atEnd;

    if (bookEl) {
      bookEl.classList.toggle('is-open-spread', currentPageIndex === 1 || currentPageIndex === 2);
    }

    var coverSub = fullCoverEl && fullCoverEl.querySelector('.mc-brunch-cover-subtitle');
    if (coverSub) {
      coverSub.textContent = getTranslation('brunch_cover_label', 'BRUNCH MENU');
    }
  }

  function applyZoom(anchorX, anchorY) {
    if (!viewportEl || !zoomWrapEl || !bookEl) return;

    currentZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, currentZoom));
    if (currentZoom <= 1.02) {
      currentZoom = 1;
    }

    if (currentZoom <= 1) {
      viewportEl.classList.remove('is-zoomed');
      viewportEl.style.height = '';
      zoomWrapEl.style.width = '';
      zoomWrapEl.style.height = '';
      bookEl.style.position = '';
      bookEl.style.top = '';
      bookEl.style.left = '';
      bookEl.style.width = '';
      bookEl.style.height = '';
      bookEl.style.transform = '';
      bookEl.style.transformOrigin = '';
      lockedBaseSize = null;
      viewportEl.scrollTop = 0;
      viewportEl.scrollLeft = 0;
    } else {
      var prevZoom = lockedBaseSize ? lockedBaseSize.lastZoom : 1;
      if (!lockedBaseSize) {
        var baseW = bookEl.offsetWidth;
        var baseH = bookEl.offsetHeight;
        var baseVpH = viewportEl.clientHeight || baseH;
        if (!baseW || !baseH) return;
        lockedBaseSize = { w: baseW, h: baseH, vpH: baseVpH, lastZoom: 1 };
      }

      var vpW = viewportEl.clientWidth;
      var vpH = Math.min(lockedBaseSize.vpH, Math.round(window.innerHeight * 0.78));
      var prevScaledW = lockedBaseSize.w * prevZoom;
      var prevScaledH = lockedBaseSize.h * prevZoom;

      var normX = typeof anchorX === 'number'
        ? anchorX
        : (prevZoom <= 1 ? 0.5 : (viewportEl.scrollLeft + vpW / 2) / Math.max(1, prevScaledW));
      var normY = typeof anchorY === 'number'
        ? anchorY
        : (prevZoom <= 1 ? 0.5 : (viewportEl.scrollTop + vpH / 2) / Math.max(1, prevScaledH));

      normX = Math.min(1, Math.max(0, normX));
      normY = Math.min(1, Math.max(0, normY));

      var newScaledW = Math.round(lockedBaseSize.w * currentZoom);
      var newScaledH = Math.round(lockedBaseSize.h * currentZoom);

      viewportEl.classList.add('is-zoomed');
      viewportEl.style.height = vpH + 'px';
      zoomWrapEl.style.width = newScaledW + 'px';
      zoomWrapEl.style.height = newScaledH + 'px';

      bookEl.style.position = 'absolute';
      bookEl.style.top = '0';
      bookEl.style.left = '0';
      bookEl.style.width = lockedBaseSize.w + 'px';
      bookEl.style.height = lockedBaseSize.h + 'px';
      bookEl.style.transformOrigin = 'top left';
      bookEl.style.transform = 'scale(' + currentZoom + ')';

      lockedBaseSize.lastZoom = currentZoom;

      viewportEl.scrollLeft = Math.max(0, Math.round(normX * newScaledW - viewportEl.clientWidth / 2));
      viewportEl.scrollTop = Math.max(0, Math.round(normY * newScaledH - viewportEl.clientHeight / 2));
    }

    if (zoomOutBtn) zoomOutBtn.disabled = currentZoom <= MIN_ZOOM;
    if (zoomResetBtn) zoomResetBtn.disabled = currentZoom <= MIN_ZOOM;
    if (zoomInBtn) zoomInBtn.disabled = currentZoom >= MAX_ZOOM - 0.01;
  }

  function resetZoom() {
    currentZoom = 1;
    applyZoom();
  }

  function splitCanvasHalf(srcCanvas, side) {
    var halfW = Math.floor(srcCanvas.width / 2);
    var w = side === 'left' ? halfW : srcCanvas.width - halfW;
    var sx = side === 'left' ? 0 : halfW;

    var out = document.createElement('canvas');
    out.width = w;
    out.height = srcCanvas.height;
    var ctx = out.getContext('2d', { alpha: false });
    ctx.drawImage(srcCanvas, sx, 0, w, srcCanvas.height, 0, 0, w, srcCanvas.height);
    return out;
  }

  function createCleanFloralPanel(rightCoverCanvas) {
    var w = rightCoverCanvas.width;
    var h = rightCoverCanvas.height;
    var clean = document.createElement('canvas');
    clean.width = w;
    clean.height = h;
    var ctx = clean.getContext('2d', { alpha: false });
    ctx.drawImage(rightCoverCanvas, 0, 0);

    // Cleanly remove only the baked-in off-center dark-green logo pixels
    // inside [0.49w..0.91w, 0.28h..0.45h] by interpolating from surrounding cream paint
    var x0 = Math.floor(w * 0.49);
    var x1 = Math.ceil(w * 0.91);
    var y0 = Math.floor(h * 0.28);
    var y1 = Math.ceil(h * 0.45);
    var rw = x1 - x0;
    var rh = y1 - y0;
    var imgData = ctx.getImageData(x0, y0, rw, rh);
    var d = imgData.data;

    function isLogoPixel(idx) {
      var r = d[idx];
      var g = d[idx + 1];
      var b = d[idx + 2];
      // Exclude warm yellow/orange flower petals; target dark green + anti-aliased edges
      var isWarm = (r - b) > 35;
      return !isWarm && (r < 212 || g < 210 || b < 202);
    }

    for (var row = 0; row < rh; row++) {
      var col = 0;
      while (col < rw) {
        var idx = (row * rw + col) * 4;
        if (!isLogoPixel(idx)) {
          col++;
          continue;
        }
        var runStart = col;
        while (col < rw && isLogoPixel((row * rw + col) * 4)) {
          col++;
        }
        var runEnd = col;
        var leftIdx = (row * rw + Math.max(0, runStart - 2)) * 4;
        var rightIdx = (row * rw + Math.min(rw - 1, runEnd + 1)) * 4;
        var padStart = Math.max(0, runStart - 1);
        var padEnd = Math.min(rw, runEnd + 1);
        var span = Math.max(1, padEnd - padStart);
        for (var k = padStart; k < padEnd; k++) {
          var t = (k - padStart) / span;
          var dst = (row * rw + k) * 4;
          d[dst] = Math.round(d[leftIdx] * (1 - t) + d[rightIdx] * t);
          d[dst + 1] = Math.round(d[leftIdx + 1] * (1 - t) + d[rightIdx + 1] * t);
          d[dst + 2] = Math.round(d[leftIdx + 2] * (1 - t) + d[rightIdx + 2] * t);
          d[dst + 3] = 255;
        }
      }
    }

    ctx.putImageData(imgData, x0, y0);
    return clean;
  }

  function cloneCanvas(src) {
    var c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    c.getContext('2d', { alpha: false }).drawImage(src, 0, 0);
    return c;
  }

  function updateFullCoverVisibility(state) {
    if (!fullCoverEl) return;
    var show = currentPageIndex === 0 && state !== 'flipping';
    fullCoverEl.classList.toggle('is-hidden', !show);
    if (bookEl) {
      bookEl.classList.toggle('is-closed-cover', show);
    }
  }

  async function renderPdfToFourPanels() {
    if (!window.pdfjsLib) {
      throw new Error('PDF.js failed to load');
    }
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER_URL;

    var loadingTask = window.pdfjsLib.getDocument(PDF_URL);
    var pdf = await loadingTask.promise;

    var isMobile = window.innerWidth < BREAKPOINT_PX;
    var dpr = window.devicePixelRatio || 1;
    var renderScale = isMobile
      ? Math.min(Math.max(dpr, 1.5), 2.1)
      : Math.min(Math.max(dpr * 1.4, 1.8), 2.4);

    async function renderSheet(pageNum) {
      var page = await pdf.getPage(pageNum);
      var viewport = page.getViewport({ scale: renderScale });
      var offscreen = document.createElement('canvas');
      offscreen.width = Math.floor(viewport.width);
      offscreen.height = Math.floor(viewport.height);
      var ctx = offscreen.getContext('2d', { alpha: false });

      var renderTask = page.render({ canvasContext: ctx, viewport: viewport });
      await renderTask.promise;

      var left = splitCanvasHalf(offscreen, 'left');
      var right = splitCanvasHalf(offscreen, 'right');

      // Free offscreen buffer immediately
      offscreen.width = 0;
      offscreen.height = 0;
      if (page.cleanup) page.cleanup();

      return { left: left, right: right };
    }

    var sheet1 = await renderSheet(1);
    var sheet2 = await renderSheet(2);
    if (pdf.cleanup) pdf.cleanup();

    cleanCoverCanvas = createCleanFloralPanel(sheet1.right);

    // Mandatory 4-page order:
    // 1: Front Cover (PDF Page 1 Right)
    // 2: Inside Left (PDF Page 2 Left)
    // 3: Inside Right (PDF Page 2 Right)
    // 4: Back Cover (PDF Page 1 Left)
    return [sheet1.right, sheet2.left, sheet2.right, sheet1.left];
  }

  function buildFullCoverOverlay() {
    if (!cleanCoverCanvas) return null;
    var overlay = document.createElement('div');
    overlay.className = 'mc-brunch-full-cover';
    overlay.setAttribute('role', 'button');
    overlay.setAttribute('tabindex', '0');
    overlay.setAttribute('aria-label', 'Open Brunch Menu');

    var panel = document.createElement('div');
    panel.className = 'mc-brunch-cover-half';
    panel.appendChild(cloneCanvas(cleanCoverCanvas));

    var logoWrap = document.createElement('div');
    logoWrap.className = 'mc-brunch-cover-logo-wrap';

    var logoImg = document.createElement('img');
    logoImg.className = 'mc-brunch-cover-logo';
    logoImg.src = LOGO_URL;
    logoImg.alt = 'El Ñaño Miami';
    logoImg.decoding = 'async';

    var coverTitle = document.createElement('span');
    coverTitle.className = 'mc-brunch-cover-subtitle';
    coverTitle.setAttribute('data-i18n', 'brunch_cover_label');
    coverTitle.textContent = getTranslation('brunch_cover_label', 'BRUNCH MENU');

    logoWrap.appendChild(logoImg);
    logoWrap.appendChild(coverTitle);

    overlay.appendChild(panel);
    overlay.appendChild(logoWrap);

    var touchStartX = null;
    overlay.addEventListener('touchstart', function (e) {
      if (e.changedTouches && e.changedTouches.length) {
        touchStartX = e.changedTouches[0].clientX;
      }
    }, { passive: true });
    overlay.addEventListener('touchend', function (e) {
      if (isPinching || currentZoom > 1) {
        touchStartX = null;
        return;
      }
      if (touchStartX !== null && e.changedTouches && e.changedTouches.length) {
        var dx = e.changedTouches[0].clientX - touchStartX;
        touchStartX = null;
        if (dx < -25 && pageFlip) {
          pageFlip.flipNext();
        }
      }
    }, { passive: true });
    overlay.addEventListener('click', function () {
      if (!pageFlip || currentZoom > 1 || isPinching) return;
      pageFlip.flipNext();
    });
    overlay.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && pageFlip) {
        e.preventDefault();
        pageFlip.flipNext();
      }
    });

    return overlay;
  }

  function buildBookDOM() {
    bookEl.innerHTML = '';
    pageCanvases.forEach(function (canvas, idx) {
      var pageDiv = document.createElement('div');
      pageDiv.className = 'mc-brunch-page';
      pageDiv.setAttribute('data-page-number', String(idx + 1));
      pageDiv.appendChild(canvas);
      bookEl.appendChild(pageDiv);
    });
  }

  function mountPageFlip(startIndex) {
    if (!window.St || !window.St.PageFlip) {
      throw new Error('StPageFlip failed to load');
    }

    if (pageFlip) {
      try {
        pageFlip.destroy();
      } catch (e) {}
      pageFlip = null;
    }

    buildBookDOM();

    var isPortrait = window.innerWidth < BREAKPOINT_PX;
    currentPortraitMode = isPortrait;

    pageFlip = new window.St.PageFlip(bookEl, {
      width: 612,
      height: 792,
      size: 'stretch',
      minWidth: 260,
      maxWidth: 560,
      minHeight: 336,
      maxHeight: 725,
      usePortrait: isPortrait,
      showCover: true,
      maxShadowOpacity: 0.45,
      mobileScrollSupport: true,
      useMouseEvents: true,
      swipeDistance: 30,
      startPage: startIndex || 0
    });

    pageFlip.loadFromHTML(bookEl.querySelectorAll('.mc-brunch-page'));

    fullCoverEl = buildFullCoverOverlay();
    if (fullCoverEl) {
      bookEl.appendChild(fullCoverEl);
    }

    pageFlip.on('flip', function (e) {
      if (e && typeof e.data === 'number') {
        currentPageIndex = e.data;
        updateIndicator();
        updateFullCoverVisibility('read');
      }
    });

    pageFlip.on('changeState', function (e) {
      if (e && e.data) {
        updateFullCoverVisibility(e.data);
      }
    });

    currentPageIndex = startIndex || 0;
    updateIndicator();
    updateFullCoverVisibility('read');
    applyZoom();
  }

  async function initFlipbook() {
    if (initialized || initializing) return;
    initializing = true;

    try {
      pageCanvases = await renderPdfToFourPanels();
      if (loaderEl) loaderEl.classList.add('is-hidden');
      mountPageFlip(0);
      initialized = true;
    } catch (err) {
      if (loaderEl) loaderEl.classList.add('is-hidden');
      if (errorEl) errorEl.classList.add('is-visible');
      if (window.console && console.error) {
        console.error('[Brunch Flipbook]', err);
      }
    } finally {
      initializing = false;
    }
  }

  // Controls
  function goPrev() {
    if (!pageFlip) return;
    if (currentZoom > 1) resetZoom();
    pageFlip.flipPrev();
  }

  function goNext() {
    if (!pageFlip) return;
    if (currentZoom > 1) resetZoom();
    pageFlip.flipNext();
  }

  if (prevBtn) prevBtn.addEventListener('click', goPrev);
  if (sidePrevBtn) sidePrevBtn.addEventListener('click', goPrev);
  if (nextBtn) nextBtn.addEventListener('click', goNext);
  if (sideNextBtn) sideNextBtn.addEventListener('click', goNext);

  if (zoomInBtn) {
    zoomInBtn.addEventListener('click', function () {
      for (var i = 0; i < ZOOM_STEPS.length; i++) {
        if (ZOOM_STEPS[i] > currentZoom + 0.05) {
          currentZoom = ZOOM_STEPS[i];
          applyZoom();
          return;
        }
      }
      if (currentZoom < MAX_ZOOM) {
        currentZoom = MAX_ZOOM;
        applyZoom();
      }
    });
  }

  if (zoomOutBtn) {
    zoomOutBtn.addEventListener('click', function () {
      for (var i = ZOOM_STEPS.length - 1; i >= 0; i--) {
        if (ZOOM_STEPS[i] < currentZoom - 0.05) {
          currentZoom = ZOOM_STEPS[i];
          applyZoom();
          return;
        }
      }
      resetZoom();
    });
  }

  if (zoomResetBtn) {
    zoomResetBtn.addEventListener('click', resetZoom);
  }

  // Drag-to-pan when zoomed on desktop + two-finger pinch zoom on mobile
  var isPanning = false;
  var panStartX = 0;
  var panStartY = 0;
  var panScrollLeft = 0;
  var panScrollTop = 0;
  var pinchStartDist = 0;
  var pinchStartZoom = 1;
  var pinchAnchorX = 0.5;
  var pinchAnchorY = 0.5;

  function getTouchDist(t1, t2) {
    var dx = t2.clientX - t1.clientX;
    var dy = t2.clientY - t1.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  if (viewportEl) {
    viewportEl.addEventListener('mousedown', function (e) {
      if (currentZoom <= 1) return;
      isPanning = true;
      panStartX = e.clientX;
      panStartY = e.clientY;
      panScrollLeft = viewportEl.scrollLeft;
      panScrollTop = viewportEl.scrollTop;
    });

    window.addEventListener('mousemove', function (e) {
      if (!isPanning) return;
      viewportEl.scrollLeft = panScrollLeft - (e.clientX - panStartX);
      viewportEl.scrollTop = panScrollTop - (e.clientY - panStartY);
    });

    window.addEventListener('mouseup', function () {
      isPanning = false;
    });

    viewportEl.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches.length === 2) {
        e.preventDefault();
        isPinching = true;
        viewportEl.classList.add('is-pinching');
        bookEl.style.pointerEvents = 'none';
        pinchStartDist = getTouchDist(e.touches[0], e.touches[1]);
        pinchStartZoom = currentZoom;
        var rect = zoomWrapEl.getBoundingClientRect();
        var midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        var midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        pinchAnchorX = rect.width ? (midX - rect.left) / rect.width : 0.5;
        pinchAnchorY = rect.height ? (midY - rect.top) / rect.height : 0.5;
      }
    }, { passive: false });

    viewportEl.addEventListener('touchmove', function (e) {
      if (!isPinching || !e.touches || e.touches.length !== 2 || !pinchStartDist) return;
      e.preventDefault();
      var dist = getTouchDist(e.touches[0], e.touches[1]);
      currentZoom = pinchStartZoom * (dist / pinchStartDist);
      applyZoom(pinchAnchorX, pinchAnchorY);
    }, { passive: false });

    function endPinch(e) {
      if (!isPinching) return;
      if (!e.touches || e.touches.length === 0) {
        isPinching = false;
        viewportEl.classList.remove('is-pinching');
        bookEl.style.pointerEvents = '';
        pinchStartDist = 0;
      }
    }

    viewportEl.addEventListener('touchend', endPinch, { passive: true });
    viewportEl.addEventListener('touchcancel', endPinch, { passive: true });
  }

  // Fullscreen with fallback
  function isNativeFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function exitFullscreenMode() {
    if (isNativeFullscreen()) {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    }
    sectionEl.classList.remove('is-fs-fallback');
    document.body.style.overflow = '';
  }

  function enterFullscreenMode() {
    if (sectionEl.requestFullscreen) {
      sectionEl.requestFullscreen().catch(function () {
        sectionEl.classList.add('is-fs-fallback');
        document.body.style.overflow = 'hidden';
      });
    } else if (sectionEl.webkitRequestFullscreen) {
      sectionEl.webkitRequestFullscreen();
    } else {
      sectionEl.classList.add('is-fs-fallback');
      document.body.style.overflow = 'hidden';
    }
  }

  if (fsBtn) {
    fsBtn.addEventListener('click', function () {
      resetZoom();
      if (isNativeFullscreen() || sectionEl.classList.contains('is-fs-fallback')) {
        exitFullscreenMode();
      } else {
        enterFullscreenMode();
      }
    });
  }

  if (fsCloseBtn) {
    fsCloseBtn.addEventListener('click', function () {
      resetZoom();
      exitFullscreenMode();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sectionEl.classList.contains('is-fs-fallback')) {
      resetZoom();
      exitFullscreenMode();
    }
  });

  // Responsive breakpoint switch (desktop 2-page spread <-> mobile 1-page portrait)
  window.addEventListener('resize', function () {
    if (!initialized || !pageFlip) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var nextWidth = window.innerWidth;
      var nextPortrait = nextWidth < BREAKPOINT_PX;
      if (nextPortrait !== currentPortraitMode) {
        lastWindowWidth = nextWidth;
        resetZoom();
        mountPageFlip(currentPageIndex);
      } else if (Math.abs(nextWidth - lastWindowWidth) > 40) {
        lastWindowWidth = nextWidth;
        if (currentZoom > 1) resetZoom();
      }
    }, 180);
  });

  // Re-translate dynamic page indicator when EN/ES switches
  document.addEventListener('languageChanged', updateIndicator);

  // Lazy initialize via IntersectionObserver
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          initFlipbook();
        }
      });
    }, {
      rootMargin: '600px 0px 600px 0px',
      threshold: 0
    });
    io.observe(sectionEl);
  } else {
    initFlipbook();
  }

  // Immediate init if user clicks Brunch tab/banner or lands on #sunday-brunch / #lb-view-brunch
  function scheduleVisibleInit() {
    resetZoom();
    requestAnimationFrame(function () {
      if (sectionEl.offsetParent !== null) {
        initFlipbook();
      }
    });
  }

  var brunchTriggers = document.querySelectorAll('.mc-brunch-nav-pill, #lb-tab-brunch, #lb-banner-toggle-btn');
  for (var b = 0; b < brunchTriggers.length; b++) {
    brunchTriggers[b].addEventListener('click', scheduleVisibleInit);
  }
  if (window.location.hash === '#sunday-brunch' || window.location.hash === '#lb-view-brunch') {
    scheduleVisibleInit();
  }
})();
