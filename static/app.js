document.addEventListener('DOMContentLoaded', () => {
  const THEME_STORAGE_KEY = 'dml-theme';
  const themeSwatches = Array.from(document.querySelectorAll('.swatch'));

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_STORAGE_KEY, theme);

    themeSwatches.forEach((swatch) => {
      swatch.classList.toggle('active', swatch.dataset.theme === theme);
    });
  }

  const VALID_THEMES = ['signal', 'lens', 'paper'];
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  const initialTheme = VALID_THEMES.includes(savedTheme) ? savedTheme : 'signal';
  applyTheme(initialTheme);

  themeSwatches.forEach((swatch) => {
    swatch.addEventListener('click', () => {
      const selectedTheme = swatch.dataset.theme;
      applyTheme(selectedTheme);
    });
  });

  const revealElements = document.querySelectorAll('[data-reveal]');

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.15,
    }
  );

  revealElements.forEach((element) => {
    revealObserver.observe(element);
  });

  // Category Filter Toggle (Art & Design page)
  const filterButtons = document.querySelectorAll('.category-filters .filter-btn');
  const filterableItems = document.querySelectorAll('.filterable-item');
  const emptyFilterMsg = document.querySelector('.empty-filter-message');

  if (filterButtons.length > 0 && filterableItems.length > 0) {
    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;

        filterButtons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        let visibleCount = 0;
        filterableItems.forEach((item) => {
          const itemCategory = item.dataset.category;
          if (filter === 'all' || itemCategory === filter) {
            item.classList.remove('is-hidden');
            visibleCount++;
          } else {
            item.classList.add('is-hidden');
          }
        });

        if (emptyFilterMsg) {
          emptyFilterMsg.style.display = visibleCount === 0 ? 'block' : 'none';
        }
      });
    });
  }

  // Auto-populate current year in footer
  const yearSpan = document.getElementById('year');
  if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
  }

  // ─────────── VIDEO EMBEDDING & SCROLL AUTOPLAY ───────────
  const videoContainers = Array.from(document.querySelectorAll('.video-embed-container'));

  if (videoContainers.length > 0) {
    const videoRecords = [];
    let activeVideoPlayer = null;

    const videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const container = entry.target;
          const record = videoRecords.find((r) => r.container === container);
          if (!record || !record.isReady) return;

          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            // If another player is currently active, pause it
            if (activeVideoPlayer && activeVideoPlayer !== record.player) {
              try {
                activeVideoPlayer.pauseVideo();
              } catch (err) {}
            }
            try {
              record.player.playVideo();
              activeVideoPlayer = record.player;
            } catch (err) {}
          } else if (!entry.isIntersecting || entry.intersectionRatio < 0.5) {
            try {
              const state = record.player.getPlayerState();
              if (state === 1 || state === 3) {
                // 1=PLAYING, 3=BUFFERING
                record.player.pauseVideo();
              }
            } catch (err) {}
            if (activeVideoPlayer === record.player) {
              activeVideoPlayer = null;
            }
          }
        });
      },
      { threshold: [0, 0.5, 1.0] }
    );

    function initAllPlayers() {
      videoContainers.forEach((container, idx) => {
        const youtubeId = container.dataset.youtubeId;
        if (!youtubeId) return;

        const slot = container.querySelector('.video-player-slot');
        if (!slot) return;

        const slotId = `yt-player-${idx}-${Date.now()}`;
        slot.id = slotId;

        const record = {
          container,
          player: null,
          isReady: false,
        };
        videoRecords.push(record);

        new YT.Player(slotId, {
          videoId: youtubeId,
          playerVars: {
            autoplay: 0,
            mute: 1,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            enablejsapi: 1,
            iv_load_policy: 3,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              record.player = event.target;
              record.isReady = true;
              event.target.mute();
              container.classList.add('is-ready');

              // If marked for autoplay-on-load (e.g. About page brand intro), start immediately
              if (container.dataset.autoplay === 'load') {
                try {
                  event.target.playVideo();
                  activeVideoPlayer = event.target;
                } catch (err) {}
              }

              const soundToggle = container.querySelector('.video-sound-toggle');
              if (soundToggle) {
                soundToggle.addEventListener('click', (e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  if (event.target.isMuted()) {
                    event.target.unMute();
                    event.target.setVolume(100);
                    soundToggle.classList.add('is-unmuted');
                    const label = soundToggle.querySelector('.sound-label');
                    if (label) label.textContent = 'Mute';
                  } else {
                    event.target.mute();
                    soundToggle.classList.remove('is-unmuted');
                    const label = soundToggle.querySelector('.sound-label');
                    if (label) label.textContent = 'Unmute';
                  }
                });
              }

              videoObserver.observe(container);
            },
            onStateChange: (event) => {
              if (event.data === YT.PlayerState.PLAYING) {
                container.classList.add('is-playing');
                if (activeVideoPlayer && activeVideoPlayer !== event.target) {
                  try {
                    activeVideoPlayer.pauseVideo();
                  } catch (err) {}
                }
                activeVideoPlayer = event.target;
              } else if (
                event.data === YT.PlayerState.PAUSED ||
                event.data === YT.PlayerState.ENDED
              ) {
                container.classList.remove('is-playing');
                if (activeVideoPlayer === event.target) {
                  activeVideoPlayer = null;
                }

                // If marked for autoplay-on-load, loop continuously as ambient hero video
                if (event.data === YT.PlayerState.ENDED && container.dataset.autoplay === 'load') {
                  try {
                    event.target.playVideo();
                  } catch (err) {}
                }
              }
            },
          },
        });
      });
    }

    if (window.YT && window.YT.Player) {
      initAllPlayers();
    } else {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevCallback === 'function') prevCallback();
        initAllPlayers();
      };
      if (!document.getElementById('youtube-iframe-api-script')) {
        const tag = document.createElement('script');
        tag.id = 'youtube-iframe-api-script';
        tag.src = 'https://www.youtube.com/iframe_api';
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      }
    }
  }

  // ─────────── VOLLEYBALL CUSTOM CURSOR ───────────
  const cursorEl = document.getElementById('custom-cursor');
  const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (cursorEl && hasFinePointer) {
    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let currentAngle = 0;
    let isInitialized = false;

    // Pointer movement tracking
    window.addEventListener('mousemove', (e) => {
      targetX = e.clientX;
      targetY = e.clientY;

      if (!isInitialized) {
        currentX = targetX;
        currentY = targetY;
        cursorEl.classList.add('is-active');
        isInitialized = true;
      }
    });

    // Window focus transitions
    document.addEventListener('mouseleave', () => {
      cursorEl.classList.remove('is-active');
    });

    document.addEventListener('mouseenter', () => {
      if (isInitialized) {
        cursorEl.classList.add('is-active');
      }
    });

    // Hover state on interactive elements
    const interactiveSelector =
      'a, button, input, textarea, select, label, .swatch, .card, .filter-btn, .video-sound-toggle, [role="button"]';

    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(interactiveSelector)) {
        cursorEl.classList.add('is-hovering');
      }
    });

    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(interactiveSelector)) {
        cursorEl.classList.remove('is-hovering');
      }
    });

    // Click squash & bounce effect
    window.addEventListener('mousedown', () => {
      cursorEl.classList.add('is-clicking');
    });

    window.addEventListener('mouseup', () => {
      cursorEl.classList.remove('is-clicking');
    });

    // Motion physics animation loop
    function renderCursor() {
      if (isInitialized) {
        const dx = targetX - currentX;
        const dy = targetY - currentY;

        // Position lag (lerp)
        currentX += dx * 0.18;
        currentY += dy * 0.18;

        // Directional spin rotation based on horizontal movement delta
        const speed = Math.sqrt(dx * dx + dy * dy);
        if (speed > 0.4) {
          currentAngle += dx * 0.42;
        }

        cursorEl.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) rotate(${currentAngle}deg)`;
      }

      requestAnimationFrame(renderCursor);
    }

    requestAnimationFrame(renderCursor);
  }

  // ─────────── 3D ROTATING SPHERE GALLERY ───────────
  const sphereRing = document.getElementById('sphere-ring');
  const sphereViewport = document.getElementById('sphere-viewport');

  if (sphereRing && sphereViewport) {
    const sphereItems = Array.from(sphereRing.querySelectorAll('.sphere-item'));
    const prevBtn = sphereViewport.querySelector('.sphere-prev-btn');
    const nextBtn = sphereViewport.querySelector('.sphere-next-btn');

    // Lightbox elements
    const lightbox = document.getElementById('sphere-lightbox');
    const lightboxBackdrop = document.getElementById('sphere-lightbox-backdrop');
    const lightboxClose = document.getElementById('sphere-lightbox-close');
    const lightboxImg = document.getElementById('sphere-lightbox-img');
    const lightboxPh = document.getElementById('sphere-lightbox-ph');
    const lightboxCat = document.getElementById('sphere-lightbox-cat');
    const lightboxTitle = document.getElementById('sphere-lightbox-title');
    const lightboxDesc = document.getElementById('sphere-lightbox-desc');

    const totalItems = sphereItems.length;
    const stepDeg = 360 / totalItems;

    let currentRotationY = 0;
    let targetRotationY = 0;
    const autoSpeed = 0.28;

    let isHovering = false;
    let isDragging = false;
    let startPointerX = 0;
    let startRotationY = 0;
    let isLightboxOpen = false;

    function calculateRadius() {
      const w = window.innerWidth;
      if (w < 480) return 220;
      if (w < 768) return 280;
      return 380;
    }

    let radius = calculateRadius();

    function layoutSphereItems() {
      radius = calculateRadius();
      sphereItems.forEach((item, i) => {
        const itemAngle = i * stepDeg;
        item.style.transform = `rotateY(${itemAngle}deg) translateZ(${radius}px)`;
        item.dataset.angle = itemAngle;
      });
    }

    layoutSphereItems();
    window.addEventListener('resize', layoutSphereItems);

    // Hover-to-face-forward alignment
    sphereItems.forEach((item, i) => {
      const baseAngle = i * stepDeg;

      item.addEventListener('mouseenter', () => {
        if (isDragging || isLightboxOpen) return;
        isHovering = true;

        sphereItems.forEach((el) => el.classList.remove('is-focused'));
        item.classList.add('is-focused');

        // Calculate shortest path rotation to bring this item straight-on (0 deg relative to viewer)
        const desiredRotation = -baseAngle;
        const diff = ((desiredRotation - targetRotationY) % 360 + 540) % 360 - 180;
        targetRotationY += diff;
      });

      item.addEventListener('mouseleave', () => {
        isHovering = false;
        item.classList.remove('is-focused');
      });

      // Click to inspect / Lightbox modal
      item.addEventListener('click', (e) => {
        e.preventDefault();
        openLightbox(item);
      });

      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(item);
        }
      });
    });

    // Lightbox modal logic
    function openLightbox(item) {
      const title = item.dataset.title || '';
      const cat = item.dataset.category || 'Art & Design';
      const desc = item.dataset.description || '';
      const img = item.dataset.image || '';

      if (lightboxTitle) lightboxTitle.textContent = title;
      if (lightboxCat) lightboxCat.textContent = cat;
      if (lightboxDesc) lightboxDesc.textContent = desc;

      if (img && lightboxImg) {
        lightboxImg.src = img;
        lightboxImg.alt = title;
        lightboxImg.style.display = 'block';
        if (lightboxPh) lightboxPh.style.display = 'none';
      } else if (lightboxPh) {
        if (lightboxImg) lightboxImg.style.display = 'none';
        lightboxPh.innerHTML = `<span class="sphere-ph-tag">${cat}</span><span class="sphere-ph-title">${title}</span>`;
        lightboxPh.style.display = 'flex';
      }

      if (lightbox) {
        lightbox.classList.add('is-open');
        lightbox.setAttribute('aria-hidden', 'false');
        isLightboxOpen = true;
      }
    }

    function closeLightbox() {
      if (lightbox) {
        lightbox.classList.remove('is-open');
        lightbox.setAttribute('aria-hidden', 'true');
        isLightboxOpen = false;
      }
    }

    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    if (lightboxBackdrop) lightboxBackdrop.addEventListener('click', closeLightbox);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isLightboxOpen) {
        closeLightbox();
      }
    });

    // Drag / Swipe controls
    function onPointerDown(clientX) {
      if (isLightboxOpen) return;
      isDragging = true;
      startPointerX = clientX;
      startRotationY = targetRotationY;
    }

    function onPointerMove(clientX) {
      if (!isDragging || isLightboxOpen) return;
      const deltaX = clientX - startPointerX;
      targetRotationY = startRotationY + deltaX * 0.45;
    }

    function onPointerUp() {
      isDragging = false;
    }

    sphereViewport.addEventListener('mousedown', (e) => onPointerDown(e.clientX));
    window.addEventListener('mousemove', (e) => onPointerMove(e.clientX));
    window.addEventListener('mouseup', onPointerUp);

    sphereViewport.addEventListener('touchstart', (e) => onPointerDown(e.touches[0].clientX), { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (isDragging) onPointerMove(e.touches[0].clientX);
    }, { passive: true });
    window.addEventListener('touchend', onPointerUp);

    // Prev / Next button step controls
    if (prevBtn) {
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        targetRotationY += stepDeg;
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        targetRotationY -= stepDeg;
      });
    }

    // 3D Sphere animation loop
    function animateSphere() {
      if (!isLightboxOpen) {
        if (!isHovering && !isDragging) {
          targetRotationY += autoSpeed;
        }

        // Smooth spring easing
        currentRotationY += (targetRotationY - currentRotationY) * 0.085;
        sphereRing.style.transform = `rotateX(-3deg) rotateY(${currentRotationY}deg)`;
      }

      requestAnimationFrame(animateSphere);
    }

    requestAnimationFrame(animateSphere);
  }

  // ─────────── MACOS DOCK-STYLE MAGNIFICATION ───────────
  const socialDocks = Array.from(document.querySelectorAll('.social-dock'));

  socialDocks.forEach((dock) => {
    const icons = Array.from(dock.querySelectorAll('.dock-icon-btn'));

    dock.addEventListener('mousemove', (e) => {
      const mouseX = e.clientX;
      const influenceRadius = 75; // px proximity radius

      icons.forEach((icon) => {
        const rect = icon.getBoundingClientRect();
        const iconCenterX = rect.left + rect.width / 2;
        const dist = Math.abs(mouseX - iconCenterX);

        if (dist < influenceRadius) {
          const ratio = Math.cos((dist / influenceRadius) * (Math.PI / 2));
          const scale = 1 + 0.36 * ratio;
          const translateY = -8 * ratio;
          icon.style.transform = `scale(${scale}) translateY(${translateY}px)`;
        } else {
          icon.style.transform = 'scale(1) translateY(0px)';
        }
      });
    });

    dock.addEventListener('mouseleave', () => {
      icons.forEach((icon) => {
        icon.style.transform = '';
      });
    });
  });

  // ─────────── IDENTITY PILLARS SPHERE INTERACTION (BILLBOARDED ORBIT) ───────────
  const idSphereViewport = document.getElementById('identitySphereViewport');
  const idSphereRing = document.getElementById('identitySphereRing');
  const idNodes = Array.from(document.querySelectorAll('.identity-sphere-node'));

  if (idSphereViewport && idSphereRing && idNodes.length > 0) {
    const totalNodes = idNodes.length;
    const stepRad = (2 * Math.PI) / totalNodes; // 90deg (π/2) for 4 nodes

    function getOrbitRadii() {
      const w = window.innerWidth;
      if (w < 480) {
        return { radiusX: 130, radiusY: 18 };
      }
      if (w < 768) {
        return { radiusX: 200, radiusY: 26 };
      }
      return { radiusX: 280, radiusY: 34 };
    }

    let { radiusX, radiusY } = getOrbitRadii();

    window.addEventListener('resize', () => {
      const radii = getOrbitRadii();
      radiusX = radii.radiusX;
      radiusY = radii.radiusY;
    });

    let currentAngle = 0;
    let targetAngle = 0;
    const idleSpeed = 0.0055; // radians per frame (~0.32 deg)
    let isHoveringNode = false;
    let isDraggingSphere = false;
    let startX = 0;
    let dragStartAngle = 0;

    // Normalize angle difference for shortest rotation around circle [-PI, PI]
    function shortestAngleDiff(target, current) {
      const twoPi = Math.PI * 2;
      let diff = (target - current) % twoPi;
      if (diff > Math.PI) diff -= twoPi;
      if (diff < -Math.PI) diff += twoPi;
      return diff;
    }

    idNodes.forEach((node, idx) => {
      // Node idx reaches front-center (angle = 0) when currentAngle = -idx * stepRad
      const nodeFrontAngle = -idx * stepRad;

      function focusNodeFront() {
        isHoveringNode = true;
        idNodes.forEach((n) => n.classList.remove('is-active'));
        node.classList.add('is-active');

        const diff = shortestAngleDiff(nodeFrontAngle, targetAngle);
        targetAngle += diff;
      }

      function unfocusNode() {
        isHoveringNode = false;
        node.classList.remove('is-active');
      }

      node.addEventListener('mouseenter', focusNodeFront);
      node.addEventListener('mouseleave', unfocusNode);
      node.addEventListener('focus', focusNodeFront);
      node.addEventListener('blur', unfocusNode);

      node.addEventListener('click', () => {
        const url = node.getAttribute('data-url');
        if (url) {
          window.location.href = url;
        }
      });

      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const url = node.getAttribute('data-url');
          if (url) {
            window.location.href = url;
          }
        }
      });
    });

    // Touch and drag support on viewport
    idSphereViewport.addEventListener('mousedown', (e) => {
      if (e.target.closest('.identity-sphere-node')) return;
      isDraggingSphere = true;
      startX = e.clientX;
      dragStartAngle = targetAngle;
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDraggingSphere) return;
      const deltaX = e.clientX - startX;
      targetAngle = dragStartAngle + (deltaX / radiusX) * 1.1;
    });

    window.addEventListener('mouseup', () => {
      isDraggingSphere = false;
    });

    idSphereViewport.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        if (e.target.closest('.identity-sphere-node')) return;
        isDraggingSphere = true;
        startX = e.touches[0].clientX;
        dragStartAngle = targetAngle;
      }
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (!isDraggingSphere || e.touches.length !== 1) return;
      const deltaX = e.touches[0].clientX - startX;
      targetAngle = dragStartAngle + (deltaX / radiusX) * 1.1;
    }, { passive: true });

    window.addEventListener('touchend', () => {
      isDraggingSphere = false;
    });

    function renderBillboardedOrbit() {
      if (!isHoveringNode && !isDraggingSphere) {
        targetAngle += idleSpeed;
      }

      // Smooth lerp damping toward target angle
      currentAngle += (targetAngle - currentAngle) * 0.08;

      idNodes.forEach((node, idx) => {
        const nodeAngle = currentAngle + idx * stepRad;
        const sinA = Math.sin(nodeAngle);
        const cosA = Math.cos(nodeAngle);

        // Orbital coordinates (X in [-radiusX, radiusX], Y in [-radiusY, radiusY])
        const x = radiusX * sinA;
        const y = radiusY * cosA;

        // Depth proxy: cosA is +1.0 at front-center, -1.0 at back-center
        const depth = cosA;
        const normDepth = (depth + 1) / 2; // [0.0 at back, 1.0 at front]

        // Depth-based scale: 0.64 at back -> 1.0 at front
        const baseScale = 0.64 + 0.36 * normDepth;
        const isActive = node.classList.contains('is-active');
        const activeMult = isActive ? 1.14 : 1.0;
        const finalScale = baseScale * activeMult;

        // Depth-based opacity: 0.38 at back -> 1.0 at front
        const opacity = 0.38 + 0.62 * Math.pow(normDepth, 1.15);

        // Z-Index: 0..80 based on depth, with boost for active front node
        const zIndex = Math.round(normDepth * 80) + (isActive ? 40 : 0);

        node.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0px) scale(${finalScale.toFixed(3)})`;
        node.style.opacity = opacity.toFixed(3);
        node.style.zIndex = zIndex;
      });

      requestAnimationFrame(renderBillboardedOrbit);
    }

    requestAnimationFrame(renderBillboardedOrbit);
  }

  // ─────────── BATCH 6 — FILM STRIP LAYOUT SYNCHRONIZATION ───────────
  const filmstripLayouts = document.querySelectorAll('.filmstrip-layout');

  filmstripLayouts.forEach((layout) => {
    const frameCards = Array.from(layout.querySelectorAll('.filmstrip-frame-card'));
    const detailItems = Array.from(layout.querySelectorAll('.filmstrip-detail-item'));
    const timelineDots = Array.from(layout.querySelectorAll('.timeline-dot'));
    const counterCurrent = layout.querySelector('.filmstrip-counter-current');

    if (frameCards.length === 0) return;

    function setActiveFrame(index) {
      // Update frame cards
      frameCards.forEach((card, idx) => {
        card.classList.toggle('is-active-frame', idx === index);
      });

      // Update side detail items
      detailItems.forEach((item) => {
        const itemIdx = parseInt(item.dataset.frameIndex, 10);
        item.classList.toggle('is-active', itemIdx === index);
      });

      // Update timeline dots
      timelineDots.forEach((dot) => {
        const dotIdx = parseInt(dot.dataset.frameTarget, 10);
        dot.classList.toggle('is-active', dotIdx === index);
      });

      // Update counter
      if (counterCurrent) {
        counterCurrent.textContent = String(index + 1).padStart(2, '0');
      }
    }

    // Scroll observer for film strip frames
    const frameObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.4) {
            const frameIdx = parseInt(entry.target.dataset.frameIndex, 10);
            if (!isNaN(frameIdx)) {
              setActiveFrame(frameIdx);
            }
          }
        });
      },
      {
        rootMargin: '-10% 0px -20% 0px',
        threshold: [0.4, 0.7]
      }
    );

    frameCards.forEach((card) => {
      frameObserver.observe(card);
    });

    // Timeline dots click navigation
    timelineDots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const targetIdx = parseInt(dot.dataset.frameTarget, 10);
        if (isNaN(targetIdx) || !frameCards[targetIdx]) return;

        setActiveFrame(targetIdx);
        frameCards[targetIdx].scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
      });
    });
  });
});
