<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="theme-color" content="#050a08" />
  <link rel="icon" type="image/svg+xml" href="./assets/wildcat-icon.svg" />
  <link rel="alternate icon" type="image/png" href="./assets/apple-touch-icon.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="./assets/apple-touch-icon.png" />
  <title>Wildcat Run Club • Woodland Intermediate</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Oswald:wght@600;700&display=swap" rel="stylesheet" />
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'system-ui', 'sans-serif'],
            broadcast: ['Oswald', 'Impact', 'sans-serif'],
          },
          colors: {
            woodland: {
              50: '#ecfdf5',
              100: '#d1fae5',
              400: '#34d399',
              500: '#10b981',
              600: '#0E6B38',
              700: '#09522B',
              800: '#063d20',
              900: '#042915',
            }
          }
        }
      }
    };
  </script>
  <style>
    /* [LOCKED FEATURE: HORIZONTAL OVERFLOW & BORDER LOCK] */
    html {
      overflow-x: clip;
      max-width: 100%;
      background-color: #050a08;
    }
    body {
      background: radial-gradient(circle at top center, #0a291a 0%, #07130e 45%, #050a08 100%);
      background-color: #050a08;
      color: #f8fafc;
      min-height: 100vh;
      min-height: 100dvh;
      max-width: 100%;
      overflow-x: clip;
      padding-top: env(safe-area-inset-top, 0px);
    }
    .glass-card {
      background: rgba(15, 29, 23, 0.85);
      backdrop-filter: blur(12px);
      border: 1.5px solid rgba(52, 211, 153, 0.42);
      box-sizing: border-box;
    }
    .glass-card-hover {
      transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .glass-card-hover:hover {
      transform: translateY(-2px);
      border-color: rgba(52, 211, 153, 0.72);
      box-shadow: 0 12px 28px -8px rgba(0, 0, 0, 0.65);
    }
    .podium-1 {
      background: linear-gradient(160deg, rgba(245, 158, 11, 0.24) 0%, rgba(15, 29, 23, 0.94) 60%);
      border: 2px solid rgba(251, 191, 36, 0.65);
      box-shadow: 0 0 35px -6px rgba(245, 158, 11, 0.32);
    }
    .podium-2 {
      background: linear-gradient(160deg, rgba(148, 163, 184, 0.22) 0%, rgba(15, 29, 23, 0.92) 65%);
      border: 1.5px solid rgba(203, 213, 225, 0.5);
    }
    .podium-3 {
      background: linear-gradient(160deg, rgba(217, 119, 6, 0.2) 0%, rgba(15, 29, 23, 0.92) 65%);
      border: 1.5px solid rgba(217, 119, 6, 0.5);
    }
    .status-pill-pending {
      background-color: #EFEFEF;
      color: #666666;
      border: 1.5px solid #cbd5e1;
    }
    .status-pill-yes {
      background-color: #D9EAD3;
      color: #274E13;
      border: 1.5px solid #6aa84f;
    }
    .status-pill-no {
      background-color: #F4CCCC;
      color: #741B47;
      border: 1.5px solid #e06666;
    }
    body.projector-mode .coach-only,
    body.projector-mode #toggle-timer-btn,
    body.projector-mode #timer-card-section {
      display: none !important;
    }
    body.firebase-viewer #header-btn-teacher {
      display: none !important;
    }
    @media (max-width: 767px) {
      main > header {
        flex-wrap: wrap;
        row-gap: 0.75rem;
      }
      main > header > div:first-child,
      main > header > div:last-child {
        flex-basis: 100%;
      }
      main > header > div:last-child {
        width: 100%;
        justify-content: flex-end;
      }
      #header-live-round-btn {
        display: none !important;
      }
    }
    body.projector-mode .status-btn {
      cursor: default !important;
      pointer-events: none;
    }
    body.timer-fullscreen-mode {
      overflow: hidden;
    }
    body.mobile-timer-dialog-open {
      overflow: hidden;
    }
    body.timer-fullscreen-mode > header,
    body.timer-fullscreen-mode > main > :not(#view-round) {
      display: none !important;
    }
    body.timer-fullscreen-mode #view-round {
      position: fixed;
      inset: 0;
      z-index: 45;
      margin: 0 !important;
      padding: 0.85rem 1.15rem !important;
      max-width: none !important;
      width: 100vw;
      height: 100vh;
      overflow: hidden;
      background: radial-gradient(circle at 63% 48%, #0e3b24 0%, #07130e 58%, #050a08 100%);
      display: grid !important;
      grid-template-columns: minmax(205px, 255px) minmax(0, 1fr) !important;
      grid-template-rows: minmax(0, 1fr) !important;
      gap: 1.15rem !important;
      align-items: center !important;
    }
    body.timer-fullscreen-mode #view-round > div:first-child,
    body.timer-fullscreen-mode #round-header-card,
    body.timer-fullscreen-mode #round-completed-banner,
    body.timer-fullscreen-mode #special-format-banner,
    body.timer-fullscreen-mode #podium-section {
      display: none !important;
    }
    body.timer-fullscreen-mode #podium-timer-wrapper {
      display: contents !important;
    }
    body.timer-fullscreen-mode #timer-card-section {
      grid-column: 2;
      grid-row: 1;
      max-width: none !important;
      width: 100% !important;
      height: 100%;
      max-height: 100%;
      justify-content: center;
      align-items: center;
      padding: 1.25rem 2.25rem !important;
      gap: 0.65rem !important;
      background: rgba(10, 24, 18, 0.72);
      border-color: rgba(52, 211, 153, 0.28);
    }
    body.timer-fullscreen-mode #timer-ring-box {
      width: min(54vh, 28rem) !important;
      height: min(54vh, 28rem) !important;
      margin: 0.15rem 0 !important;
    }
    body.timer-fullscreen-mode #fs-timer-phase-banner {
      padding: 0.45rem 1.35rem !important;
      max-width: 32rem !important;
    }
    body.timer-fullscreen-mode #fs-timer-phase-text {
      font-size: clamp(1.6rem, 3.6vh, 2.6rem) !important;
    }
    body.timer-fullscreen-mode #fs-timer-display-text {
      font-size: clamp(4.5rem, 11vh, 8rem) !important;
    }
    body.timer-fullscreen-mode #combined-podium-standings-card {
      grid-column: 1;
      grid-row: 1;
      display: flex !important;
      flex-direction: column;
      width: 100%;
      height: 100%;
      max-height: 100%;
      overflow: hidden;
      padding: 0.7rem !important;
      gap: 0.35rem !important;
      background: rgba(7, 17, 13, 0.88);
      opacity: 0.92;
    }
    body.timer-fullscreen-mode #combined-podium-standings-card:hover {
      opacity: 1;
    }
    body.timer-fullscreen-mode #combined-podium-standings-card > div:last-child {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      padding-top: 0 !important;
      border-top-width: 0 !important;
      gap: 0.45rem !important;
    }
    body.timer-fullscreen-mode #standings-list {
      overflow-y: auto;
      grid-template-columns: 1fr !important;
    }
    body.timer-fullscreen-mode .standings-entry-card .standings-pts-label,
    body.timer-fullscreen-mode .standings-entry-card .standings-class-pills,
    body.timer-fullscreen-mode .standings-entry-card .standings-progress-bar {
      display: none !important;
    }
    @media (max-width: 767px) {
      body.timer-fullscreen-mode {
        overflow: auto;
      }
      body.timer-fullscreen-mode #view-round {
        height: auto;
        min-height: 100vh;
        overflow-y: auto;
        display: flex !important;
        flex-direction: column !important;
        grid-template-columns: none !important;
        grid-template-rows: none !important;
      }
      body.timer-fullscreen-mode #timer-card-section {
        order: 1;
        height: auto;
      }
      body.timer-fullscreen-mode #combined-podium-standings-card {
        order: 2;
        height: auto;
        max-height: none;
      }
    }
    @keyframes feedbackPopIn {
      0% { opacity: 0; transform: translateY(14px) scale(0.95); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }
    .feedback-toast-enter {
      animation: feedbackPopIn 0.25s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    #mobile-timer-dialog {
      border: 0;
      padding: 0.5rem;
      width: min(96vw, 42rem);
      height: min(94dvh, 58rem);
      max-width: none;
      max-height: none;
      overflow: hidden;
      color: inherit;
      background: transparent;
    }
    #mobile-timer-dialog[open] {
      display: flex;
    }
    #mobile-timer-dialog::backdrop {
      background: rgba(0, 0, 0, 0.82);
      backdrop-filter: blur(5px);
    }
    #mobile-timer-dialog #timer-card-section {
      width: 100%;
      height: 100%;
      max-width: none;
      overflow-y: auto;
      justify-content: flex-start;
      padding: 1rem;
      gap: 0.75rem;
    }
    #mobile-timer-dialog #timer-ring-box {
      width: min(72vw, 31dvh, 18rem);
      height: min(72vw, 31dvh, 18rem);
      flex: 0 0 auto;
      margin: 0;
    }
    #mobile-timer-dialog.mobile-timer-fullscreen {
      width: 100vw;
      height: 100dvh;
      padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);
      border-radius: 0;
    }
    #mobile-timer-dialog.mobile-timer-fullscreen #timer-card-section {
      border-radius: 0;
    }
    @keyframes celebrationCardIn {
      0% { opacity: 0; transform: translateY(-20px) scale(0.92); }
      70% { opacity: 1; transform: translateY(3px) scale(1.015); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes celebrationProgressShrink {
      0% { width: 100%; }
      100% { width: 0%; }
    }
    .point-celebration-card {
      animation: celebrationCardIn 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .celebration-progress-bar {
      animation: celebrationProgressShrink 30s linear forwards;
    }
    /* [LOCKED FEATURE: MOBILE BOTTOM DOCK & LIVE ROUND PAW EFFECT] */
    @keyframes pawOutlineElectrifyTeacher {
      0% {
        stroke: #a7f3d0;
        stroke-width: 6.5;
        stroke-dashoffset: 0;
        filter: drop-shadow(0 0 6px rgba(167, 243, 208, 0.95)) drop-shadow(0 0 13px rgba(52, 211, 153, 0.72));
      }
      50% {
        stroke: #4ade80;
        stroke-width: 6;
        stroke-dashoffset: -50;
        filter: drop-shadow(0 0 5px rgba(74, 222, 128, 0.85)) drop-shadow(0 0 11px rgba(52, 211, 153, 0.62));
      }
      100% {
        stroke: #a7f3d0;
        stroke-width: 6.5;
        stroke-dashoffset: -100;
        filter: drop-shadow(0 0 6px rgba(167, 243, 208, 0.95)) drop-shadow(0 0 13px rgba(52, 211, 153, 0.72));
      }
    }
    @keyframes pawOutlineElectrifyStudent {
      0% {
        stroke: #6ee7b7;
        stroke-width: 5.5;
        stroke-dashoffset: 0;
        filter: drop-shadow(0 0 3px rgba(110, 231, 183, 0.55));
      }
      50% {
        stroke: #34d399;
        stroke-width: 5;
        stroke-dashoffset: -50;
        filter: drop-shadow(0 0 2px rgba(52, 211, 153, 0.42));
      }
      100% {
        stroke: #6ee7b7;
        stroke-width: 5.5;
        stroke-dashoffset: -100;
        filter: drop-shadow(0 0 3px rgba(110, 231, 183, 0.55));
      }
    }
    .paw-outline-electrified-teacher {
      stroke-dasharray: 24 76;
      stroke-linecap: round;
      stroke-linejoin: round;
      animation: pawOutlineElectrifyTeacher 3.8s linear infinite;
    }
    .paw-outline-electrified-student {
      stroke-dasharray: 20 80;
      stroke-linecap: round;
      stroke-linejoin: round;
      animation: pawOutlineElectrifyStudent 5.4s linear infinite;
    }
    .paw-lit-active {
      color: #4ade80 !important;
      background: linear-gradient(135deg, #064e3b 0%, #0E6B38 55%, #065f46 100%) !important;
      border-color: #6ee7b7 !important;
      box-shadow:
        0 0 22px 2px rgba(74, 222, 128, 0.72),
        0 0 38px 6px rgba(16, 185, 129, 0.42),
        inset 0 0 12px rgba(167, 243, 208, 0.35) !important;
      filter: drop-shadow(0 0 10px rgba(74, 222, 128, 0.85));
      transition: all 0.2s ease;
    }
    .paw-lit-active #live-round-paw-svg {
      color: #a7f3d0 !important;
      filter: drop-shadow(0 0 8px rgba(110, 231, 183, 0.95));
    }
    .paw-lit-active #live-round-paw-outline {
      animation: none !important;
      stroke: none !important;
      filter: none !important;
    }
    .ql-live-round-pill {
      background: linear-gradient(135deg, #071910 0%, #092919 55%, #06150e 100%);
      color: #a7f3d0;
      border: 1px solid rgba(110, 231, 183, 0.72);
      box-shadow:
        0 0 14px -1px rgba(52, 211, 153, 0.55),
        0 0 24px -4px rgba(16, 185, 129, 0.35),
        inset 0 0 8px rgba(167, 243, 208, 0.22);
    }
    @keyframes headerLogoFrameGlow {
      0% {
        border-color: rgba(110, 231, 183, 0.52);
        box-shadow:
          0 0 14px -2px rgba(52, 211, 153, 0.42),
          0 0 24px -6px rgba(16, 185, 129, 0.25),
          inset 0 0 8px rgba(167, 243, 208, 0.16);
      }
      50% {
        border-color: rgba(167, 243, 208, 0.9);
        box-shadow:
          0 0 22px 1px rgba(74, 222, 128, 0.65),
          0 0 36px -3px rgba(16, 185, 129, 0.4),
          inset 0 0 13px rgba(167, 243, 208, 0.28);
      }
      100% {
        border-color: rgba(110, 231, 183, 0.52);
        box-shadow:
          0 0 14px -2px rgba(52, 211, 153, 0.42),
          0 0 24px -6px rgba(16, 185, 129, 0.25),
          inset 0 0 8px rgba(167, 243, 208, 0.16);
      }
    }
    .header-logo-frame-glow {
      animation: headerLogoFrameGlow 12s ease-in-out infinite;
    }
    @media (max-width: 767px) {
      body:not(.timer-fullscreen-mode) {
        padding-bottom: calc(4.35rem + env(safe-area-inset-bottom, 0px));
      }
    }
    .bottom-page-end-marker {
      display: flex;
      align-items: center;
      justify-content: center;
      margin-top: 0.75rem;
      padding-top: 0.25rem;
      padding-bottom: 0.25rem;
    }
    .bottom-page-end-marker::before {
      content: '';
      height: 1px;
      width: 6.5rem;
      background: linear-gradient(90deg, transparent, rgba(52, 211, 153, 0.2), transparent);
    }
    @keyframes coinGentleSway {
      0% { transform: rotateY(-28deg); }
      50% { transform: rotateY(28deg); }
      100% { transform: rotateY(-28deg); }
    }
    .leaderboard-coin-wrap {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      perspective: 360px;
      cursor: pointer;
    }
    .leaderboard-coin-spin {
      position: relative;
      display: inline-block;
      transform-style: preserve-3d;
      animation: coinGentleSway 5.5s ease-in-out infinite;
      will-change: transform;
    }
    .leaderboard-coin-wrap:hover .leaderboard-coin-spin,
    .leaderboard-coin-wrap:focus-within .leaderboard-coin-spin {
      animation-play-state: paused;
    }
    .coin-layer {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
    }
    .coin-layer-front {
      transform: translateZ(2.6px);
      backface-visibility: hidden;
    }
    .coin-layer-mid-1 {
      transform: translateZ(1.3px);
      filter: brightness(0.62) saturate(1.15);
    }
    .coin-layer-mid-2 {
      transform: translateZ(0px);
      filter: brightness(0.5) saturate(1.2);
    }
    .coin-layer-mid-3 {
      transform: translateZ(-1.3px);
      filter: brightness(0.62) saturate(1.15);
    }
    .coin-layer-back {
      transform: rotateY(180deg) translateZ(2.6px);
      backface-visibility: hidden;
    }
    .leaderboard-coin-tooltip {
      position: absolute;
      bottom: calc(100% + 10px);
      left: 50%;
      transform: translateX(-50%) translateY(4px);
      width: max-content;
      max-width: 210px;
      padding: 0.45rem 0.65rem;
      border-radius: 0.75rem;
      background: rgba(7, 19, 14, 0.97);
      border: 1px solid rgba(52, 211, 153, 0.5);
      box-shadow: 0 12px 28px -6px rgba(0, 0, 0, 0.85);
      text-align: center;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.16s ease, transform 0.16s ease, visibility 0.16s ease;
      z-index: 60;
    }
    .leaderboard-coin-tooltip::after {
      content: '';
      position: absolute;
      top: 100%;
      left: 50%;
      transform: translateX(-50%);
      border-width: 6px;
      border-style: solid;
      border-color: rgba(52, 211, 153, 0.55) transparent transparent transparent;
    }
    .leaderboard-coin-wrap:hover .leaderboard-coin-tooltip,
    .leaderboard-coin-wrap:focus-within .leaderboard-coin-tooltip {
      opacity: 1;
      visibility: visible;
      transform: translateX(-50%) translateY(0);
    }
    ::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }
    ::-webkit-scrollbar-track {
      background: #07130e;
    }
    ::-webkit-scrollbar-thumb {
      background: #1e3a2f;
      border-radius: 4px;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: #0E6B38;
    }
    @media (min-width: 1024px) {
      .lg\:grid-cols-13 {
        grid-template-columns: repeat(13, minmax(0, 1fr));
      }
    }
    .finish-cards-track {
      scroll-snap-type: x mandatory;
      scroll-behavior: smooth;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }
    .finish-cards-track::-webkit-scrollbar {
      display: none;
    }
    .finish-snap-card {
      scroll-snap-align: center;
      scroll-snap-stop: always;
    }
    .podium-deck-track {
      scroll-snap-type: x mandatory;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }
    .podium-deck-track::-webkit-scrollbar {
      display: none;
    }
    .podium-deck-card {
      scroll-snap-align: center;
      scroll-snap-stop: always;
      aspect-ratio: 3 / 4;
      min-height: 18.5rem;
      max-height: 23.5rem;
      border-radius: 1.35rem;
      position: relative;
      overflow: hidden;
      letter-spacing: normal;
      word-spacing: normal;
      transition: transform 0.14s ease-out, opacity 0.14s ease-out, box-shadow 0.14s ease-out, border-color 0.14s ease-out;
    }
    .podium-deck-card * {
      letter-spacing: normal;
      word-spacing: normal;
    }
    .podium-deck-card::before {
      content: '';
      position: absolute;
      inset: 0.4rem;
      border-radius: 1rem;
      border: 1px solid rgba(255, 255, 255, 0.16);
      pointer-events: none;
    }
    .podium-deck-card.is-prominent {
      transform: translateY(-3px) scale(1.01);
      opacity: 1;
      box-shadow: 0 18px 34px -10px rgba(0, 0, 0, 0.78), 0 0 22px -6px rgba(251, 191, 36, 0.28);
      z-index: 20;
    }
    .podium-deck-card.is-peeking {
      transform: scale(0.95);
      opacity: 0.78;
      z-index: 10;
    }
    .podium-deck-card.is-peeking-left,
    .podium-deck-card.is-peeking-right {
      transform: scale(0.95);
      opacity: 0.78;
      z-index: 10;
    }
    @media (min-width: 768px) {
      .podium-deck-card {
        min-height: 20.5rem;
        max-height: 25.5rem;
      }
      .podium-deck-card.is-prominent {
        transform: translateY(-4px) scale(1.015);
      }
      .podium-deck-card.is-peeking,
      .podium-deck-card.is-peeking-left,
      .podium-deck-card.is-peeking-right {
      transform: scale(0.97);
      opacity: 0.88;
    }
    }
    .why-pillar-active {
      border-color: rgba(52, 211, 153, 0.85) !important;
      box-shadow: 0 14px 32px -10px rgba(16, 185, 129, 0.35);
      background: linear-gradient(160deg, rgba(16, 185, 129, 0.14) 0%, rgba(15, 29, 23, 0.92) 65%);
    }
    @media (min-width: 1024px) and (min-height: 800px) {
      #view-whywerun [data-why-card] {
        min-height: clamp(11rem, 21vh, 15rem);
        padding: clamp(1rem, 2vh, 1.5rem);
      }
      #view-whywerun [data-why-card] > div:first-child,
      #view-whywerun [data-why-card] > div:last-child {
        font-size: clamp(0.75rem, 1.5vh, 1rem);
      }
      #view-whywerun [data-why-card] > .font-broadcast {
        font-size: clamp(1.5rem, 2.8vh, 2rem);
        line-height: 1.15;
      }
      #view-whywerun [data-why-card] > p {
        font-size: clamp(0.8rem, 1.7vh, 1.05rem);
      }
    }
    .ql-checkin-scroll {
      max-height: 12.5rem;
      overflow-y: auto;
      scrollbar-width: thin;
    }
    @keyframes mobileSplashFadeOut {
      0% { opacity: 1; }
      100% { opacity: 0; }
    }
    .mobile-opening-splash {
      background: #040906;
    }
    .mobile-opening-splash.is-fading {
      animation: mobileSplashFadeOut 0.28s ease-out forwards;
      pointer-events: none;
    }
  </style>
</head>
<body class="antialiased selection:bg-emerald-500 selection:text-white">

  <!-- MOBILE-ONLY OPENING SPLASH SCREEN (< md) -->
  <div id="mobile-opening-splash" aria-hidden="true" class="md:hidden fixed inset-0 z-[80] mobile-opening-splash hidden">
    <canvas id="mobile-opening-canvas" class="block w-full h-full"></canvas>
  </div>

  <!-- TOAST CONTAINER -->
  <div id="toast-container" class="fixed bottom-24 md:bottom-4 right-4 z-[70] flex flex-col gap-2 max-w-sm pointer-events-none"></div>

  <!-- MOBILE-ONLY PROFILE NAVIGATION CONFIRMATION POP-UP (< md) -->
  <div id="mobile-profile-confirm-modal" onclick="closeMobileProfileConfirm()" class="hidden md:hidden fixed inset-0 z-[75] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
    <div onclick="event.stopPropagation()" class="glass-card border-2 border-emerald-400/55 rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
      <div class="space-y-1">
        <div id="mobile-profile-confirm-eyebrow" class="text-[10px] font-black uppercase tracking-widest text-amber-300">Open Profile?</div>
        <h3 id="mobile-profile-confirm-title" class="font-broadcast text-2xl text-white uppercase leading-tight">VIEW CLASSROOM PROFILE</h3>
        <p id="mobile-profile-confirm-desc" class="text-xs text-slate-300 leading-relaxed">Open this profile now so you don't navigate there by mistake while browsing.</p>
      </div>
      <div class="flex items-center justify-end gap-2 pt-1">
        <button type="button" onclick="closeMobileProfileConfirm()" class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-extrabold cursor-pointer transition">
          Stay Here
        </button>
        <button type="button" id="mobile-profile-confirm-proceed-btn" onclick="confirmMobileProfileNavigation()" class="px-4 py-2 rounded-xl bg-[#0E6B38] hover:bg-emerald-500 text-white border border-emerald-400/50 text-xs font-extrabold uppercase tracking-wider cursor-pointer transition">
          Open Profile →
        </button>
      </div>
    </div>
  </div>

  <!-- [LOCKED FEATURE: MOBILE BOTTOM NAVIGATION DOCK (< md)] -->
  <nav id="mobile-bottom-dock" aria-label="Mobile Quick Navigation" style="bottom: calc(0.1875rem + env(safe-area-inset-bottom, 0px)); touch-action: manipulation;" class="md:hidden fixed inset-x-3.5 z-40 rounded-2xl bg-[#07160f]/95 backdrop-blur-xl border border-emerald-400/35 shadow-[0_14px_34px_-6px_rgba(0,0,0,0.88)] px-2 py-1.5 transition-all duration-200 ease-out will-change-transform">
    <div class="grid grid-cols-5 items-center gap-1">
      <button
        id="bottom-nav-quicklook"
        type="button"
        onclick="switchTab('quicklook')"
        class="h-12 min-w-0 px-1 rounded-xl text-slate-300 hover:text-white hover:bg-slate-900/90 border border-transparent flex flex-col items-center justify-center gap-0.5 transition duration-150 cursor-pointer active:scale-95"
      >
        <span class="text-sm leading-none">⚡</span>
        <span class="text-[9px] font-extrabold uppercase tracking-tight leading-none truncate max-w-full">Quick Look</span>
      </button>

      <button
        id="bottom-nav-trends"
        type="button"
        onclick="switchTab('trends')"
        class="h-12 min-w-0 px-1 rounded-xl text-slate-300 hover:text-white hover:bg-slate-900/90 border border-transparent flex flex-col items-center justify-center gap-0.5 transition duration-150 cursor-pointer active:scale-95"
      >
        <span class="text-sm leading-none">📈</span>
        <span class="text-[9px] font-extrabold uppercase tracking-tight leading-none truncate max-w-full">Trends</span>
      </button>

      <button
        id="bottom-nav-liveround"
        type="button"
        onclick="openCurrentRoundWithTimer()"
        class="relative overflow-hidden h-14 min-w-0 px-1.5 -my-1 rounded-2xl bg-gradient-to-br from-[#071910] via-[#092919] to-[#06150e] hover:from-[#0a2417] hover:to-[#081d14] text-emerald-100 border border-emerald-400/55 shadow-[0_0_16px_-2px_rgba(52,211,153,0.42),0_10px_22px_-6px_rgba(0,0,0,0.9)] flex flex-col items-center justify-center gap-0.5 transition cursor-pointer active:scale-95"
      >
        <svg id="live-round-paw-svg" viewBox="0 0 100 100" class="relative z-10 w-7 h-7 shrink-0 text-[#063d20]" fill="currentColor" aria-hidden="true">
          <path id="live-round-paw-outline" pathLength="100" class="paw-outline-electrified-teacher" fill="none" d="M27.5 45.2 C25.5 36.2, 21.5 29.8, 15.8 31 C10.6 32.2, 7 36.4, 7 44 C7 52.6, 12.6 59.6, 18.8 60 C21.2 60.1, 23.2 59.3, 24.8 58.2 C20.8 63.4, 15.2 69.2, 16 77 C17 85, 25 90, 34 89 C41 88, 45 91, 53 92 C64 93, 73 89, 75 81 C76.6 74.6, 72.6 68.6, 68.4 62.6 C70.5 63.8, 73.2 64.2, 75.8 63.1 C82.2 64.8, 89 60.5, 92 53 C95 44, 92 36, 86 35 C81.4 34.1, 77 36.1, 74.1 39.8 C76.4 36.8, 77.7 33.8, 78 31 C79 21, 74 13, 67 12 C60.8 11.1, 55.8 16.5, 54.4 24.6 C53.4 29.6, 54.8 34.8, 57.6 38.8 C54.2 35.4, 51.4 32.2, 49.8 29.2 C49.4 19.6, 43.6 12.1, 37 13 C30.6 13.8, 25.8 19.6, 25.1 28.4 C24.9 31.2, 25.6 34.4, 27.1 37.6 C25.6 34.6, 23.8 32.2, 21.6 30.8 Z"/>
          <path d="M48 44 C53 43, 59 50, 65 58 C71 66, 77 73, 75 81 C73 89, 64 93, 53 92 C45 91, 41 88, 34 89 C25 90, 17 85, 16 77 C15 70, 22 65, 28 58 C35 50, 42 45, 48 44 Z"/>
          <path d="M16 31 C22 29, 27 36, 28 45 C29 53, 25 60, 19 60 C13 60, 7 53, 7 44 C7 36, 11 32, 16 31 Z"/>
          <path d="M37 13 C44 12, 50 20, 50 30 C50 39, 44 45, 37 45 C30 45, 25 38, 25 29 C25 20, 30 14, 37 13 Z"/>
          <path d="M67 12 C74 13, 79 21, 78 31 C77 40, 70 46, 63 45 C56 44, 53 36, 54 27 C55 18, 60 11, 67 12 Z"/>
          <path d="M86 35 C92 36, 95 44, 92 53 C89 61, 82 65, 76 63 C70 61, 68 53, 71 45 C74 37, 80 34, 86 35 Z"/>
        </svg>
        <span class="relative z-10 text-[9px] font-black uppercase tracking-tight leading-none truncate max-w-full">Live Round</span>
      </button>

      <button
        id="bottom-nav-badges"
        type="button"
        onclick="switchTab('badges')"
        class="h-12 min-w-0 px-1 rounded-xl text-slate-300 hover:text-white hover:bg-slate-900/90 border border-transparent flex flex-col items-center justify-center gap-0.5 transition duration-150 cursor-pointer active:scale-95"
      >
        <span class="text-sm leading-none">🏅</span>
        <span class="text-[9px] font-extrabold uppercase tracking-tight leading-none truncate max-w-full">Badges</span>
      </button>

      <button
        id="bottom-nav-more"
        type="button"
        onclick="toggleSidebar(true)"
        class="h-12 min-w-0 px-1 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-emerald-200 border border-emerald-500/30 flex flex-col items-center justify-center gap-0.5 transition cursor-pointer active:scale-95"
      >
        <svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0 text-emerald-300" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="15" y2="18" />
        </svg>
        <span class="text-[9px] font-extrabold uppercase tracking-tight leading-none truncate max-w-full">More</span>
      </button>
    </div>
  </nav>

  <button
    id="mobile-floating-timer-btn"
    type="button"
    onclick="openMobileTimerPopup()"
    aria-label="Open PE Run Timer"
    aria-haspopup="dialog"
    aria-controls="mobile-timer-dialog"
    aria-expanded="false"
    class="coach-only md:hidden fixed right-4 z-[45] inline-flex items-center gap-2 rounded-full bg-amber-400 px-4 py-3 text-sm font-black text-slate-950 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.8)] border-2 border-amber-200 cursor-pointer active:scale-95 transition"
    style="bottom: calc(5.5rem + env(safe-area-inset-bottom, 0px));"
  >
    <span aria-hidden="true">⏱</span>
    <span>Timer</span>
  </button>
  <dialog id="mobile-timer-dialog" aria-labelledby="mobile-timer-dialog-title">
    <div id="mobile-timer-dialog-content" class="w-full h-full">
      <h2 id="mobile-timer-dialog-title" class="sr-only">PE Run Timer</h2>
    </div>
  </dialog>

  <!-- PROJECTOR-READY POINT CELEBRATION OVERLAY -->
  <div id="point-celebration-overlay" onclick="closePointCelebration()" class="hidden fixed inset-0 z-[65] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6">
    <div id="point-celebration-card" onclick="event.stopPropagation()" class="point-celebration-card relative w-full max-w-2xl rounded-3xl bg-gradient-to-br from-[#0c2d1d] via-[#081d14] to-[#05100b] border-2 border-amber-400/75 shadow-[0_0_60px_-8px_rgba(16,185,129,0.55)] overflow-hidden">
      <button type="button" onclick="closePointCelebration()" aria-label="Close celebration" class="absolute top-3.5 right-3.5 w-9 h-9 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-emerald-500/35 text-slate-300 hover:text-white font-black flex items-center justify-center cursor-pointer transition">
        ✕
      </button>

      <div id="point-celebration-body" class="p-5 sm:p-7 space-y-4"></div>

      <div class="w-full h-1.5 bg-slate-950/90 overflow-hidden">
        <div id="point-celebration-progress" class="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-emerald-400"></div>
      </div>
    </div>
  </div>

  <!-- SLIDE-OUT SIDEBAR NAVIGATION DRAWER (RIGHT SLIDE ON MOBILE & DESKTOP) -->
  <div id="sidebar-backdrop" onclick="toggleSidebar(false)" class="hidden fixed inset-0 z-50 bg-black/85 transition-opacity"></div>

  <aside id="left-sidebar" aria-label="Sidebar Navigation" style="background-color: #06130d;" class="fixed inset-y-0 right-0 z-50 w-72 sm:w-80 bg-[#06130d] border-l border-emerald-500/35 shadow-2xl transform translate-x-full invisible transition-all duration-300 ease-out flex flex-col justify-between overflow-hidden">
    <div class="min-h-0 flex-1 p-4 sm:p-5 space-y-4 overflow-y-auto bg-[#06130d]">
      <div class="flex items-center justify-between pb-3 border-b border-emerald-500/20">
        <div class="flex items-center gap-2.5">
          <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0E6B38] to-[#084523] border border-emerald-400/50 flex items-center justify-center p-1">
            <svg viewBox="0 0 120 100" class="w-full h-full" aria-hidden="true">
              <path d="M8 14 H32 L42 62 L52 24 H68 L78 62 L88 14 H112 L92 88 H68 L60 54 L52 88 H28 Z" fill="#ffffff" stroke="#052e16" stroke-width="4" stroke-linejoin="round"/>
              <g transform="translate(76, 56) scale(0.9)">
                <ellipse cx="20" cy="24" rx="11" ry="9" fill="#0E6B38" stroke="#ffffff" stroke-width="2.5"/>
                <circle cx="8" cy="11" r="4.5" fill="#0E6B38" stroke="#ffffff" stroke-width="2"/>
                <circle cx="16" cy="6" r="4.5" fill="#0E6B38" stroke="#ffffff" stroke-width="2"/>
                <circle cx="25" cy="6" r="4.5" fill="#0E6B38" stroke="#ffffff" stroke-width="2"/>
                <circle cx="33" cy="11" r="4.5" fill="#0E6B38" stroke="#ffffff" stroke-width="2"/>
              </g>
            </svg>
          </div>
          <div>
            <div class="font-broadcast text-lg text-white leading-none tracking-wide uppercase">WILDCAT RUN CLUB</div>
            <div class="text-[10px] font-black uppercase tracking-widest text-emerald-400 mt-0.5">WOODLAND INTERMEDIATE</div>
          </div>
        </div>
        <button type="button" onclick="toggleSidebar(false)" aria-label="Close menu" class="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-bold flex items-center justify-center cursor-pointer">✕</button>
      </div>

      <div class="space-y-1">
        <button id="tab-btn-quicklook" type="button" onclick="switchTab('quicklook')" class="nav-tab-btn w-full h-10 px-3.5 rounded-xl text-sm font-extrabold flex items-center gap-3 transition cursor-pointer text-slate-300 hover:text-white hover:bg-slate-900/90">
          <span>⚡</span>
          <span>Quick Look</span>
        </button>
        <button id="tab-btn-whywerun" type="button" onclick="switchTab('whywerun')" class="nav-tab-btn w-full h-10 px-3.5 rounded-xl text-sm font-extrabold flex items-center gap-3 transition cursor-pointer text-slate-300 hover:text-white hover:bg-slate-900/90">
          <span>🏃</span>
          <span>Why We Run</span>
        </button>
        <button id="tab-btn-badges" type="button" onclick="switchTab('badges')" class="nav-tab-btn w-full h-10 px-3.5 rounded-xl text-sm font-extrabold flex items-center gap-3 transition cursor-pointer text-slate-300 hover:text-white hover:bg-slate-900/90">
          <span>🏅</span>
          <span>Badges &amp; Milestones</span>
        </button>
        <button id="tab-btn-trends" type="button" onclick="switchTab('trends')" class="nav-tab-btn w-full h-10 px-3.5 rounded-xl text-sm font-extrabold flex items-center gap-3 transition cursor-pointer text-slate-300 hover:text-white hover:bg-slate-900/90">
          <span>📈</span>
          <span>Trends &amp; Progress</span>
        </button>
        <button id="tab-btn-formats" type="button" onclick="switchTab('formats')" class="nav-tab-btn w-full h-10 px-3.5 rounded-xl text-sm font-extrabold flex items-center gap-3 transition cursor-pointer text-slate-300 hover:text-white hover:bg-slate-900/90">
          <span>🎮</span>
          <span>Round Formats</span>
        </button>
      </div>

      <div class="space-y-2 pt-3 border-t border-emerald-500/20">
        <div class="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Rounds</div>
        <div id="rounds-nav-container" class="space-y-1.5"></div>
      </div>

      <div class="space-y-2 pt-3 border-t border-emerald-500/20">
        <button id="classprofile-menu-btn" type="button" onclick="toggleClassroomProfileMenu()" aria-expanded="false" class="w-full px-3 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-extrabold text-slate-200 flex items-center justify-between cursor-pointer transition">
          <span>🏫 Classroom Profiles</span>
          <span id="classprofile-menu-chevron" class="transition-transform duration-200">⌄</span>
        </button>
        <div id="classprofile-dropdown-list" class="hidden space-y-1 pl-1 max-h-44 overflow-y-auto"></div>
      </div>

      <div class="pt-3 pb-1 text-center">
        <span class="px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/25 text-[11px] font-black uppercase tracking-widest text-emerald-300">#LifeintheW</span>
      </div>
    </div>
  </aside>

  <!-- MAIN CONTENT CONTAINER -->
  <main class="max-w-7xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 space-y-6">
    <header class="glass-card rounded-2xl px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <div class="header-logo-frame-glow w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-gradient-to-br from-[#0E6B38] to-[#084523] border border-emerald-400/50 flex items-center justify-center p-1.5 shrink-0">
          <svg viewBox="0 0 120 100" class="w-full h-full" aria-hidden="true">
            <path d="M8 14 H32 L42 62 L52 24 H68 L78 62 L88 14 H112 L92 88 H68 L60 54 L52 88 H28 Z" fill="#ffffff" stroke="#052e16" stroke-width="4" stroke-linejoin="round"/>
            <g transform="translate(76, 56) scale(0.9)">
              <ellipse cx="20" cy="24" rx="11" ry="9" fill="#0E6B38" stroke="#ffffff" stroke-width="2.5"/>
              <circle cx="8" cy="11" r="4.5" fill="#0E6B38" stroke="#ffffff" stroke-width="2"/>
              <circle cx="16" cy="6" r="4.5" fill="#0E6B38" stroke="#ffffff" stroke-width="2"/>
              <circle cx="25" cy="6" r="4.5" fill="#0E6B38" stroke="#ffffff" stroke-width="2"/>
              <circle cx="33" cy="11" r="4.5" fill="#0E6B38" stroke="#ffffff" stroke-width="2"/>
            </g>
          </svg>
        </div>
        <div class="min-w-0 inline-flex flex-col items-center text-center">
          <h1 class="font-broadcast text-2xl sm:text-4xl text-white leading-none tracking-wide uppercase truncate">WILDCAT RUN CLUB</h1>
          <div class="text-[10px] sm:text-xs font-black uppercase tracking-widest text-emerald-400 truncate mt-1">WOODLAND INTERMEDIATE</div>
        </div>
      </div>

      <div class="flex items-center gap-2 shrink-0 ml-auto">
        <button id="header-live-round-btn" type="button" onclick="openCurrentRoundWithTimer()" aria-label="Open Live Round" class="hidden md:inline-flex px-3 py-2 rounded-xl bg-[#0E6B38] hover:bg-emerald-500 text-white border border-emerald-400/45 text-xs font-extrabold uppercase tracking-wide items-center gap-1.5 transition cursor-pointer whitespace-nowrap">
          <span aria-hidden="true">⏱</span>
          <span id="header-live-round-label">Live Round</span>
        </button>
        <div class="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-950/90 border border-emerald-500/35" role="group" aria-label="Display Mode Toggle">
          <button id="header-btn-teacher" type="button" onclick="setDisplayMode(false)" title="Coach View" aria-label="Coach View" class="w-8 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer">
            <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
              <path d="M9 12h6" />
              <path d="M9 16h6" />
            </svg>
          </button>
          <button id="header-btn-student" type="button" onclick="setDisplayMode(true)" title="Student View" aria-label="Student View" class="w-8 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer">
            <svg viewBox="0 0 100 100" class="w-4 h-4" fill="currentColor" aria-hidden="true">
              <path d="M48 44 C53 43, 59 50, 65 58 C71 66, 77 73, 75 81 C73 89, 64 93, 53 92 C45 91, 41 88, 34 89 C25 90, 17 85, 16 77 C15 70, 22 65, 28 58 C35 50, 42 45, 48 44 Z"/>
              <path d="M16 31 C22 29, 27 36, 28 45 C29 53, 25 60, 19 60 C13 60, 7 53, 7 44 C7 36, 11 32, 16 31 Z"/>
              <path d="M37 13 C44 12, 50 20, 50 30 C50 39, 44 45, 37 45 C30 45, 25 38, 25 29 C25 20, 30 14, 37 13 Z"/>
              <path d="M67 12 C74 13, 79 21, 78 31 C77 40, 70 46, 63 45 C56 44, 53 36, 54 27 C55 18, 60 11, 67 12 Z"/>
              <path d="M86 35 C92 36, 95 44, 92 53 C89 61, 82 65, 76 63 C70 61, 68 53, 71 45 C74 37, 80 34, 86 35 Z"/>
            </svg>
          </button>
        </div>
        <button id="firebase-auth-button" type="button" onclick="toggleFirebaseAuth()" title="Sign in with an authorized coach Google account" class="px-2.5 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-emerald-200 border border-emerald-500/35 text-[10px] sm:text-xs font-extrabold transition cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-wait">
          Coach Mode
        </button>
        <button type="button" onclick="toggleSidebar(true)" class="hidden md:inline-flex px-3.5 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-emerald-200 border border-emerald-500/35 text-xs font-extrabold uppercase tracking-wider items-center gap-2 transition cursor-pointer">
          <span>☰</span>
          <span>Menu</span>
        </button>
      </div>
    </header>

    <!-- VIEW 1: QUICK LOOK -->
    <div id="view-quicklook" class="space-y-6">
      <div class="glass-card rounded-2xl p-4 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span class="text-[10px] font-black uppercase tracking-widest text-amber-300">Live Standings Snapshot</span>
            <h2 id="ql-active-round-title" class="font-broadcast text-2xl sm:text-4xl text-white mt-0.5 uppercase">ROUND 2 • BIG CAT TEAMS</h2>
          </div>
          <button id="ql-jump-round-btn" type="button" onclick="switchTab('round-2')" class="px-4 py-2 rounded-xl bg-[#0E6B38] hover:bg-emerald-500 text-white text-xs font-extrabold uppercase tracking-wider border border-emerald-400/45 transition cursor-pointer">
            Open Full Board →
          </button>
        </div>
        <div id="ql-top3-cards" class="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch"></div>
      </div>

      <!-- WEEKLY PE RUN PULSE & ROAR SPOTLIGHT SECTION (ABOVE GRADE POINTS & HOT STREAKS) -->
      <div class="glass-card rounded-2xl p-5 sm:p-6 border-emerald-400/35 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span class="text-xs sm:text-sm font-black uppercase tracking-widest text-amber-300">Woodland PE Highlights</span>
            <h3 class="font-broadcast text-2xl sm:text-3xl text-white mt-1 flex items-center gap-2.5">
              <span id="ql-roar-header-badge" class="inline-flex items-center shrink-0"></span>
              <span>R.O.A.R. LEADERS</span>
            </h3>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" onclick="openCurrentRoundWithTimer()" class="px-3.5 py-2 rounded-xl bg-[#0E6B38] hover:bg-emerald-500 text-white text-xs font-extrabold uppercase tracking-wider border border-emerald-400/40 transition cursor-pointer">
              ⏱ Launch Run Timer
            </button>
          </div>
        </div>
        <div id="ql-roar-leaders" class="grid grid-cols-1 sm:grid-cols-3 gap-3"></div>
      </div>

      <div class="glass-card rounded-2xl p-5 space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2">
          <h3 class="font-broadcast text-xl text-white uppercase">📋 CLASSROOM CHECK-IN STATUS</h3>
          <span class="text-xs text-slate-400 font-semibold">Tap any class to open its profile</span>
        </div>
        <div id="ql-checkin-summary" class="ql-checkin-scroll grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2"></div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="glass-card rounded-2xl p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="font-broadcast text-xl text-white inline-flex items-center gap-2">
              <svg viewBox="0 0 100 100" class="w-5 h-5 text-emerald-300 shrink-0" fill="currentColor" aria-hidden="true">
                <path d="M48 44 C53 43, 59 50, 65 58 C71 66, 77 73, 75 81 C73 89, 64 93, 53 92 C45 91, 41 88, 34 89 C25 90, 17 85, 16 77 C15 70, 22 65, 28 58 C35 50, 42 45, 48 44 Z"/>
                <path d="M16 31 C22 29, 27 36, 28 45 C29 53, 25 60, 19 60 C13 60, 7 53, 7 44 C7 36, 11 32, 16 31 Z"/>
                <path d="M37 13 C44 12, 50 20, 50 30 C50 39, 44 45, 37 45 C30 45, 25 38, 25 29 C25 20, 30 14, 37 13 Z"/>
                <path d="M67 12 C74 13, 79 21, 78 31 C77 40, 70 46, 63 45 C56 44, 53 36, 54 27 C55 18, 60 11, 67 12 Z"/>
                <path d="M86 35 C92 36, 95 44, 92 53 C89 61, 82 65, 76 63 C70 61, 68 53, 71 45 C74 37, 80 34, 86 35 Z"/>
              </svg>
              <span>TOTAL SEASON POINTS BY GRADE</span>
            </h3>
          </div>
          <div id="ql-grade-battle" class="space-y-2"></div>
        </div>

        <div class="glass-card rounded-2xl p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="font-broadcast text-xl text-white">🔥 ACTIVE HOT STREAKS</h3>
            <span class="text-xs font-bold text-slate-400">All-Time Best</span>
          </div>
          <div id="ql-streaks-list" class="space-y-2"></div>
        </div>
      </div>
    </div>

    <!-- VIEW 1B: WHY WE RUN -->
    <div id="view-whywerun" class="hidden space-y-6">
      <section class="glass-card rounded-2xl p-5 sm:p-7 border border-emerald-400/35 relative overflow-hidden space-y-5">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div class="space-y-2 max-w-3xl">
            <button id="whywerun-back-btn" data-back-button type="button" onclick="returnToHub()" class="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-extrabold text-slate-200 shrink-0 cursor-pointer">
              ← Quick Look
            </button>
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold uppercase tracking-wider">
              <svg viewBox="0 0 100 100" class="w-4 h-4 text-emerald-300 shrink-0" fill="currentColor" aria-hidden="true">
                <path d="M48 44 C53 43, 59 50, 65 58 C71 66, 77 73, 75 81 C73 89, 64 93, 53 92 C45 91, 41 88, 34 89 C25 90, 17 85, 16 77 C15 70, 22 65, 28 58 C35 50, 42 45, 48 44 Z"/>
                <path d="M16 31 C22 29, 27 36, 28 45 C29 53, 25 60, 19 60 C13 60, 7 53, 7 44 C7 36, 11 32, 16 31 Z"/>
                <path d="M37 13 C44 12, 50 20, 50 30 C50 39, 44 45, 37 45 C30 45, 25 38, 25 29 C25 20, 30 14, 37 13 Z"/>
                <path d="M67 12 C74 13, 79 21, 78 31 C77 40, 70 46, 63 45 C56 44, 53 36, 54 27 C55 18, 60 11, 67 12 Z"/>
                <path d="M86 35 C92 36, 95 44, 92 53 C89 61, 82 65, 76 63 C70 61, 68 53, 71 45 C74 37, 80 34, 86 35 Z"/>
              </svg>
              <span>Woodland Intermediate PE</span>
            </div>
            <h2 class="font-broadcast text-3xl sm:text-5xl text-white leading-none uppercase">WHY WE RUN</h2>
            <p class="text-sm sm:text-base text-slate-200 leading-relaxed">
              Running in PE wakes up your body, clears your mind, and steadies your mood so you carry healthier habits into life outside of class.
            </p>
          </div>
          <div class="rounded-2xl bg-slate-950/85 border border-emerald-400/35 p-4 flex items-center gap-4 shrink-0">
            <div class="w-14 h-14 rounded-2xl bg-[#0E6B38] border border-emerald-300/50 flex items-center justify-center text-white shadow-lg">
              <svg viewBox="0 0 100 100" class="w-9 h-9" fill="currentColor" aria-label="Wildcat Paw Print">
                <path d="M48 44 C53 43, 59 50, 65 58 C71 66, 77 73, 75 81 C73 89, 64 93, 53 92 C45 91, 41 88, 34 89 C25 90, 17 85, 16 77 C15 70, 22 65, 28 58 C35 50, 42 45, 48 44 Z"/>
                <path d="M16 31 C22 29, 27 36, 28 45 C29 53, 25 60, 19 60 C13 60, 7 53, 7 44 C7 36, 11 32, 16 31 Z"/>
                <path d="M37 13 C44 12, 50 20, 50 30 C50 39, 44 45, 37 45 C30 45, 25 38, 25 29 C25 20, 30 14, 37 13 Z"/>
                <path d="M67 12 C74 13, 79 21, 78 31 C77 40, 70 46, 63 45 C56 44, 53 36, 54 27 C55 18, 60 11, 67 12 Z"/>
                <path d="M86 35 C92 36, 95 44, 92 53 C89 61, 82 65, 76 63 C70 61, 68 53, 71 45 C74 37, 80 34, 86 35 Z"/>
              </svg>
            </div>
            <div>
              <div class="text-[11px] font-extrabold uppercase tracking-widest text-amber-300">Daily PE Run</div>
              <div class="font-broadcast text-2xl text-white">STEADY RUN PACE</div>
              <div class="text-xs font-bold text-emerald-300">Contributes to 60 daily active minutes</div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <button type="button" data-why-card="physical" onclick="openWhyWeRunModal('physical')" class="glass-card glass-card-hover rounded-2xl p-4 text-left space-y-1.5 cursor-pointer">
            <div class="text-xs font-black uppercase tracking-wider text-emerald-400">💪 Physical Health</div>
            <div class="font-broadcast text-2xl text-white">STRONGER HEART &amp; BODY</div>
            <p class="text-xs text-slate-300 leading-relaxed">Builds heart stamina, leg strength, and healthy bones toward 60 active minutes a day.</p>
            <div class="text-[11px] font-extrabold text-emerald-300 pt-0.5">Tap to explore →</div>
          </button>
          <button type="button" data-why-card="mind" onclick="openWhyWeRunModal('mind')" class="glass-card glass-card-hover rounded-2xl p-4 text-left space-y-1.5 cursor-pointer">
            <div class="text-xs font-black uppercase tracking-wider text-sky-400">🧠 How We Think</div>
            <div class="font-broadcast text-2xl text-white">BETTER FOCUS &amp; MEMORY</div>
            <p class="text-xs text-slate-300 leading-relaxed">Boosts blood flow and brain alertness so your mind feels fresh and ready.</p>
            <div class="text-[11px] font-extrabold text-sky-300 pt-0.5">Tap to explore →</div>
          </button>
          <button type="button" data-why-card="mood" onclick="openWhyWeRunModal('mood')" class="glass-card glass-card-hover rounded-2xl p-4 text-left space-y-1.5 cursor-pointer">
            <div class="text-xs font-black uppercase tracking-wider text-amber-300">💛 How We Feel</div>
            <div class="font-broadcast text-2xl text-white">STEADIER MOOD &amp; CALM</div>
            <p class="text-xs text-slate-300 leading-relaxed">Gives extra energy and stress a healthy outlet for a calmer, steadier mood.</p>
            <div class="text-[11px] font-extrabold text-amber-300 pt-0.5">Tap to explore →</div>
          </button>
          <button type="button" data-why-card="academics" onclick="openWhyWeRunModal('academics')" class="glass-card glass-card-hover rounded-2xl p-4 text-left space-y-1.5 cursor-pointer">
            <div class="text-xs font-black uppercase tracking-wider text-purple-300">📚 Academics</div>
            <div class="font-broadcast text-2xl text-white">READY FOR CLASSWORK</div>
            <p class="text-xs text-slate-300 leading-relaxed">Supports steady concentration in reading, math, and group learning back in class.</p>
            <div class="text-[11px] font-extrabold text-purple-300 pt-0.5">Tap to explore →</div>
          </button>
          <button type="button" data-why-card="self" onclick="openWhyWeRunModal('self')" class="glass-card glass-card-hover rounded-2xl p-4 text-left space-y-1.5 cursor-pointer">
            <div class="text-xs font-black uppercase tracking-wider text-lime-300">🌟 Treating Yourself Well</div>
            <div class="font-broadcast text-2xl text-white">EFFORT OVER SPEED</div>
            <p class="text-xs text-slate-300 leading-relaxed">Honest personal pacing and perseverance matter more than racing others.</p>
            <div class="text-[11px] font-extrabold text-lime-300 pt-0.5">Tap to explore →</div>
          </button>
          <button type="button" data-why-card="others" onclick="openWhyWeRunModal('others')" class="glass-card glass-card-hover rounded-2xl p-4 text-left space-y-1.5 cursor-pointer">
            <div class="text-xs font-black uppercase tracking-wider text-rose-300">🤝 Treating Others Well</div>
            <div class="font-broadcast text-2xl text-white">INCLUSIVE PRIDE SPIRIT</div>
            <p class="text-xs text-slate-300 leading-relaxed">Cheering classmates on and sharing space builds a welcoming track for everyone.</p>
            <div class="text-[11px] font-extrabold text-rose-300 pt-0.5">Tap to explore →</div>
          </button>
        </div>
      </section>
    </div>

    <!-- EXPANDED PILLAR POP-UP MODAL (LARGE CENTERED DIALOG, NOT FULL SCREEN) -->
    <div id="why-pillar-modal" onclick="closeWhyWeRunModal()" class="hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
      <div onclick="event.stopPropagation()" class="glass-card border-2 border-emerald-400/55 rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 space-y-5 shadow-2xl">
        <div class="flex items-start justify-between gap-4">
          <div class="space-y-1 min-w-0">
            <div id="why-modal-category" class="text-xs font-black uppercase tracking-wider text-emerald-400">💪 Physical Health</div>
            <h3 id="why-modal-title" class="font-broadcast text-2xl sm:text-4xl text-white leading-tight uppercase break-words">STRONGER HEART &amp; BODY</h3>
          </div>
          <button type="button" onclick="closeWhyWeRunModal()" aria-label="Close modal" class="w-10 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-black flex items-center justify-center shrink-0 cursor-pointer transition">
            ✕
          </button>
        </div>

        <p id="why-modal-summary" class="text-sm sm:text-base text-slate-200 leading-relaxed"></p>

        <div class="rounded-2xl bg-slate-950/85 border border-emerald-500/30 p-4 sm:p-5 space-y-2.5">
          <div class="text-xs font-black uppercase tracking-wider text-emerald-300">Life outside of PE</div>
          <ul id="why-modal-outside-list" class="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed list-disc pl-5"></ul>
        </div>
      </div>
    </div>

    <!-- STUDENT ROUND FORMAT INFO POP-UP MODAL -->
    <div id="student-format-modal" onclick="closeStudentFormatModal()" class="hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
      <div onclick="event.stopPropagation()" class="glass-card border-2 border-emerald-400/55 rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 space-y-5 shadow-2xl">
        <div class="flex items-start justify-between gap-4">
          <div class="space-y-1 min-w-0">
            <div id="student-format-modal-badge" class="text-xs font-black uppercase tracking-wider text-emerald-400">🐅 Duo Squads</div>
            <h3 id="student-format-modal-title" class="font-broadcast text-2xl sm:text-4xl text-white leading-tight uppercase break-words">BIG CAT TEAMS</h3>
          </div>
          <button type="button" onclick="closeStudentFormatModal()" aria-label="Close format info modal" class="w-10 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-black flex items-center justify-center shrink-0 cursor-pointer transition">
            ✕
          </button>
        </div>

        <p id="student-format-modal-summary" class="text-sm sm:text-base text-slate-200 leading-relaxed"></p>

        <div class="rounded-2xl bg-slate-950/85 border border-emerald-500/30 p-4 sm:p-5 space-y-2.5">
          <div class="text-xs font-black uppercase tracking-wider text-emerald-300">How It Works for Wildcats</div>
          <ul id="student-format-modal-tips" class="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed list-disc pl-5"></ul>
        </div>
      </div>
    </div>

    <!-- VIEW 2: ACTIVE ROUND LEADERBOARD -->
    <div id="view-round" class="hidden space-y-4 w-full max-w-full overflow-x-clip min-w-0">
      <div id="round-header-card" class="glass-card rounded-2xl px-4 py-3.5 sm:px-6 sm:py-4 space-y-3 w-full max-w-full min-w-0">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span id="round-format-badge" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm font-black uppercase tracking-wider bg-[#0E6B38] text-emerald-100 border border-emerald-400/55 shadow-sm">
            SEASON ’26–’27
          </span>
          <button type="button" id="spotlight-back-btn" onclick="returnToSpotlightFromRound()" class="hidden px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/50 transition cursor-pointer">
            🔦 Back to Spotlight
          </button>
        </div>
        <div class="space-y-1 w-full">
          <h2 id="round-main-title" class="font-broadcast text-2xl sm:text-4xl text-white leading-tight break-words flex items-center gap-2.5 flex-wrap">
            ROUND 2 • BIG CAT TEAMS
          </h2>
          <p id="round-subtitle" class="text-xs sm:text-sm text-slate-300 leading-relaxed break-words">
            Each Big Cat squad pairs two class periods together for combined points.
          </p>
        </div>

        <div class="coach-only flex flex-wrap items-center gap-1.5 pt-1">
          <button id="show-timer-btn" type="button" aria-controls="timer-card-section" aria-pressed="false" onclick="toggleTimerPanel()" class="hidden px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/50 transition cursor-pointer">
            ⏱️ Show Timer
          </button>
          <button id="toggle-complete-round-btn" type="button" onclick="toggleRoundCompleted()" class="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/50 transition cursor-pointer">
            🏁 Complete Round
          </button>
          <button id="delete-round-btn" type="button" onclick="deleteCurrentRound()" class="hidden px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-rose-950/80 hover:bg-rose-900 text-rose-200 border border-rose-500/40 transition cursor-pointer">
            🗑️ Delete Round
          </button>
        </div>
      </div>

      <div id="round-completed-banner" class="hidden glass-card border-2 border-amber-400/50 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-amber-950/25">
        <div class="flex items-center gap-2.5">
          <span class="text-2xl">🏁</span>
          <div>
            <div id="round-completed-title" class="font-broadcast text-lg sm:text-xl text-amber-300 uppercase leading-tight">ROUND COMPLETED • SCORES LOCKED</div>
            <div id="round-completed-meta" class="text-xs text-slate-300 font-semibold">Historical points and streaks remain saved for Trends &amp; All-Time Totals.</div>
          </div>
        </div>
        <button type="button" onclick="toggleRoundCompleted()" class="coach-only px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider cursor-pointer transition">
          🔓 Reopen Round
        </button>
      </div>

      <section id="round-recap" class="hidden glass-card rounded-2xl p-4 sm:p-6 space-y-3" aria-labelledby="round-recap-title">
        <h3 id="round-recap-title" class="font-broadcast text-2xl sm:text-3xl text-white uppercase">Round Recap</h3>
        <div id="round-recap-highlights" class="grid grid-cols-1 sm:grid-cols-2 gap-3"></div>
        <p id="round-recap-history-note" class="text-xs text-slate-400"></p>
        <div id="standings-progress" class="space-y-3 pt-3 border-t border-emerald-500/20">
          <h4 class="font-broadcast text-xl sm:text-2xl text-white uppercase">Standings over time</h4>
          <div id="standings-progress-content"></div>
        </div>
      </section>

      <div id="special-format-banner" class="hidden"></div>

      <div id="podium-timer-wrapper" class="grid grid-cols-1 gap-5 items-stretch">
        <section id="timer-card-section" class="glass-card rounded-2xl p-5 sm:p-8 flex flex-col items-center justify-center space-y-5 max-w-4xl w-full mx-auto">
          <div class="w-full flex items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold uppercase tracking-widest text-amber-400">
              <svg viewBox="0 0 100 100" class="w-4 h-4 text-amber-300 shrink-0" fill="currentColor" aria-hidden="true">
                <path d="M48 44 C53 43, 59 50, 65 58 C71 66, 77 73, 75 81 C73 89, 64 93, 53 92 C45 91, 41 88, 34 89 C25 90, 17 85, 16 77 C15 70, 22 65, 28 58 C35 50, 42 45, 48 44 Z"/>
                <path d="M16 31 C22 29, 27 36, 28 45 C29 53, 25 60, 19 60 C13 60, 7 53, 7 44 C7 36, 11 32, 16 31 Z"/>
                <path d="M37 13 C44 12, 50 20, 50 30 C50 39, 44 45, 37 45 C30 45, 25 38, 25 29 C25 20, 30 14, 37 13 Z"/>
                <path d="M67 12 C74 13, 79 21, 78 31 C77 40, 70 46, 63 45 C56 44, 53 36, 54 27 C55 18, 60 11, 67 12 Z"/>
                <path d="M86 35 C92 36, 95 44, 92 53 C89 61, 82 65, 76 63 C70 61, 68 53, 71 45 C74 37, 80 34, 86 35 Z"/>
              </svg>
              <span>PE Run Timer</span>
            </span>
            <div class="flex items-center gap-3">
              <button type="button" id="timer-fullscreen-btn" aria-pressed="false" onclick="toggleTimerFullscreen()" class="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-emerald-950 border border-emerald-500/35 text-xs font-extrabold text-emerald-300 hover:text-white transition cursor-pointer">
                ⛶ Fullscreen
              </button>
              <button type="button" id="timer-hide-btn" onclick="hideTimerPanel()" aria-label="Hide timer and return to the previous screen" class="text-xs sm:text-sm font-extrabold text-slate-400 hover:text-white cursor-pointer">Hide</button>
            </div>
          </div>

          <div id="fs-timer-phase-banner" class="w-full max-w-xl px-6 py-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-center transition-colors duration-300">
            <div id="fs-timer-phase-text" class="font-broadcast text-2xl sm:text-4xl text-emerald-300 tracking-wide uppercase inline-flex items-center justify-center gap-2.5 flex-wrap">
              <span id="fs-timer-contest-svg" class="inline-flex items-center justify-center shrink-0"></span>
              <span id="fs-timer-phase-label">READY TO RUN</span>
            </div>
          </div>

          <div id="timer-ring-box" class="relative w-72 h-72 sm:w-96 sm:h-96 flex items-center justify-center my-1">
            <svg viewBox="0 0 200 200" class="w-full h-full -rotate-90 drop-shadow-2xl">
              <circle cx="100" cy="100" r="84" fill="rgba(5, 15, 11, 0.85)" stroke="#1e3a2f" stroke-width="14" />
              <circle id="fs-timer-ring-progress" cx="100" cy="100" r="84" fill="none" stroke="#10b981" stroke-width="14" stroke-linecap="round" stroke-dasharray="527.79" stroke-dashoffset="0" class="transition-all duration-300" />
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center">
              <button type="button" onclick="adjustTimerSeconds(1)" class="w-12 h-8 rounded-lg hover:bg-white/10 text-slate-200 text-2xl sm:text-3xl font-black flex items-center justify-center cursor-pointer" title="Add 1 second">+</button>
              <div id="fs-timer-display-text" class="font-broadcast text-6xl sm:text-8xl text-white tracking-wider my-0.5">
                02:15
              </div>
              <button type="button" onclick="adjustTimerSeconds(-1)" class="w-12 h-8 rounded-lg hover:bg-white/10 text-slate-200 text-2xl sm:text-3xl font-black flex items-center justify-center cursor-pointer" title="Subtract 1 second">−</button>
            </div>
          </div>

          <div class="flex flex-col items-center justify-center gap-2.5 w-full">
            <div class="flex flex-wrap items-center justify-center gap-2.5 w-full">
              <button type="button" id="fs-timer-play-btn" onclick="toggleTimerPlayPause()" class="px-5 h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer">
                <span>▶</span>
                <span>Start</span>
              </button>
              <button type="button" id="fs-timer-stop-btn" onclick="stopTimer()" class="px-4 h-11 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border border-rose-400/50 text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer">
                <span>⏹</span>
                <span>Stop</span>
              </button>
            </div>
            <div class="flex flex-wrap items-center justify-center gap-2 w-full">
              <button type="button" onclick="adjustTimerSeconds(-5)" class="px-3.5 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs sm:text-sm font-black cursor-pointer" title="Subtract 5 seconds">−5s</button>
              <button type="button" id="fs-timer-reset-btn" onclick="resetTimer()" class="px-3.5 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer" title="Reset Timer">
                <span>↺</span>
                <span>Reset</span>
              </button>
              <button type="button" onclick="adjustTimerSeconds(5)" class="px-3.5 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs sm:text-sm font-black cursor-pointer" title="Add 5 seconds">+5s</button>
            </div>
          </div>
        </section>

        <section id="combined-podium-standings-card" class="glass-card rounded-2xl p-4 sm:p-6 space-y-6">
          <div id="podium-section" class="space-y-4">
            <div class="flex items-center justify-between gap-2">
              <h3 class="font-broadcast text-2xl sm:text-3xl text-white uppercase">🏆 TOP 3 PODIUM</h3>
            </div>
            <div id="completed-finish-cards-wrap" class="hidden"></div>
            <div id="podium-container" class="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 items-end"></div>
          </div>

          <div class="space-y-4 pt-4 border-t border-emerald-500/20">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 id="standings-board-title" class="font-broadcast text-2xl sm:text-3xl text-white uppercase flex items-center gap-2">
                CURRENT STANDINGS
              </h3>
              <div class="hidden md:inline-flex rounded-lg p-1 bg-slate-950 border border-slate-800">
                <button type="button" id="btn-density-compact" onclick="setBoardCompact(true)" class="px-2.5 py-1 rounded-md text-[11px] font-extrabold transition cursor-pointer">Grid</button>
                <button type="button" id="btn-density-spacious" onclick="setBoardCompact(false)" class="px-2.5 py-1 rounded-md text-[11px] font-extrabold transition cursor-pointer">List</button>
              </div>
            </div>
            <div id="standings-list" class="grid grid-cols-1 md:grid-cols-2 gap-3.5"></div>
          </div>
        </section>
      </div>
    </div>

    <!-- VIEW 3: TRENDS & PROGRESS -->
    <div id="view-trends" class="hidden space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-broadcast text-3xl sm:text-4xl text-white">TRENDS &amp; PROGRESS</h2>
          <p id="trends-scope-subtitle" class="text-xs sm:text-sm font-semibold text-emerald-300 mt-0.5">Showing all-time cumulative totals across every round</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex rounded-xl p-1 bg-slate-950 border border-emerald-500/35 shadow-inner" role="group" aria-label="Trends Data Scope">
            <button id="btn-trends-total" type="button" onclick="setTrendsScope('total')" class="px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer">
              All-Time Total
            </button>
            <button id="btn-trends-current" type="button" onclick="setTrendsScope('current')" class="px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer">
              Current Round
            </button>
          </div>
          <button type="button" onclick="exportCSV()" class="coach-only px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/35 text-xs font-extrabold text-emerald-300 cursor-pointer">
            📥 Export CSV
          </button>
          <button type="button" onclick="resetAllDemoData()" class="coach-only px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-extrabold text-slate-300 cursor-pointer">
            🔄 Reset Sample Data
          </button>
        </div>
      </div>

      <div id="trends-highlights-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"></div>
      <div id="trends-grade-cards" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>

      <div class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <h3 id="trends-table-heading" class="font-broadcast text-xl sm:text-2xl text-white uppercase">ALL-TIME STANDINGS BOARD</h3>
            <p id="trends-table-scope-note" class="text-xs text-slate-400">Cumulative points across every round</p>
          </div>
          <div class="inline-flex rounded-xl p-1 bg-slate-950 border border-emerald-500/35 shadow-inner" role="group" aria-label="Standings Board Data Scope">
            <button id="btn-table-trends-total" type="button" onclick="setTrendsScope('total')" class="px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer">
              All-Time Total
            </button>
            <button id="btn-table-trends-current" type="button" onclick="setTrendsScope('current')" class="px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer">
              Current Round
            </button>
          </div>
        </div>

        <div class="glass-card rounded-2xl overflow-hidden">
          <div class="overflow-x-auto md:overflow-x-auto">
            <table class="w-full text-left border-collapse table-fixed md:table-auto">
              <thead id="trends-table-head"></thead>
              <tbody id="trends-table-body" class="divide-y divide-slate-800/80 text-xs sm:text-sm"></tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- VIEW 3B: BADGES & MILESTONES COLLECTION -->
    <div id="view-badges" class="hidden space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span class="text-[11px] font-extrabold uppercase tracking-widest text-amber-400">Wildcat Trophy Case</span>
          <h2 class="font-broadcast text-3xl sm:text-4xl text-white mt-0.5">BADGES &amp; MILESTONES</h2>
          <p class="text-xs sm:text-sm text-slate-300 mt-1">
            Track how <strong>R.O.A.R.</strong> honors and automatic milestone badges grow alongside classroom points, streaks, and round progress.
          </p>
        </div>
      </div>

      <div id="badges-collection-grid" class="space-y-6"></div>

      <div id="badges-class-jump-bar" class="glass-card rounded-2xl p-4 space-y-2.5">
        <div class="flex items-center justify-between gap-2 min-w-0">
          <span class="text-[11px] sm:text-xs font-extrabold uppercase tracking-normal sm:tracking-wider text-emerald-300 whitespace-nowrap shrink-0">🏆 Classroom Trophy Case</span>
          <span class="text-[10px] sm:text-[11px] text-slate-400 font-semibold whitespace-nowrap truncate">Pick a class to view its badges</span>
        </div>
        <div id="badges-class-buttons"></div>
        <div id="badges-selected-trophy-case"></div>
      </div>
    </div>

    <!-- VIEW 3C: CLICKABLE CLASSROOM / TEAM PROFILE PAGE -->
    <!-- [LOCKED FEATURE: PROFILE TITLE DROPDOWN & COMPACT QUICK LOOK BUTTON] -->
    <div id="view-classprofile" class="hidden space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0">
          <button id="profile-back-btn" data-back-button type="button" onclick="returnToHub()" class="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-extrabold text-slate-200 shrink-0 cursor-pointer">
            ← Quick Look
          </button>
          <div class="min-w-0">
            <span id="profile-page-eyebrow" class="block text-[11px] font-extrabold uppercase tracking-widest text-emerald-400">Classroom Profile</span>
            <div class="relative inline-flex items-center max-w-full mt-0.5">
              <select id="profile-entity-switcher" aria-label="Select Classroom or Squad" onchange="handleProfileSwitcherChange(this.value)" class="appearance-none font-broadcast text-2xl sm:text-4xl uppercase tracking-wide text-white bg-slate-900/95 border-2 border-emerald-400/55 rounded-xl pl-3.5 pr-10 py-1 cursor-pointer focus:outline-none focus:border-emerald-300 focus:ring-2 focus:ring-emerald-400/30 shadow-md max-w-full">
                <option value="staats-dombele">Staats &amp; Dombele</option>
              </select>
              <svg viewBox="0 0 20 20" class="w-5 h-5 text-emerald-400 pointer-events-none absolute right-3 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 7.5L10 12.5L15 7.5" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      <div id="classroom-profile-content" class="pt-2 space-y-6"></div>
    </div>
    <!-- [/LOCKED FEATURE: PROFILE TITLE DROPDOWN & COMPACT QUICK LOOK BUTTON] -->
    <div id="view-formats" class="hidden space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span class="text-[11px] font-extrabold uppercase tracking-widest text-emerald-400">Round Formats</span>
          <h2 class="font-broadcast text-3xl sm:text-4xl text-white mt-0.5">LAUNCH A NEW ROUND</h2>
          <p class="text-xs sm:text-sm text-slate-300 mt-1">Pick from 18 lively PE round formats and get the Wildcats moving!</p>
        </div>
        <button id="formats-back-btn" data-back-button type="button" onclick="returnToHub()" class="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-extrabold text-slate-200 shrink-0 cursor-pointer">
          ← Quick Look
        </button>
      </div>
      <div id="formats-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"></div>
    </div>

    <!-- Subtle textless bottom-of-page edge with dock-depth breathing room -->
    <div class="bottom-page-end-marker" aria-hidden="true"></div>
  </main>

  <!-- FULL-SCREEN MAD LAB ELEMENT DISCOVERY REVEAL OVERLAY -->
  <div id="madlab-reveal-modal" class="hidden fixed inset-0 z-50 bg-[#030912]/96 backdrop-blur-xl flex flex-col items-center justify-between p-4 sm:p-8 overflow-y-auto select-none">
    <div class="w-full max-w-4xl flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <span class="text-2xl">🧪</span>
        <span class="font-broadcast text-lg sm:text-2xl text-lime-300 tracking-wider uppercase">Woodland Periodic Table Breakthrough</span>
      </div>
      <button type="button" onclick="closeMadLabReveal()" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs sm:text-sm font-extrabold text-white cursor-pointer">
        ✕ Back to Lab
      </button>
    </div>

    <div id="madlab-reveal-content" class="w-full max-w-4xl my-auto py-4"></div>

    <div class="text-xs font-bold text-slate-400 uppercase tracking-widest text-center">
      Woodland Intermediate PE • Mad Science Division • #LifeintheW
    </div>
  </div>

  <!-- LAUNCH ROUND MODAL -->
  <div id="launch-modal" class="hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="glass-card border-2 border-emerald-500/40 rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl">
      <div class="flex items-start justify-between gap-3">
        <div>
          <span id="modal-format-badge" class="text-[11px] font-extrabold uppercase tracking-widest text-emerald-400">Round Setup</span>
          <h3 id="modal-format-title" class="font-broadcast text-2xl text-white mt-0.5">Launch New Round</h3>
        </div>
        <button type="button" onclick="closeLaunchModal()" class="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer">✕</button>
      </div>

      <p id="modal-format-desc" class="text-xs sm:text-sm text-slate-300"></p>

      <div class="space-y-3">
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">Round Name</label>
          <input id="modal-round-name" type="text" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-emerald-500/30 text-white text-sm font-semibold focus:outline-none focus:border-emerald-400" />
        </div>

        <div id="modal-landmark-picker" class="hidden space-y-2.5">
          <div>
            <label for="modal-landmark-select" class="block text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">Choose Landmark Expedition Destination</label>
            <select id="modal-landmark-select" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-amber-500/40 text-white text-sm font-semibold focus:outline-none">
            <option value="marathon">🏅 Run a Full Marathon (26.2 Miles)</option>
            <option value="across-usa">🇺🇸 Run Across the Country (Coast-to-Coast • 2,800 Miles)</option>
            <option value="willis-tower">🏙️ Climb Willis Tower Skydeck (110 Floors)</option>
            <option value="empire-state">🗽 Climb Empire State Building (102 Floors)</option>
            <option value="gurnee-chicago">🚆 Gurnee to Downtown Chicago (40 Miles)</option>
            </select>
          </div>
          <div>
            <label for="modal-landmark-goal" class="block text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">Shared School Point Goal</label>
            <input id="modal-landmark-goal" type="number" value="200" min="120" max="240" step="1" required aria-describedby="modal-landmark-goal-help" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-amber-500/40 text-white text-sm font-semibold focus:outline-none" />
            <p id="modal-landmark-goal-help" class="text-xs text-slate-400 mt-1">Choose 120–240 points. All classes contribute; 200 points is suggested.</p>
          </div>
        </div>

        <div id="modal-coop-picker" class="hidden">
          <label class="block text-xs font-bold uppercase tracking-wider text-emerald-300 mb-1">School-Wide Co-Op Target Points</label>
          <input id="modal-coop-target" type="number" value="120" min="20" max="1000" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-emerald-500/40 text-white text-sm font-semibold" />
        </div>

        <div id="modal-ice-picker" class="hidden">
          <label class="block text-xs font-bold uppercase tracking-wider text-cyan-300 mb-1">Points Needed to Shatter Ice Block</label>
          <input id="modal-ice-target" type="number" value="25" min="5" max="200" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-cyan-500/40 text-white text-sm font-semibold" />
        </div>

        <div id="modal-bucket-picker" class="hidden space-y-2.5">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-sky-300 mb-1">School-Wide Points to Tip the Ice Bucket</label>
            <input id="modal-bucket-target" type="number" value="100" min="10" max="1000" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-sky-500/40 text-white text-sm font-semibold" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">Who Is Under the Ice Bucket?</label>
            <select id="modal-bucket-victim" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-amber-500/40 text-white text-sm font-semibold focus:outline-none">
              <optgroup label="Individual Dunk Targets">
                <option value="mr-sheldon">👔 Principal Mr. Sheldon</option>
                <option value="mr-brierton">👟 Mr. Brierton</option>
                <option value="mr-dovichi">👟 Mr. Dovichi</option>
                <option value="mrs-reardon">👟 Mrs. Reardon</option>
              </optgroup>
              <optgroup label="Combined PE Teacher Combos">
                <option value="brierton-dovichi">👟👟 Mr. Brierton &amp; Mr. Dovichi</option>
                <option value="brierton-reardon">👟👟 Mr. Brierton &amp; Mrs. Reardon</option>
                <option value="dovichi-reardon">👟👟 Mr. Dovichi &amp; Mrs. Reardon</option>
                <option value="all-three-pe">👟👟👟 All 3 PE Teachers (Brierton, Dovichi &amp; Reardon)</option>
              </optgroup>
              <optgroup label="Ultimate School-Wide Dunk">
                <option value="sheldon-and-all-pe">🏆 Principal Mr. Sheldon + All 3 PE Teachers!</option>
              </optgroup>
            </select>
          </div>
        </div>

        <div id="modal-lab-picker" class="hidden space-y-2.5">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-lime-300 mb-1">Points Needed to Synthesize New Element</label>
            <input id="modal-lab-target" type="number" value="25" min="5" max="200" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-lime-500/40 text-white text-sm font-semibold" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-fuchsia-300 mb-1">Secret Element Being Created</label>
            <select id="modal-lab-element" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-fuchsia-500/40 text-white text-sm font-semibold focus:outline-none">
              <option value="Zoomium-26">⚡ Zoomium-26 (Element #119 • Pure Hyper-Speed)</option>
              <option value="Wildcatonium">🐾 Wildcatonium (Element #120 • Unstoppable Roar)</option>
              <option value="Giggle-Gas">🤪 Giggle-Gas-X (Element #121 • Maximum Silliness)</option>
              <option value="Turbo-Sneakerite">👟 Turbo-Sneakerite (Element #122 • Bouncy Feet)</option>
            </select>
          </div>
        </div>

        <div id="modal-remi-picker" class="hidden space-y-2.5">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-purple-300 mb-1">Finish Line Distance (Points)</label>
            <input id="modal-remi-target" type="number" value="25" min="5" max="200" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-purple-500/40 text-white text-sm font-semibold" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">Remi's Starting Head Start (Optional)</label>
            <input id="modal-remi-start" type="number" value="2" min="0" max="50" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-amber-500/40 text-white text-sm font-semibold" />
          </div>
        </div>

        <div id="modal-olympics-picker" class="hidden space-y-2.5">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">Country Team Format</label>
            <select id="modal-olympics-mode" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-amber-500/40 text-white text-sm font-semibold focus:outline-none">
              <option value="12-individual">🌍 12 Individual Countries (1 Country per Class)</option>
              <option value="6-paired">🤝 6 Paired Country Squads (2 Classes per Country)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-sky-300 mb-1">Points to Light All 5 Olympic Rings</label>
            <input id="modal-olympics-target" type="number" value="25" min="5" max="200" step="5" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-sky-500/40 text-white text-sm font-semibold" />
          </div>
        </div>

        <div id="modal-grandprix-picker" class="hidden space-y-2.5">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-rose-300 mb-1">Laps per Weekly Stage (Points Target)</label>
            <input id="modal-gp-target" type="number" value="15" min="5" max="100" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-rose-500/40 text-white text-sm font-semibold" />
          </div>
          <p class="text-[11px] text-slate-400">5 weekly Grand Prix stages (Monaco, Indy 500, Monza, Silverstone, Wildcat Final) with official F1 Championship points!</p>
        </div>

        <div id="modal-nfl-picker" class="hidden space-y-2.5">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-emerald-300 mb-1">Regular Season Length (Before Playoffs)</label>
            <select id="modal-nfl-weeks" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-emerald-500/40 text-white text-sm font-semibold focus:outline-none">
              <option value="1">📅 1-Week Regular Season (Quick Sprint to Playoffs)</option>
              <option value="2" selected>📅 2-Week Regular Season (Full Playoff Race)</option>
            </select>
          </div>
          <p class="text-[11px] text-slate-400">Classes earn points during the Regular Season to determine AFC (4th) &amp; NFC (5th) seeds—top 2 in each conference earn a 1st-Round Bye!</p>
        </div>
      </div>

      <div class="pt-2 flex items-center justify-end gap-2.5">
        <button type="button" onclick="closeLaunchModal()" class="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer">
          Cancel
        </button>
        <button type="button" onclick="confirmLaunchRound()" class="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-[#0E6B38] hover:bg-emerald-600 text-white border border-emerald-400/40 shadow-lg cursor-pointer">
          🚀 Launch Round Now
        </button>
      </div>
    </div>
  </div>

  <script>
    // =========================================================================
    // CORE DATA: STORAGE KEY, CLASSROOMS, CONTEST FORMATS & OLYMPIC COUNTRIES
    // =========================================================================
    const STORAGE_KEY = 'wildcat_run_club_state_v2';
    const GURNEE_TIMEZONE = 'America/Chicago';
    const FIREBASE_CONFIG = {
      apiKey: 'AIzaSyCAMgG769oKPzZAg_ZeatQOFXzyqEp1H24',
      authDomain: 'wildcat-run-club.firebaseapp.com',
      databaseURL: 'https://wildcat-run-club-default-rtdb.firebaseio.com/',
      projectId: 'wildcat-run-club',
      storageBucket: 'wildcat-run-club.firebasestorage.app',
      messagingSenderId: '547385733388',
      appId: '1:547385733388:web:51be2f39b005673ff71929',
      measurementId: 'G-DCG8EG7L7G'
    };

    const ALL_CLASSES = [
      { id: 'staats-dombele',   name: 'Staats & Dombele',   grade: '4th' },
      { id: 'santner-kohler',   name: 'Santner & Kohler',   grade: '4th' },
      { id: 'butera-threewitt', name: 'Butera & Threewitt', grade: '4th' },
      { id: 'andrada',          name: 'Andrada',            grade: '4th' },
      { id: 'gomez-wojdyla',    name: 'Gomez & Wojdyla',    grade: '4th' },
      { id: 'campanella-saiz',  name: 'Campanella & Saiz',  grade: '4th' },
      { id: 'figueroa-meinke',  name: 'Figueroa & Meinke',  grade: '5th' },
      { id: 'ulloa-barshak',    name: 'Ulloa & Barshak',    grade: '5th' },
      { id: 'odden',            name: 'Odden',              grade: '5th' },
      { id: 'klein-werner',     name: 'Klein & Werner',     grade: '5th' },
      { id: 'herren',           name: 'Herren',             grade: '5th' },
      { id: 'quinn-cooksey',    name: 'Quinn & Cooksey',    grade: '5th' }
    ];
    const CLASS_MAP = Object.fromEntries(ALL_CLASSES.map(c => [c.id, c]));
    const LANDMARK_DESTINATIONS = {
      marathon: { name: 'Full Marathon', distance: 26.2, unit: 'mile', unitShort: 'mi' },
      'across-usa': { name: 'Across the Country', distance: 2800, unit: 'mile', unitShort: 'mi' },
      'willis-tower': { name: 'Willis Tower Skydeck', distance: 110, unit: 'floor', unitShort: 'floors' },
      'empire-state': { name: 'Empire State Building', distance: 102, unit: 'floor', unitShort: 'floors' },
      'gurnee-chicago': { name: 'Gurnee to Downtown Chicago', distance: 40, unit: 'mile', unitShort: 'mi' }
    };

    function getAlphabeticalClasses() {
      return [...ALL_CLASSES].sort((a, b) => a.name.localeCompare(b.name));
    }

    const CONTEST_FORMATS = [
      {
        id: 'classic-12',
        title: 'Classic 12 Showdown',
        badge: 'Individual Classes',
        icon: '🏃',
        desc: 'All 12 Woodland classrooms compete head-to-head for points and streaks.'
      },
      {
        id: 'big-cat-duos',
        title: 'Big Cat Teams',
        badge: 'Duo Squads',
        icon: '🐅',
        desc: 'Each Big Cat squad pairs two class periods together for combined points.'
      },
      {
        id: 'grade-war',
        title: 'Grade Level Showdown',
        badge: '4th vs 5th',
        icon: '⚔️',
        desc: '4th Grade and 5th Grade combine their classroom points in a grade-wide battle.'
      },
      {
        id: 'rookie-vet-draft',
        title: 'Rookie & Vet Draft',
        badge: 'Paired Squads',
        icon: '🤝',
        desc: 'Mixed squad pairings keep every round fresh and collaborative.'
      },
      {
        id: 'relay-marathon',
        title: 'Relay Marathon',
        badge: 'Distance Relay',
        icon: '🏅',
        desc: 'Classes stack laps and check-ins toward long-distance relay goals.'
      },
      {
        id: 'landmark-expedition',
        title: 'Landmark Expedition',
        badge: 'Destination Trek',
        icon: '🗺️',
        desc: 'All classes work together toward a landmark, with each classroom seeing its contribution.'
      },
      {
        id: 'school-coop',
        title: 'School-Wide Co-Op',
        badge: 'Team Goal',
        icon: '🏫',
        desc: 'All classrooms unite toward a shared school-wide point target.'
      },
      {
        id: 'ice-breaker',
        title: 'Ice Breaker',
        badge: 'Freeze Challenge',
        icon: '🧊',
        desc: 'Earn points to chip away and crack open the ice block challenge.'
      },
      {
        id: 'ice-bucket',
        title: 'Ice Bucket Challenge',
        badge: 'School Dunk',
        icon: '🪣',
        desc: 'Hit the school-wide point goal to tip the ice bucket!'
      },
      {
        id: 'mad-lab',
        title: 'Mad Science Lab',
        badge: 'Element Discovery',
        icon: '🧪',
        desc: 'Synthesize secret Wildcat elements as classes rack up points.'
      },
      {
        id: 'race-remi',
        title: 'Race Against Remi',
        badge: 'Beat the Clock/Target',
        icon: '🏁',
        desc: 'Race past Remi to the finish line target before time runs out.'
      },
      {
        id: 'wildcat-olympics',
        title: 'Wildcat Olympics',
        badge: 'Medal Games',
        icon: '🌍',
        desc: 'Represent countries or squads to light the rings and claim medals.'
      },
      {
        id: 'grand-prix',
        title: 'Wildcat Grand Prix',
        badge: 'Stage Racing',
        icon: '🏎️',
        desc: 'Multi-stage racing format awarding championship points each stage.'
      },
      {
        id: 'nfl-playoffs',
        title: 'Playoff Bracket',
        badge: 'Postseason Push',
        icon: '🏈',
        desc: 'Seed teams by points and streaks for a postseason championship push.'
      },
      {
        id: 'streak-survivor',
        title: 'Streak Survivor',
        badge: 'Consistency',
        icon: '🔥',
        desc: 'Reward steady daily check-ins and unbroken running streaks.'
      },
      {
        id: 'mystery-multiplier',
        title: 'Mystery Multiplier',
        badge: 'Bonus Rounds',
        icon: '✨',
        desc: 'Keep check-ins rolling with bonus excitement and surprise boosts.'
      },
      {
        id: 'pass-the-torch',
        title: 'Pass the Torch',
        badge: 'Momentum',
        icon: '🔥',
        desc: 'Carry momentum from session to session across the whole school.'
      },
      {
        id: 'wildcat-sprint',
        title: 'Wildcat Sprint',
        badge: 'Fast Pace',
        icon: '⚡',
        desc: 'High-energy sprint format celebrating quick, focused effort.'
      }
    ];

    function getGurneeDateKey(dateInput = new Date()) {
      const dateObj = dateInput instanceof Date ? dateInput : new Date(dateInput);
      if (Number.isNaN(dateObj.getTime())) {
        return getGurneeDateKey(new Date());
      }
      const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: GURNEE_TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      });
      const formatted = formatter.format(dateObj);
      if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
        return formatted;
      }
      const y = String(dateObj.getFullYear()).padStart(4, '0');
      const m = String(dateObj.getMonth() + 1).padStart(2, '0');
      const d = String(dateObj.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    // Checks whether a timestamp falls during standard school hours (7:00 AM - 4:00 PM)
    // on a weekday in Gurnee time.
    function isGurneeSchoolDayTimestamp(dateInput = new Date()) {
      const dateObj = dateInput instanceof Date ? dateInput : new Date(dateInput);
      if (Number.isNaN(dateObj.getTime())) return false;
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: GURNEE_TIMEZONE,
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(dateObj);
      const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
      if (map.weekday === 'Sat' || map.weekday === 'Sun') return false;
      const hour = Number(map.hour);
      const minute = Number(map.minute);
      if (!Number.isFinite(hour) || !Number.isFinite(minute)) return false;
      const minutesSinceMidnight = hour * 60 + minute;
      return minutesSinceMidnight >= (7 * 60) && minutesSinceMidnight <= (16 * 60);
    }

    function getSchoolYearSeasonLabel(dateInput) {
      let year = null;
      let monthIndex = null;

      if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateInput.trim())) {
        const [yStr, mStr] = dateInput.trim().split('-');
        const parsedY = Number(yStr);
        const parsedM = Number(mStr) - 1;
        if (Number.isFinite(parsedY) && Number.isFinite(parsedM) && parsedM >= 0 && parsedM <= 11) {
          year = parsedY;
          monthIndex = parsedM;
        }
      } else if (dateInput instanceof Date && !Number.isNaN(dateInput.getTime())) {
        year = dateInput.getFullYear();
        monthIndex = dateInput.getMonth();
      }

      if (year === null || monthIndex === null) {
        const todayKey = getGurneeDateKey(new Date());
        const [yStr, mStr] = todayKey.split('-');
        year = Number(yStr);
        monthIndex = Number(mStr) - 1;
      }

      const startYear = monthIndex >= 7 ? year : year - 1;
      const startYY = String(((startYear % 100) + 100) % 100).padStart(2, '0');
      const endYY = String((((startYear + 1) % 100) + 100) % 100).padStart(2, '0');
      return `SEASON ’${startYY}–’${endYY}`;
    }

    function getNonRedundantRoundPill(round) {
      return getSchoolYearSeasonLabel(round && (round.roundDate || round.lastCheckInDate));
    }

    // =========================================================================
    // CUSTOM BIG CAT TEAM MASCOT CRESTS
    // =========================================================================
    const BIG_CAT_KEYS = ['tigers', 'jaguars', 'cheetahs', 'pumas', 'leopards', 'panthers'];

    function resolveBigCatKey(entry) {
      if (!entry) return null;
      if (entry.logoKey && BIG_CAT_KEYS.includes(entry.logoKey)) return entry.logoKey;
      const name = String(entry.teamName || '').trim().toLowerCase();
      return BIG_CAT_KEYS.find(k => name === k || name.includes(k)) || null;
    }

    function renderBigCatLogoSVG(key, size = 32) {
      if (key === 'tigers') {
        return `
          <svg viewBox="0 0 64 64" width="${size}" height="${size}" class="shrink-0 drop-shadow-md" aria-label="Tigers Mascot Crest">
            <path d="M32 3 L56 12 V31 C56 46 45 56 32 61 C19 56 8 46 8 31 V12 Z" fill="#18181b" stroke="#f97316" stroke-width="3" stroke-linejoin="round"/>
            <polygon points="16,22 20,12 27,18" fill="#ea580c" stroke="#18181b" stroke-width="1.5" stroke-linejoin="round"/>
            <polygon points="48,22 44,12 37,18" fill="#ea580c" stroke="#18181b" stroke-width="1.5" stroke-linejoin="round"/>
            <path d="M16 26 C16 17 24 14 32 14 C40 14 48 17 48 26 L51 36 L44 45 L32 51 L20 45 L13 36 Z" fill="#f97316"/>
            <path d="M18 35 L25 46 L32 49 L39 46 L46 35 L39 39 L32 37 L25 39 Z" fill="#fff7ed"/>
            <path d="M32 15 V23 M26 16 L29 22 M38 16 L35 22 M15 28 L23 30 M49 28 L41 30 M16 35 L22 36 M48 35 L42 36" stroke="#18181b" stroke-width="2.4" stroke-linecap="round"/>
            <polygon points="21,28 28,31 23,33" fill="#fde047"/>
            <polygon points="43,28 36,31 41,33" fill="#fde047"/>
            <polygon points="28.5,35 35.5,35 32,39.5" fill="#18181b"/>
            <path d="M27 43 Q32 46 37 43" fill="none" stroke="#18181b" stroke-width="2.2" stroke-linecap="round"/>
          </svg>
        `;
      }
      if (key === 'jaguars') {
        return `
          <svg viewBox="0 0 64 64" width="${size}" height="${size}" class="shrink-0 drop-shadow-md" aria-label="Jaguars Mascot Crest">
            <path d="M32 3 L56 12 V31 C56 46 45 56 32 61 C19 56 8 46 8 31 V12 Z" fill="#0f2419" stroke="#f59e0b" stroke-width="3" stroke-linejoin="round"/>
            <circle cx="19" cy="18" r="5.5" fill="#d97706" stroke="#1c1917" stroke-width="1.5"/>
            <circle cx="45" cy="18" r="5.5" fill="#d97706" stroke="#1c1917" stroke-width="1.5"/>
            <path d="M15 28 C15 18 23 14 32 14 C41 14 49 18 49 28 C50 38 45 47 32 51 C19 47 14 38 15 28 Z" fill="#f59e0b"/>
            <ellipse cx="32" cy="41" rx="10" ry="7" fill="#fef3c7"/>
            <circle cx="25" cy="21" r="2.3" fill="none" stroke="#451a03" stroke-width="1.8"/>
            <circle cx="39" cy="21" r="2.3" fill="none" stroke="#451a03" stroke-width="1.8"/>
            <circle cx="32" cy="19" r="1.9" fill="none" stroke="#451a03" stroke-width="1.7"/>
            <circle cx="19" cy="34" r="2.2" fill="none" stroke="#451a03" stroke-width="1.7"/>
            <circle cx="45" cy="34" r="2.2" fill="none" stroke="#451a03" stroke-width="1.7"/>
            <polygon points="21,28 28,31 23,33" fill="#4ade80"/>
            <polygon points="43,28 36,31 41,33" fill="#4ade80"/>
            <polygon points="28.5,35.5 35.5,35.5 32,39.5" fill="#451a03"/>
            <path d="M27 43 Q32 46 37 43" fill="none" stroke="#451a03" stroke-width="2.2" stroke-linecap="round"/>
          </svg>
        `;
      }
      if (key === 'cheetahs') {
        return `
          <svg viewBox="0 0 64 64" width="${size}" height="${size}" class="shrink-0 drop-shadow-md" aria-label="Cheetahs Mascot Crest">
            <path d="M32 3 L56 12 V31 C56 46 45 56 32 61 C19 56 8 46 8 31 V12 Z" fill="#1c1917" stroke="#eab308" stroke-width="3" stroke-linejoin="round"/>
            <circle cx="20" cy="18" r="5" fill="#ca8a04"/>
            <circle cx="44" cy="18" r="5" fill="#ca8a04"/>
            <path d="M17 27 C17 18 24 14 32 14 C40 14 47 18 47 27 L45 41 L32 51 L19 41 Z" fill="#facc15"/>
            <ellipse cx="32" cy="42" rx="8.5" ry="6.5" fill="#fefce8"/>
            <circle cx="27" cy="20" r="1.4" fill="#1c1917"/>
            <circle cx="32" cy="18" r="1.4" fill="#1c1917"/>
            <circle cx="37" cy="20" r="1.4" fill="#1c1917"/>
            <circle cx="20" cy="35" r="1.4" fill="#1c1917"/>
            <circle cx="44" cy="35" r="1.4" fill="#1c1917"/>
            <path d="M26 30 Q24.5 37 27.5 43.5" fill="none" stroke="#1c1917" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M38 30 Q39.5 37 36.5 43.5" fill="none" stroke="#1c1917" stroke-width="2.4" stroke-linecap="round"/>
            <polygon points="21.5,27.5 27.5,30 23,32" fill="#1c1917"/>
            <polygon points="42.5,27.5 36.5,30 41,32" fill="#1c1917"/>
            <polygon points="29,36 35,36 32,39.5" fill="#1c1917"/>
            <path d="M28 43 Q32 45.5 36 43" fill="none" stroke="#1c1917" stroke-width="2" stroke-linecap="round"/>
          </svg>
        `;
      }
      if (key === 'pumas') {
        return `
          <svg viewBox="0 0 64 64" width="${size}" height="${size}" class="shrink-0 drop-shadow-md" aria-label="Pumas Mascot Crest">
            <path d="M32 3 L56 12 V31 C56 46 45 56 32 61 C19 56 8 46 8 31 V12 Z" fill="#1f1610" stroke="#d97706" stroke-width="3" stroke-linejoin="round"/>
            <polygon points="16,23 19,12 27,18" fill="#92400e"/>
            <polygon points="48,23 45,12 37,18" fill="#92400e"/>
            <path d="M16 27 C16 18 24 14 32 14 C40 14 48 18 48 27 L49 38 L42 46 L32 51 L22 46 L15 38 Z" fill="#d97706"/>
            <path d="M21 26 L32 22 L43 26 L40 34 L32 32 L24 34 Z" fill="#b45309" opacity="0.55"/>
            <path d="M23 38 C23 35 27 34 32 34 C37 34 41 35 41 38 L38 46 L32 49 L26 46 Z" fill="#fde68a"/>
            <polygon points="21,28 28,30.5 23,32.5" fill="#fef08a"/>
            <polygon points="43,28 36,30.5 41,32.5" fill="#fef08a"/>
            <polygon points="28.5,35.5 35.5,35.5 32,39.5" fill="#451a03"/>
            <path d="M27 43 Q32 46 37 43" fill="none" stroke="#451a03" stroke-width="2.2" stroke-linecap="round"/>
          </svg>
        `;
      }
      if (key === 'leopards') {
        return `
          <svg viewBox="0 0 64 64" width="${size}" height="${size}" class="shrink-0 drop-shadow-md" aria-label="Leopards Mascot Crest">
            <path d="M32 3 L56 12 V31 C56 46 45 56 32 61 C19 56 8 46 8 31 V12 Z" fill="#1e1b18" stroke="#fbbf24" stroke-width="3" stroke-linejoin="round"/>
            <circle cx="19" cy="18" r="5" fill="#eab308"/>
            <circle cx="45" cy="18" r="5" fill="#eab308"/>
            <path d="M16 27 C16 18 23 14 32 14 C41 14 48 18 48 27 C49 37 44 46 32 51 C20 46 15 37 16 27 Z" fill="#fbbf24"/>
            <ellipse cx="32" cy="41.5" rx="9" ry="6.5" fill="#fffbeb"/>
            <circle cx="24" cy="20" r="1.8" fill="#422006"/>
            <circle cx="32" cy="18" r="1.8" fill="#422006"/>
            <circle cx="40" cy="20" r="1.8" fill="#422006"/>
            <circle cx="20" cy="31" r="1.6" fill="#422006"/>
            <circle cx="44" cy="31" r="1.6" fill="#422006"/>
            <circle cx="21" cy="38" r="1.8" fill="#422006"/>
            <circle cx="43" cy="38" r="1.8" fill="#422006"/>
            <polygon points="21.5,28 28,30.5 23.5,32.5" fill="#10b981"/>
            <polygon points="42.5,28 36,30.5 40.5,32.5" fill="#10b981"/>
            <polygon points="28.5,35.5 35.5,35.5 32,39.5" fill="#422006"/>
            <path d="M27.5 43 Q32 45.5 36.5 43" fill="none" stroke="#422006" stroke-width="2" stroke-linecap="round"/>
          </svg>
        `;
      }
      return `
        <svg viewBox="0 0 64 64" width="${size}" height="${size}" class="shrink-0 drop-shadow-md" aria-label="Panthers Mascot Crest">
          <path d="M32 3 L56 12 V31 C56 46 45 56 32 61 C19 56 8 46 8 31 V12 Z" fill="#090d16" stroke="#34d399" stroke-width="3" stroke-linejoin="round"/>
          <polygon points="16,22 19,11 27,18" fill="#1e293b" stroke="#475569" stroke-width="1.3" stroke-linejoin="round"/>
          <polygon points="48,22 45,11 37,18" fill="#1e293b" stroke="#475569" stroke-width="1.3" stroke-linejoin="round"/>
          <path d="M15 27 C15 18 23 14 32 14 C41 14 49 18 49 27 L50 37 L42 46 L32 51 L22 46 L14 37 Z" fill="#1e293b" stroke="#64748b" stroke-width="1.4" stroke-linejoin="round"/>
          <path d="M23 18 L32 23 L41 18 L38 28 L32 26 L26 28 Z" fill="#0f172a"/>
          <polygon points="20.5,28 28.5,30.8 23,33.2" fill="#34d399"/>
          <polygon points="43.5,28 35.5,30.8 41,33.2" fill="#34d399"/>
          <polygon points="28.5,36 35.5,36 32,39.8" fill="#020617"/>
          <path d="M25.5 42.5 Q32 46.5 38.5 42.5" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>
          <polygon points="27.5,43 29.5,43.5 28.2,46.8" fill="#f8fafc"/>
          <polygon points="36.5,43 34.5,43.5 35.8,46.8" fill="#f8fafc"/>
        </svg>
      `;
    }

    function renderEntryLogo(entry, size = 32) {
      const catKey = resolveBigCatKey(entry);
      if (catKey) return renderBigCatLogoSVG(catKey, size);
      const textSize = size >= 36 ? 'text-2xl' : 'text-lg';
      return `<span class="${textSize} leading-none shrink-0">${(entry && entry.icon) || '🐾'}</span>`;
    }

    function isBigCatRound(round, fmt) {
      const fmtId = String((round && round.formatId) || (fmt && fmt.id) || '').toLowerCase();
      const roundName = String((round && round.name) || '').toLowerCase();
      const fmtTitle = String((fmt && fmt.title) || '').toLowerCase();
      return fmtId.includes('big-cat') || roundName.includes('big cat') || fmtTitle.includes('big cat');
    }

    function renderRoundContestFormatSVG(round, fmt) {
      if (isBigCatRound(round, fmt)) {
        return `
          <span class="inline-flex items-center gap-1 text-emerald-300 shrink-0" aria-hidden="true">
            <svg viewBox="0 0 100 100" class="w-6 h-6 sm:w-7 sm:h-7" fill="currentColor">
              <path d="M48 44 C53 43, 59 50, 65 58 C71 66, 77 73, 75 81 C73 89, 64 93, 53 92 C45 91, 41 88, 34 89 C25 90, 17 85, 16 77 C15 70, 22 65, 28 58 C35 50, 42 45, 48 44 Z"/>
              <path d="M16 31 C22 29, 27 36, 28 45 C29 53, 25 60, 19 60 C13 60, 7 53, 7 44 C7 36, 11 32, 16 31 Z"/>
              <path d="M37 13 C44 12, 50 20, 50 30 C50 39, 44 45, 37 45 C30 45, 25 38, 25 29 C25 20, 30 14, 37 13 Z"/>
              <path d="M67 12 C74 13, 79 21, 78 31 C77 40, 70 46, 63 45 C56 44, 53 36, 54 27 C55 18, 60 11, 67 12 Z"/>
              <path d="M86 35 C92 36, 95 44, 92 53 C89 61, 82 65, 76 63 C70 61, 68 53, 71 45 C74 37, 80 34, 86 35 Z"/>
            </svg>
            <svg viewBox="0 0 100 100" class="w-5 h-5 sm:w-6 sm:h-6 text-amber-300 -ml-1" fill="currentColor">
              <path d="M48 44 C53 43, 59 50, 65 58 C71 66, 77 73, 75 81 C73 89, 64 93, 53 92 C45 91, 41 88, 34 89 C25 90, 17 85, 16 77 C15 70, 22 65, 28 58 C35 50, 42 45, 48 44 Z"/>
              <path d="M16 31 C22 29, 27 36, 28 45 C29 53, 25 60, 19 60 C13 60, 7 53, 7 44 C7 36, 11 32, 16 31 Z"/>
              <path d="M37 13 C44 12, 50 20, 50 30 C50 39, 44 45, 37 45 C30 45, 25 38, 25 29 C25 20, 30 14, 37 13 Z"/>
              <path d="M67 12 C74 13, 79 21, 78 31 C77 40, 70 46, 63 45 C56 44, 53 36, 54 27 C55 18, 60 11, 67 12 Z"/>
              <path d="M86 35 C92 36, 95 44, 92 53 C89 61, 82 65, 76 63 C70 61, 68 53, 71 45 C74 37, 80 34, 86 35 Z"/>
            </svg>
          </span>
        `;
      }

      const fmtId = String((round && round.formatId) || (fmt && fmt.id) || 'classic-12').toLowerCase();
      if (fmtId === 'grade-war' || fmtId === 'nfl-playoffs') {
        return `
          <svg viewBox="0 0 32 32" class="w-7 h-7 text-amber-300 shrink-0" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 12L4 7L16 19L28 7L23 12" />
            <path d="M9 20L4 25L16 13L28 25L23 20" />
          </svg>
        `;
      }
      if (fmtId === 'rookie-vet-draft' || fmtId === 'school-coop' || fmtId === 'relay-marathon') {
        return `
          <svg viewBox="0 0 32 32" class="w-7 h-7 text-emerald-300 shrink-0" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="11" cy="16" r="6.5" />
            <circle cx="21" cy="16" r="6.5" />
          </svg>
        `;
      }
      if (fmtId === 'landmark-expedition' || fmtId === 'wildcat-olympics' || fmtId === 'grand-prix') {
        return `
          <svg viewBox="0 0 32 32" class="w-7 h-7 text-sky-300 shrink-0" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="16" cy="16" r="11" />
            <path d="M5 16H27" />
            <path d="M16 5C19.5 9 19.5 23 16 27C12.5 23 12.5 9 16 5Z" />
          </svg>
        `;
      }
      if (fmtId === 'ice-breaker' || fmtId === 'ice-bucket') {
        return `
          <svg viewBox="0 0 32 32" class="w-7 h-7 text-cyan-300 shrink-0" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polygon points="16,4 27,10.5 27,21.5 16,28 5,21.5 5,10.5" />
            <path d="M16 4V28M5 10.5L27 21.5M27 10.5L5 21.5" />
          </svg>
        `;
      }
      if (fmtId === 'mad-lab') {
        return `
          <svg viewBox="0 0 32 32" class="w-7 h-7 text-lime-300 shrink-0" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 5H20M14 5V12L7 23C6 24.7 7.2 27 9.2 27H22.8C24.8 27 26 24.7 25 23L18 12V5" />
            <path d="M9.5 20H22.5" />
          </svg>
        `;
      }
      if (fmtId === 'streak-survivor' || fmtId === 'mystery-multiplier') {
        return `
          <svg viewBox="0 0 32 32" class="w-7 h-7 text-amber-300 shrink-0" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polygon points="16,4 19.5,12 28,12.8 21.5,18.4 23.5,27 16,22.4 8.5,27 10.5,18.4 4,12.8 12.5,12" />
          </svg>
        `;
      }
      return `
        <svg viewBox="0 0 32 32" class="w-7 h-7 text-emerald-400 shrink-0" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-label="Running Person Icon">
          <circle cx="20" cy="6.5" r="2.7" fill="currentColor" stroke="none" />
          <path d="M12.5 13.5L18.5 11.5L22.5 16.5L27 15" />
          <path d="M18.5 11.5L15.5 19.5L10 26.5" />
          <path d="M15.5 19.5L21 22.5L23.5 28" />
          <path d="M4.5 14.5H9.5M6 18.5H10.5" />
        </svg>
      `;
    }

    // =========================================================================
    // CUSTOM COIN / MEDALLION BADGE SYSTEM
    // =========================================================================
    const ROAR_LETTER_BADGES = [
      {
        id: 'roar-r1',
        letter: 'R',
        name: 'ROAR • Respectful',
        shortName: 'R • Respect',
        category: 'coach',
        tier: 2,
        palette: 'emerald',
        description: 'Treating classmates, equipment, and the track with courtesy and care.'
      },
      {
        id: 'roar-o',
        letter: 'O',
        name: 'ROAR • Ownership',
        shortName: 'O • Ownership',
        category: 'coach',
        tier: 2,
        palette: 'emerald',
        description: 'Taking responsibility for personal pacing, safety, and positive choices.'
      },
      {
        id: 'roar-a',
        letter: 'A',
        name: 'ROAR • Accepting',
        shortName: 'A • Accepting',
        category: 'coach',
        tier: 2,
        palette: 'emerald',
        description: 'Welcoming everyone on the track and cheering on every runner.'
      },
      {
        id: 'roar-r2',
        letter: 'R',
        name: 'ROAR • Ready',
        shortName: 'R • Ready',
        category: 'coach',
        tier: 2,
        palette: 'emerald',
        description: 'Arriving focused, warmed up, and ready to give best effort in PE.'
      }
    ];

    const BADGE_CATALOG = [
      {
        id: 'roar-status',
        letter: 'ROAR',
        name: 'Full ROAR Status',
        shortName: 'ROAR Status',
        category: 'roar-master',
        tier: 5,
        palette: 'gold-emerald',
        description: 'Earned automatically once a class earns all 4 ROAR letters (R • O • A • R)!'
      },
      ...ROAR_LETTER_BADGES,
      {
        id: 'first-pawprint',
        name: 'First Pawprint',
        shortName: '1st Pawprint',
        category: 'milestone',
        tier: 1,
        palette: 'bronze',
        description: 'Earned when a classroom logs its first point in any round.'
      },
      {
        id: 'squad-sync',
        name: 'Full Squad Sync',
        shortName: 'Squad Sync',
        category: 'milestone',
        tier: 2,
        palette: 'sky',
        description: 'Both partner classes in a duo squad checked in "Yes" on the same day.'
      },
      {
        id: 'streak-3',
        name: '3-Day Streak Starter',
        shortName: '3d Streak',
        category: 'milestone',
        tier: 2,
        palette: 'silver',
        description: 'Earned by hitting a 3-day consecutive running check-in streak.'
      },
      {
        id: 'streak-5',
        name: '5-Day Streak',
        shortName: '5-Day Streak',
        category: 'milestone',
        tier: 3,
        palette: 'gold',
        description: 'Earned by hitting a 5-day running check-in streak (1 full school week).'
      },
      {
        id: 'streak-10',
        name: '10-Day Streak',
        shortName: '10-Day Streak',
        category: 'milestone',
        tier: 4,
        palette: 'platinum',
        description: 'Earned by hitting a 10-day running check-in streak (2 full school weeks).'
      },
      {
        id: 'pts-25',
        name: '25-Point Milestone',
        shortName: '25 Pts',
        category: 'milestone',
        tier: 2,
        palette: 'silver',
        description: 'Earned when a classroom reaches 25+ new points after badges launched.'
      },
      {
        id: 'pts-50',
        name: '50-Point Milestone',
        shortName: '50 Pts',
        category: 'milestone',
        tier: 3,
        palette: 'gold',
        description: 'Earned when a classroom reaches 50+ new points after badges launched.'
      },
      {
        id: 'pts-75',
        name: '75-Point Milestone',
        shortName: '75 Pts',
        category: 'milestone',
        tier: 3,
        palette: 'emerald-gold',
        description: 'Earned when a classroom reaches 75+ new points after badges launched.'
      },
      {
        id: 'pts-100',
        name: '100-Point Centurion',
        shortName: '100 Pts',
        category: 'milestone',
        tier: 4,
        palette: 'platinum',
        description: 'Earned when a classroom reaches 100+ new points after badges launched.'
      },
      {
        id: 'perfect-round',
        name: 'Perfect Round',
        shortName: 'Perfect Rnd',
        category: 'milestone',
        tier: 4,
        palette: 'emerald-gold',
        description: 'Finished a completed round with points earned (> 0) and zero missed ("No") days.'
      }
    ];
    const BADGE_MAP = Object.fromEntries(BADGE_CATALOG.map(b => [b.id, b]));

    function getCoinColors(palette) {
      switch (palette) {
        case 'emerald':
          return { rim: '#10b981', rimDark: '#065f46', face: '#064e3b', inner: '#34d399', accent: '#ecfdf5' };
        case 'gold-emerald':
          return { rim: '#fbbf24', rimDark: '#b45309', face: '#064e3b', inner: '#fde68a', accent: '#4ade80' };
        case 'emerald-gold':
          return { rim: '#34d399', rimDark: '#047857', face: '#1e293b', inner: '#fbbf24', accent: '#fef3c7' };
        case 'gold':
          return { rim: '#f59e0b', rimDark: '#92400e', face: '#451a03', inner: '#fcd34d', accent: '#fef3c7' };
        case 'silver':
          return { rim: '#cbd5e1', rimDark: '#475569', face: '#1e293b', inner: '#f1f5f9', accent: '#ffffff' };
        case 'platinum':
          return { rim: '#38bdf8', rimDark: '#0369a1', face: '#0f172a', inner: '#bae6fd', accent: '#ffffff' };
        case 'sky':
          return { rim: '#22d3ee', rimDark: '#0e7490', face: '#083344', inner: '#a5f3fc', accent: '#ecfeff' };
        default:
          return { rim: '#d97706', rimDark: '#78350f', face: '#291509', inner: '#fbbf24', accent: '#fef3c7' };
      }
    }

    function renderBadgeCoinSVG(badge, size = 36, locked = false) {
      const c = locked
        ? { rim: '#475569', rimDark: '#1e293b', face: '#0f172a', inner: '#64748b', accent: '#94a3b8' }
        : getCoinColors(badge.palette);

      if (badge.id.startsWith('roar-') && badge.id !== 'roar-status') {
        const pawFill = locked ? '#1e293b' : '#0E6B38';
        const pawHighlight = locked ? '#334155' : '#16a34a';
        const pawStroke = locked ? '#475569' : '#4ade80';
        const letterColor = locked ? '#94a3b8' : '#ffffff';

        return `
          <svg viewBox="0 0 64 64" width="${size}" height="${size}" class="shrink-0 drop-shadow-md ${locked ? 'opacity-55' : ''}" aria-label="${badge.name}">
            <ellipse cx="10.5" cy="24" rx="5.8" ry="8" transform="rotate(-24 10.5 24)" fill="${pawFill}" stroke="${pawStroke}" stroke-width="2.4"/>
            <ellipse cx="23.5" cy="12.5" rx="6.2" ry="8.8" transform="rotate(-10 23.5 12.5)" fill="${pawFill}" stroke="${pawStroke}" stroke-width="2.4"/>
            <ellipse cx="40.5" cy="12.5" rx="6.2" ry="8.8" transform="rotate(10 40.5 12.5)" fill="${pawFill}" stroke="${pawStroke}" stroke-width="2.4"/>
            <ellipse cx="53.5" cy="24" rx="5.8" ry="8" transform="rotate(24 53.5 24)" fill="${pawFill}" stroke="${pawStroke}" stroke-width="2.4"/>
            <path d="M32 24.5 C40.5 24.5, 48.5 30.5, 51.5 40.5 C54.5 50, 48.5 59.5, 39 58.5 C35 58, 33.5 56.2, 32 56.2 C30.5 56.2, 29 58, 25 58.5 C15.5 59.5, 9.5 50, 12.5 40.5 C15.5 30.5, 23.5 24.5, 32 24.5 Z" fill="${pawHighlight}" stroke="${pawStroke}" stroke-width="2.6" stroke-linejoin="round"/>
            <text x="32" y="51.5" text-anchor="middle" fill="${letterColor}" stroke="${locked ? 'none' : '#052e16'}" stroke-width="1.2" paint-order="stroke" font-family="Oswald, sans-serif" font-weight="700" font-size="27" letter-spacing="0.5">${badge.letter}</text>
          </svg>
        `;
      }

      let innerGraphic = '';
      if (badge.id === 'roar-status') {
        const maneFill = locked ? '#475569' : '#f59e0b';
        const maneStroke = locked ? '#64748b' : '#fde68a';
        const faceFill = locked ? '#334155' : '#fcd34d';
        const mouthFill = locked ? '#1e293b' : '#7f1d1d';
        const tongueFill = locked ? '#64748b' : '#ef4444';
        const fangFill = locked ? '#cbd5e1' : '#ffffff';

        innerGraphic = `
          <polygon points="32,10 36,15 43,12 43,18 49,20 46,26 50,31 44,35 45,41 38,40 32,44 26,40 19,41 20,35 14,31 18,26 15,20 21,18 21,12 28,15" fill="${maneFill}" stroke="${maneStroke}" stroke-width="1.4" stroke-linejoin="round"/>
          <circle cx="22.5" cy="19.5" r="3" fill="${faceFill}" stroke="${maneStroke}" stroke-width="1"/>
          <circle cx="41.5" cy="19.5" r="3" fill="${faceFill}" stroke="${maneStroke}" stroke-width="1"/>
          <ellipse cx="32" cy="28" rx="9.5" ry="9" fill="${faceFill}"/>
          <path d="M25.5 23.5 L29.5 25.2 M38.5 23.5 L34.5 25.2" stroke="#1e293b" stroke-width="1.8" stroke-linecap="round"/>
          <circle cx="28" cy="26.2" r="1.3" fill="#0f172a"/>
          <circle cx="36" cy="26.2" r="1.3" fill="#0f172a"/>
          <polygon points="29.5,28.5 34.5,28.5 32,31" fill="#78350f"/>
          <path d="M26.5 31.8 Q32 30.2 37.5 31.8 Q37 39.2 32 39.2 Q27 39.2 26.5 31.8 Z" fill="${mouthFill}"/>
          <polygon points="28,31.8 29.8,31.8 28.9,34.6" fill="${fangFill}"/>
          <polygon points="34.2,31.8 36,31.8 35.1,34.6" fill="${fangFill}"/>
          <ellipse cx="32" cy="37.4" rx="2.7" ry="1.5" fill="${tongueFill}"/>
          <text x="32" y="53" text-anchor="middle" fill="${c.inner}" font-family="Oswald, sans-serif" font-weight="700" font-size="11.5" letter-spacing="1.2">ROAR</text>
        `;
      } else if (badge.id === 'perfect-round') {
        innerGraphic = `
          <path d="M32 14 L46 20 V32 C46 41 40 48 32 51 C24 48 18 41 18 32 V20 Z" fill="none" stroke="${c.inner}" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M25 32 L30 37 L40 26" fill="none" stroke="${c.accent}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
        `;
      } else if (badge.id.startsWith('streak-')) {
        const num = badge.id.split('-')[1];
        innerGraphic = `
          <path d="M32 14 C38 22 44 27 44 35 C44 43 38.5 49 32 49 C25.5 49 20 43 20 35 C20 30 23 25 26 22 C26 26 28 28 30 28 C29 22 30 18 32 14 Z" fill="none" stroke="${c.inner}" stroke-width="3" stroke-linejoin="round"/>
          <text x="32" y="42" text-anchor="middle" fill="${c.accent}" font-family="Oswald, sans-serif" font-weight="700" font-size="${num.length >= 2 ? '13.5' : '15.5'}">${num}</text>
        `;
      } else if (badge.id.startsWith('pts-')) {
        const num = badge.id.split('-')[1];
        const fontSize = num.length >= 3 ? '12' : '14';
        innerGraphic = `
          <polygon points="32,13 37,23 48,25 40,33 42,44 32,39 22,44 24,33 16,25 27,23" fill="none" stroke="${c.inner}" stroke-width="2.6" stroke-linejoin="round"/>
          <text x="32" y="36" text-anchor="middle" fill="${c.accent}" font-family="Oswald, sans-serif" font-weight="700" font-size="${fontSize}">${num}</text>
        `;
      } else if (badge.id === 'squad-sync') {
        innerGraphic = `
          <circle cx="25" cy="32" r="9" fill="none" stroke="${c.inner}" stroke-width="3"/>
          <circle cx="39" cy="32" r="9" fill="none" stroke="${c.accent}" stroke-width="3"/>
        `;
      } else {
        innerGraphic = `
          <g transform="translate(15, 14) scale(0.34)" fill="${c.inner}">
            <path d="M48 44 C53 43, 59 50, 65 58 C71 66, 77 73, 75 81 C73 89, 64 93, 53 92 C45 91, 41 88, 34 89 C25 90, 17 85, 16 77 C15 70, 22 65, 28 58 C35 50, 42 45, 48 44 Z"/>
            <circle cx="18" cy="43" r="10"/>
            <circle cx="38" cy="27" r="11"/>
            <circle cx="65" cy="27" r="11"/>
            <circle cx="83" cy="46" r="10"/>
          </g>
        `;
      }

      return `
        <svg viewBox="0 0 64 64" width="${size}" height="${size}" class="shrink-0 drop-shadow-md ${locked ? 'opacity-50' : ''}" aria-label="${badge.name}">
          <circle cx="32" cy="32" r="30" fill="${c.rim}" stroke="${c.rimDark}" stroke-width="2"/>
          <circle cx="32" cy="32" r="25" fill="${c.face}" stroke="${c.inner}" stroke-width="1.8" stroke-dasharray="3 2"/>
          ${innerGraphic}
        </svg>
      `;
    }

    function renderSpinningLeaderboardBadge(badge, size = 28, delaySec = 0) {
      const svg = renderBadgeCoinSVG(badge, size, false);
      return `
        <span class="leaderboard-coin-wrap" tabindex="0" aria-label="${badge.name}: ${badge.description}">
          <span class="leaderboard-coin-spin" style="width:${size}px; height:${size}px; animation-delay:${delaySec}s;">
            <span class="coin-layer coin-layer-back">${svg}</span>
            <span class="coin-layer coin-layer-mid-3">${svg}</span>
            <span class="coin-layer coin-layer-mid-2">${svg}</span>
            <span class="coin-layer coin-layer-mid-1">${svg}</span>
            <span class="coin-layer coin-layer-front">${svg}</span>
          </span>
          <span class="leaderboard-coin-tooltip" role="tooltip">
            <span class="block font-broadcast text-xs tracking-wide text-emerald-300 uppercase leading-tight">${badge.name}</span>
            <span class="block text-[10px] font-medium text-slate-200 leading-snug mt-0.5">${badge.description}</span>
          </span>
        </span>
      `;
    }

    // =========================================================================
    // STATE INITIALIZATION & PERSISTENCE
    // =========================================================================
    function createDefaultState() {
      const round1Scores = {
        'odden':            { points: 16, streak: 6, missedDays: 0 },
        'ulloa-barshak':    { points: 16, streak: 6, missedDays: 0 },
        'figueroa-meinke':  { points: 15, streak: 6, missedDays: 0 },
        'andrada':          { points: 14, streak: 4, missedDays: 0 },
        'gomez-wojdyla':    { points: 13, streak: 6, missedDays: 0 },
        'staats-dombele':   { points: 13, streak: 5, missedDays: 0 },
        'campanella-saiz':  { points: 12, streak: 0, missedDays: 0 },
        'quinn-cooksey':    { points: 12, streak: 5, missedDays: 0 },
        'butera-threewitt': { points: 11, streak: 1, missedDays: 0 },
        'santner-kohler':   { points: 11, streak: 6, missedDays: 0 },
        'herren':           { points: 9,  streak: 1, missedDays: 0 },
        'klein-werner':     { points: 7,  streak: 1, missedDays: 0 }
      };

      const round1 = {
        id: 'round-1',
        name: 'Round 1 • Classic 12 Showdown',
        formatId: 'classic-12',
        roundDate: '2026-10-15',
        dateLabel: 'Completed Round',
        completed: true,
        entries: ALL_CLASSES.map((cls, i) => ({
          id: `r1-cls-${i}`,
          teamName: cls.name,
          icon: cls.grade === '4th' ? '4️⃣' : '5️⃣',
          classes: [{
            classId: cls.id,
            points: round1Scores[cls.id].points,
            status: 'Yes',
            streak: round1Scores[cls.id].streak,
            missedDays: round1Scores[cls.id].missedDays
          }]
        })),
        meta: {}
      };

      const round2Teams = [
        { id: 'r2-tigers',   name: 'Tigers',   logoKey: 'tigers',   icon: '🐅', classes: [
          { classId: 'butera-threewitt', points: 12, status: 'No',  streak: 0, missedDays: 0 },
          { classId: 'andrada',          points: 12, status: 'Yes', streak: 0, missedDays: 0 }
        ]},
        { id: 'r2-pumas',    name: 'Pumas',    logoKey: 'pumas',    icon: '🐾', classes: [
          { classId: 'staats-dombele',   points: 12, status: 'Yes', streak: 0, missedDays: 0 },
          { classId: 'campanella-saiz',  points: 11, status: 'No',  streak: 0, missedDays: 0 }
        ]},
        { id: 'r2-jaguars',  name: 'Jaguars',  logoKey: 'jaguars',  icon: '🐆', classes: [
          { classId: 'figueroa-meinke',  points: 11, status: 'No',  streak: 0, missedDays: 0 },
          { classId: 'santner-kohler',   points: 11, status: 'No',  streak: 0, missedDays: 0 }
        ]},
        { id: 'r2-cheetahs', name: 'Cheetahs', logoKey: 'cheetahs', icon: '⚡', classes: [
          { classId: 'quinn-cooksey',    points: 10, status: 'Yes', streak: 1, missedDays: 0 },
          { classId: 'gomez-wojdyla',    points: 10, status: 'Yes', streak: 1, missedDays: 0 }
        ]},
        { id: 'r2-leopards', name: 'Leopards', logoKey: 'leopards', icon: '🌟', classes: [
          { classId: 'ulloa-barshak',    points: 10, status: 'Yes', streak: 0, missedDays: 0 },
          { classId: 'herren',           points: 10, status: 'No',  streak: 0, missedDays: 0 }
        ]},
        { id: 'r2-panthers', name: 'Panthers', logoKey: 'panthers', icon: '🖤', classes: [
          { classId: 'odden',            points: 9,  status: 'Yes', streak: 0, missedDays: 0 },
          { classId: 'klein-werner',     points: 9,  status: 'No',  streak: 0, missedDays: 0 }
        ]}
      ];

      const round2 = {
        id: 'round-2',
        name: 'Round 2 • Big Cat Teams',
        formatId: 'big-cat-duos',
        roundDate: '2026-12-14',
        dateLabel: 'Active Round',
        lastCheckInDate: getGurneeDateKey(),
        completed: false,
        entries: round2Teams.map(t => ({
          id: t.id,
          teamName: t.name,
          logoKey: t.logoKey,
          icon: t.icon,
          classes: t.classes
        })),
        meta: {}
      };

      const now = Date.now();
      return {
        activeTab: 'quicklook',
        previousTab: 'round-2',
        activeRoundId: 'round-2',
        selectedProfileClassId: 'butera-threewitt',
        selectedProfileTeamId: 'r2-tigers',
        trendsSelectedClassId: '',
        trendsScope: 'total',
        spotlightReturnClassId: '',
        projectorMode: false,
        showTimer: true,
        boardCompact: true,
        rounds: [round1, round2],
        classBadges: {
          'butera-threewitt': {
            'roar-r1': { earnedAt: now - 50000, roundId: 'round-2' },
            'roar-o':  { earnedAt: now - 40000, roundId: 'round-2' }
          },
          'andrada': {
            'roar-r1': { earnedAt: now - 60000, roundId: 'round-2' },
            'roar-o':  { earnedAt: now - 50000, roundId: 'round-2' },
            'roar-a':  { earnedAt: now - 40000, roundId: 'round-2' },
            'roar-r2': { earnedAt: now - 30000, roundId: 'round-2' }
          },
          'quinn-cooksey': {
            'roar-r1': { earnedAt: now - 35000, roundId: 'round-2' }
          }
        }
      };
    }

    function normalizeStateData(parsed) {
      if (!parsed || !Array.isArray(parsed.rounds) || parsed.rounds.length === 0) return null;
      if (!parsed.classBadges) parsed.classBadges = {};
      if (!parsed.activeRoundId) parsed.activeRoundId = parsed.rounds[parsed.rounds.length - 1].id;
      if (!parsed.activeTab) parsed.activeTab = parsed.activeRoundId;
      if (typeof parsed.boardCompact !== 'boolean') parsed.boardCompact = true;
      if (typeof parsed.showTimer !== 'boolean') parsed.showTimer = true;
      if (parsed.trendsScope !== 'current' && parsed.trendsScope !== 'total') parsed.trendsScope = 'total';
      return parsed;
    }

    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return createDefaultState();
        return normalizeStateData(JSON.parse(raw)) || createDefaultState();
      } catch (e) {
        return createDefaultState();
      }
    }

    let state = loadState();
    let pendingTrendsRenderTimer = null;
    let completedPodiumCardIndex = 0;
    let completedPodiumRoundKey = '';
    let selectedBadgesClassId = '';
    let openLeaderboardEditKey = '';
    let selectedGradeRoundBar = { '4th': '', '5th': '' };
    let firebaseAuth = null;
    let firebaseGoogleProvider = null;
    let firebaseStateRef = null;
    let firebaseCurrentUser = null;
    let firebaseCoachAuthorized = false;
    let firebaseAuthCheckPending = false;
    let firebaseSnapshotReceived = false;
    let firebaseCloudHasData = false;
    let firebaseApplyingRemote = false;
    let firebaseSeedStarted = false;
    let firebaseWriteTimer = null;
    let mobileTimerPlaceholder = null;
    let mobileTimerReturnFocus = null;
    let badgeMigrationPending = false;

    function ensureClassBadgeStore(classId) {
      if (!state.classBadges || typeof state.classBadges !== 'object') {
        state.classBadges = {};
      }
      if (!state.classBadges[classId] || typeof state.classBadges[classId] !== 'object') {
        state.classBadges[classId] = {};
      }
      return state.classBadges[classId];
    }

    function ensureBadgeProgress() {
      if (state.badgeProgress && state.badgeProgress.version === 1) {
        const progress = state.badgeProgress;
        if (!progress.pointBaselines || !progress.streaks) {
          throw new Error('Badge progress is missing its point or streak baseline.');
        }
        // Firebase Realtime Database omits empty objects and arrays.
        if (!progress.streakDates) progress.streakDates = {};
        if (!progress.roundPointBaselines) progress.roundPointBaselines = {};
        if (!progress.completedRoundIds) progress.completedRoundIds = [];
        if (!progress.checkInsByRound) progress.checkInsByRound = {};
        return progress;
      }

      const pointBaselines = Object.fromEntries(ALL_CLASSES.map(cls => [cls.id, getClassAllTimePoints(cls.id)]));
      const roundPointBaselines = Object.fromEntries((state.rounds || []).map(round => {
        const classPoints = {};
        (round.entries || []).forEach(entry => {
          (entry.classes || []).forEach(classEntry => {
            classPoints[classEntry.classId] = (classPoints[classEntry.classId] || 0) + (Number(classEntry.points) || 0);
          });
        });
        return [round.id, classPoints];
      }));
      state.classBadges = {};
      state.badgeProgress = {
        version: 1,
        pointBaselines,
        roundPointBaselines,
        streaks: Object.fromEntries(ALL_CLASSES.map(cls => [cls.id, 0])),
        streakDates: {},
        completedRoundIds: (state.rounds || []).filter(round => round.completed).map(round => round.id),
        checkInsByRound: {}
      };
      badgeMigrationPending = true;
      saveStateLocally();
      return state.badgeProgress;
    }

    function persistBadgeMigrationIfAllowed() {
      if (!badgeMigrationPending) return;
      saveStateLocally();
      if (firebaseCoachAuthorized && firebaseSnapshotReceived && !firebaseApplyingRemote) {
        badgeMigrationPending = false;
        saveState();
      }
    }

    function recordBadgeCheckIn(round, entry, classId, status) {
      const progress = ensureBadgeProgress();
      const todayKey = getGurneeDateKey();
      if (status === 'Yes') {
        if (progress.streakDates[classId] !== todayKey) {
          progress.streaks[classId] = (Number(progress.streaks[classId]) || 0) + 1;
          progress.streakDates[classId] = todayKey;
        }
      } else if (status === 'No') {
        progress.streaks[classId] = 0;
      }

      if (!round || !entry || !Array.isArray(entry.classes) || status === 'Please Update') return;
      if (!progress.checkInsByRound[round.id]) progress.checkInsByRound[round.id] = {};
      progress.checkInsByRound[round.id][classId] = status === 'Yes' ? todayKey : '';

      const allCheckedInToday = entry.classes.length >= 2 && entry.classes.every(classEntry =>
        classEntry.status === 'Yes' &&
        progress.checkInsByRound[round.id][classEntry.classId] === todayKey
      );
      if (status === 'Yes' && allCheckedInToday) {
        entry.classes.forEach(classEntry => {
          const partnerStore = ensureClassBadgeStore(classEntry.classId);
          if (!partnerStore['squad-sync']) {
            partnerStore['squad-sync'] = {
              earnedAt: Date.now(),
              earnedDateKey: todayKey,
              roundId: round.id
            };
          }
        });
      }
    }

    function getEntryTotalPoints(entry) {
      if (!entry || !Array.isArray(entry.classes)) return 0;
      return entry.classes.reduce((sum, c) => sum + (Number(c.points) || 0), 0);
    }

    function getStandingsRanks(entries) {
      const sorted = [...entries].sort((a, b) => getEntryTotalPoints(b) - getEntryTotalPoints(a));
      return sorted.map((entry, index) => ({
        entry,
        rank: sorted.findIndex(other => getEntryTotalPoints(other) === getEntryTotalPoints(entry)) + 1
      }));
    }

    function getCompletedPodiumSlots(entries) {
      const ranked = getStandingsRanks(entries).filter(item => item.rank <= 3);
      const slots = ranked.map(({ entry, rank }, placeIndex) => {
        const tied = ranked.filter(item => getEntryTotalPoints(item.entry) === getEntryTotalPoints(entry)).length > 1;
        const ordinal = ['1ST', '2ND', '3RD'][rank - 1];
        return {
          entry, rank, placeIndex,
          medal: ['🥇', '🥈', '🥉'][rank - 1],
          placeLabel: `${tied ? 'TIED ' : ''}${ordinal} PLACE`,
          styleCls: `podium-${rank}`
        };
      });
      return slots.length > 1 ? [slots[1], slots[0], ...slots.slice(2)] : slots;
    }

    function recordStandings(round, scoreChanged = false) {
      if (!round || round.completed || !Array.isArray(round.entries) || !round.entries.length) return;
      if (!round.meta || typeof round.meta !== 'object') round.meta = {};
      if (!round.meta.standingsTracking) {
        round.meta.standingsTracking = { startedAt: Date.now(), updates: 0, entries: [] };
      }
      const tracking = round.meta.standingsTracking;
      const ranked = getStandingsRanks(round.entries);
      if (!Array.isArray(tracking.snapshots) || !tracking.snapshots.length) {
        tracking.snapshots = [{
          date: getGurneeDateKey(),
          ranks: ranked.map(({ entry, rank }) => ({ id: entry.id, rank }))
        }];
      }
      if (scoreChanged) tracking.updates += 1;
      ranked.forEach(({ entry, rank }) => {
        let record = tracking.entries.find(item => item.id === entry.id);
        if (!record) {
          record = { id: entry.id, worstRank: rank, bestRank: rank, biggestRise: 0, biggestFall: 0 };
          tracking.entries.push(record);
        }
        record.worstRank = Math.max(record.worstRank, rank);
        record.bestRank = Math.min(record.bestRank, rank);
        record.biggestRise = Math.max(record.biggestRise, record.worstRank - rank);
        record.biggestFall = Math.max(record.biggestFall, rank - record.bestRank);
      });
      if (scoreChanged) {
        const snapshot = {
          date: getGurneeDateKey(),
          ranks: ranked.map(({ entry, rank }) => ({ id: entry.id, rank }))
        };
        const lastIndex = tracking.snapshots.length - 1;
        if (lastIndex > 0 && tracking.snapshots[lastIndex].date === snapshot.date) {
          tracking.snapshots[lastIndex] = snapshot;
        } else {
          tracking.snapshots.push(snapshot);
        }
      }
    }

    function renderStandingsProgress(round) {
      const tracking = round.meta && round.meta.standingsTracking;
      const snapshots = tracking && Array.isArray(tracking.snapshots) ? tracking.snapshots : [];
      const entries = Array.isArray(round.entries) ? round.entries : [];
      if (snapshots.length < 2) {
        return '<p class="text-sm text-slate-300">Not enough recorded standings for a graph. Tracking begins with score updates made in the app.</p>';
      }
      const colors = ['#34d399', '#fbbf24', '#38bdf8', '#fb7185', '#c084fc', '#fb923c',
        '#a3e635', '#f472b6', '#2dd4bf', '#facc15', '#a5b4fc', '#fca5a5'];
      const width = Math.max(560, 72 * (snapshots.length - 1) + 100);
      const height = Math.max(220, entries.length * 28 + 80);
      const left = 44, right = 20, top = 24, bottom = 45;
      const x = index => left + index * (width - left - right) / (snapshots.length - 1);
      const y = rank => top + (rank - 1) * (height - top - bottom) / Math.max(1, entries.length - 1);
      const getRank = (snapshot, id) => {
        const item = Array.isArray(snapshot.ranks) && snapshot.ranks.find(value => value.id === id);
        return item && Number.isInteger(item.rank) && item.rank >= 1 && item.rank <= entries.length ? item.rank : null;
      };
      const grid = entries.map((entry, index) => {
        const position = y(index + 1);
        return `<line x1="${left}" y1="${position}" x2="${width - right}" y2="${position}" stroke="#334155" stroke-dasharray="3 4"/>
          <text x="${left - 8}" y="${position + 4}" fill="#cbd5e1" text-anchor="end" font-size="12">#${index + 1}</text>`;
      }).join('');
      const series = entries.map((entry, index) => {
        const color = colors[index % colors.length];
        let last = null;
        return snapshots.map((snapshot, snapshotIndex) => {
          const rank = getRank(snapshot, entry.id);
          if (rank === null) {
            last = null;
            return '';
          }
          const point = { x: x(snapshotIndex), y: y(rank) };
          const line = last ? `<line x1="${last.x}" y1="${last.y}" x2="${point.x}" y2="${point.y}" stroke="${color}" stroke-width="2.5"/>` : '';
          last = point;
          return `${line}<circle cx="${point.x}" cy="${point.y}" r="4" fill="${color}" stroke="#07130e" stroke-width="1">
            <title>${escapeHTML(entry.teamName)}: #${rank} on ${escapeHTML(snapshot.date)}</title></circle>`;
        }).join('');
      }).join('');
      const dates = snapshots.map((snapshot, index) => {
        if (index !== 0 && index !== snapshots.length - 1 && index % Math.ceil(snapshots.length / 6) !== 0) return '';
        return `<text x="${x(index)}" y="${height - 15}" fill="#cbd5e1" text-anchor="middle" font-size="11">${index === 0 ? 'Start' : escapeHTML(snapshot.date)}</text>`;
      }).join('');
      const legend = entries.map((entry, index) => `<span class="inline-flex items-center gap-1.5">
        <span aria-hidden="true" style="background:${colors[index % colors.length]}" class="w-3 h-3 rounded-full"></span>${escapeHTML(entry.teamName)}</span>`).join('');
      const tableRows = snapshots.map((snapshot, index) => `<tr><th scope="row" class="text-left pr-3 py-1">${escapeHTML(snapshot.date)}${index === 0 ? ' (recording began)' : ''}</th>${entries.map(entry => {
        const rank = getRank(snapshot, entry.id);
        return `<td class="text-center px-2">${rank === null ? '—' : '#' + rank}</td>`;
      }).join('')}</tr>`).join('');
      return `<p class="text-xs text-slate-400 mb-3">Rank when graph recording began and after the last in-app score update each day. Earlier standings are not shown; ties share a rank and corrections can affect movement.</p>
        <div class="overflow-x-auto"><svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Standings ranking over recorded days. The table below contains the same information.">
          ${grid}${series}${dates}
        </svg></div>
        <div class="flex flex-wrap gap-x-4 gap-y-2 text-xs font-bold text-slate-200 mt-3">${legend}</div>
        <details class="mt-3 text-xs text-slate-300"><summary class="cursor-pointer">View standings data</summary>
          <div class="overflow-x-auto mt-2"><table><thead><tr><th class="text-left pr-3">Date</th>${entries.map(entry => `<th scope="col" class="px-2">${escapeHTML(entry.teamName)}</th>`).join('')}</tr></thead><tbody>${tableRows}</tbody></table></div>
        </details>`;
    }

    function getRoundRecap(round) {
      const entries = Array.isArray(round.entries) ? round.entries : [];
      const ranked = getStandingsRanks(entries);
      if (!ranked.length) return { highlights: [], historyNote: 'No results are available yet.' };
      const topPoints = getEntryTotalPoints(ranked[0].entry);
      const winners = ranked.filter(item => item.rank === 1).map(item => item.entry.teamName);
      const runnerUp = ranked.find(item => item.rank > 1);
      const highlights = [
        {
          label: winners.length > 1 ? 'Shared first place' : 'Round winner',
          text: `${winners.join(', ')} finished with ${topPoints} points.`
        },
        {
          label: 'Points earned',
          text: `${entries.reduce((sum, entry) => sum + getEntryTotalPoints(entry), 0)} points across ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}.`
        }
      ];
      if (winners.length === 1 && runnerUp) {
        const gap = topPoints - getEntryTotalPoints(runnerUp.entry);
        highlights.push({ label: 'Winning margin', text: `${gap} ${gap === 1 ? 'point' : 'points'} ahead of ${runnerUp.entry.teamName}.` });
      }
      const tracking = round.meta && round.meta.standingsTracking;
      const records = tracking && Array.isArray(tracking.entries) ? tracking.entries : [];
      const biggestRise = Math.max(0, ...records.map(item => Number(item.biggestRise) || 0));
      if (biggestRise > 0) {
        const climbers = records.filter(item => item.biggestRise === biggestRise)
          .map(item => entries.find(entry => entry.id === item.id))
          .filter(Boolean)
          .map(entry => entry.teamName);
        if (climbers.length) {
          highlights.push({
            label: 'Biggest observed climb',
            text: `${climbers.join(', ')} climbed ${biggestRise} ${biggestRise === 1 ? 'place' : 'places'} during recorded updates.`
          });
        }
      }
      const biggestFall = Math.max(0, ...records.map(item => Number(item.biggestFall) || 0));
      if (biggestFall > 0) {
        const fallers = records.filter(item => item.biggestFall === biggestFall)
          .map(item => entries.find(entry => entry.id === item.id))
          .filter(Boolean)
          .map(entry => entry.teamName);
        if (fallers.length) {
          highlights.push({
            label: 'Biggest observed drop',
            text: `${fallers.join(', ')} dropped ${biggestFall} ${biggestFall === 1 ? 'place' : 'places'} during recorded updates.`
          });
        }
      }
      const historyNote = tracking
        ? 'Standings movement is based on score updates recorded in the app after tracking began; corrections can affect it.'
        : 'Standings movement was not recorded for this round. Future rounds track score updates made in the app.';
      return { highlights, historyNote };
    }

    function formatLandmarkDistance(distance, unitShort) {
      if (distance > 0 && distance < 0.5) return `less than 1 ${unitShort}`;
      return `${Math.round(distance).toLocaleString('en-US')} ${unitShort}`;
    }

    function renderLandmarkExpedition(round) {
      const expedition = round.meta && round.meta.landmarkExpedition;
      const destination = expedition && LANDMARK_DESTINATIONS[expedition.destinationId];
      if (!destination) {
        return '<div class="glass-card rounded-2xl p-4 border border-amber-400/35"><p class="text-sm text-slate-200">Landmark Expedition settings are unavailable for this round.</p></div>';
      }

      const goal = Number(expedition.pointGoal);
      if (!Number.isInteger(goal) || goal < 120 || goal > 240) {
        return '<div class="glass-card rounded-2xl p-4 border border-amber-400/35"><p class="text-sm text-slate-200">The school point goal is invalid. Ask a coach to review this expedition.</p></div>';
      }
      const classPoints = new Map();
      (round.entries || []).forEach(entry => {
        (entry.classes || []).forEach(classEntry => {
          classPoints.set(classEntry.classId, (classPoints.get(classEntry.classId) || 0) + (Number(classEntry.points) || 0));
        });
      });
      const totalPoints = Array.from(classPoints.values()).reduce((sum, points) => sum + points, 0);
      const percent = Math.min(100, (totalPoints / goal) * 100);
      const distancePerPoint = destination.distance / goal;
      const distanceTravelled = totalPoints * distancePerPoint;
      const reached = totalPoints >= goal;
      const contributions = Array.from(classPoints, ([classId, points]) => ({
        classId,
        name: (CLASS_MAP[classId] && CLASS_MAP[classId].name) || classId,
        points,
        distance: points * distancePerPoint
      })).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));

      return `<section class="glass-card rounded-2xl p-4 sm:p-5 border border-amber-400/35 space-y-4" aria-labelledby="landmark-expedition-title">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div class="text-xs font-black uppercase tracking-wider text-amber-300">🗺️ Landmark Expedition</div>
            <h3 id="landmark-expedition-title" class="font-broadcast text-2xl sm:text-3xl text-white mt-1">${escapeHTML(destination.name)}</h3>
            <p class="text-xs sm:text-sm text-slate-300 mt-1">Every classroom adds to the school’s shared journey.</p>
          </div>
          <div class="rounded-xl bg-slate-950/80 border border-amber-400/30 px-3 py-2 text-right">
            <div class="text-[10px] font-black uppercase tracking-wide text-amber-200">School progress</div>
            <div class="font-broadcast text-xl sm:text-2xl text-amber-300">${formatLandmarkDistance(distanceTravelled, destination.unitShort)}</div>
            <div class="text-xs text-slate-300">of ${formatLandmarkDistance(destination.distance, destination.unitShort)}</div>
          </div>
        </div>
        <div>
          <div class="flex items-center justify-between gap-3 text-xs sm:text-sm font-bold text-slate-200 mb-1.5">
            <span>${totalPoints.toLocaleString('en-US')} / ${goal} school points</span>
            <span>${reached ? '🏁 Destination reached!' : `${Math.floor(percent)}% there`}</span>
          </div>
          <div class="h-4 rounded-full bg-slate-950 border border-amber-500/20 overflow-hidden" role="progressbar" aria-label="School-wide landmark expedition progress" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(totalPoints, goal)}">
            <div class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-300 transition-all duration-500" style="width:${percent}%"></div>
          </div>
          <p class="text-[11px] text-slate-400 mt-1.5">Each point moves the school ${formatLandmarkDistance(distancePerPoint, destination.unitShort)}. Distance labels are rounded; progress uses the exact conversion.</p>
        </div>
        <div class="pt-3 border-t border-amber-500/20">
          <h4 class="text-xs font-black uppercase tracking-wide text-emerald-300 mb-2">Class contributions</h4>
          <ul class="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2">
            ${contributions.map(item => {
              const share = Math.min(100, (item.points / goal) * 100);
              return `<li class="min-w-0">
                <div class="flex items-center justify-between gap-2 text-xs">
                  <span class="font-bold text-slate-100 truncate">${escapeHTML(item.name)}</span>
                  <span class="text-amber-200 font-extrabold whitespace-nowrap">${item.points} pts · ≈ ${formatLandmarkDistance(item.distance, destination.unitShort)}</span>
                </div>
                <div class="h-1.5 mt-1 rounded-full bg-slate-950 overflow-hidden" aria-hidden="true">
                  <div class="h-full bg-emerald-400/80 rounded-full" style="width:${share}%"></div>
                </div>
              </li>`;
            }).join('')}
          </ul>
        </div>
      </section>`;
    }

    // Safely escapes plain text (such as custom round names) before inserting into innerHTML
    function escapeHTML(value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function getClassAllTimePoints(classId) {
      let total = 0;
      (state.rounds || []).forEach(r => {
        (r.entries || []).forEach(e => {
          (e.classes || []).forEach(c => {
            if (c.classId === classId) {
              total += Number(c.points) || 0;
            }
          });
        });
      });
      return total;
    }

    function getClassBestStreak(classId) {
      let best = 0;
      (state.rounds || []).forEach(r => {
        (r.entries || []).forEach(e => {
          (e.classes || []).forEach(c => {
            if (c.classId === classId) {
              best = Math.max(best, Number(c.streak) || 0);
            }
          });
        });
      });
      return best;
    }

    function evaluateAllBadges() {
      const progress = ensureBadgeProgress();
      const now = Date.now();
      const todayKey = getGurneeDateKey(now);

      ALL_CLASSES.forEach(cls => {
        const store = ensureClassBadgeStore(cls.id);
        const totalPts = Math.max(0, getClassAllTimePoints(cls.id) - (Number(progress.pointBaselines[cls.id]) || 0));
        const bestStreak = Number(progress.streaks[cls.id]) || 0;

        const award = (badgeId) => {
          if (!store[badgeId]) {
            store[badgeId] = { earnedAt: now, earnedDateKey: todayKey, roundId: state.activeRoundId || '' };
          }
        };

        if (totalPts >= 1) award('first-pawprint');
        if (totalPts >= 25) award('pts-25');
        if (totalPts >= 50) award('pts-50');
        if (totalPts >= 75) award('pts-75');
        if (totalPts >= 100) award('pts-100');

        if (bestStreak >= 3) award('streak-3');
        if (bestStreak >= 5) award('streak-5');
        if (bestStreak >= 10) award('streak-10');

        const hasAllRoar = ROAR_LETTER_BADGES.every(rb => Boolean(store[rb.id]));
        if (hasAllRoar) {
          award('roar-status');
        } else if (store['roar-status']) {
          delete store['roar-status'];
        }
      });

      (state.rounds || []).forEach(r => {
        if (r.completed && !progress.completedRoundIds.includes(r.id)) {
          (r.entries || []).forEach(entry => {
            (entry.classes || []).forEach(c => {
              const pts = Number(c.points) || 0;
              const priorPoints = Number(progress.roundPointBaselines[r.id] && progress.roundPointBaselines[r.id][c.classId]) || 0;
              const missed = Number(c.missedDays) || 0;
              if (pts > priorPoints && missed === 0) {
                const store = ensureClassBadgeStore(c.classId);
                if (!store['perfect-round']) {
                  store['perfect-round'] = { earnedAt: now, earnedDateKey: todayKey, roundId: r.id };
                }
              }
            });
          });
        }
        if (r.completed && !progress.completedRoundIds.includes(r.id)) {
          progress.completedRoundIds.push(r.id);
        }
        (r.entries || []).forEach(entry => {
          (entry.classes || []).forEach(c => ensureClassBadgeStore(c.classId));
        });
      });
      persistBadgeMigrationIfAllowed();
    }

    function getTotalPointsAcrossAllRounds() {
      let total = 0;
      (state.rounds || []).forEach(r => {
        (r.entries || []).forEach(e => {
          (e.classes || []).forEach(c => {
            total += Number(c.points) || 0;
          });
        });
      });
      return total;
    }

    // Inside renderQuickLook: counts each class marked "Yes" on the live board as +1 and "No" (or unupdated) as 0
    function getPointsEarnedTodayFromLiveBoard(liveRound) {
      if (!liveRound || !Array.isArray(liveRound.entries)) return 0;
      let earnedToday = 0;
      liveRound.entries.forEach(entry => {
        (entry.classes || []).forEach(c => {
          if (c && c.status === 'Yes') {
            earnedToday += 1;
          }
        });
      });
      return earnedToday;
    }

    // [LOCKED FEATURE: QUICK LOOK KPI SVG BADGES]
    const LOCKED_QUICKLOOK_KPI_SVGS = {
      pointsToday: `
        <svg data-locked-kpi-svg="points-today" viewBox="0 0 72 48" class="w-12 h-8 shrink-0 opacity-80" aria-label="+1 Points Badge">
          <rect x="2" y="2" width="68" height="44" rx="11" fill="#064e3b" fill-opacity="0.45" stroke="#34d399" stroke-width="1.5" stroke-opacity="0.38" />
          <text x="36" y="31" text-anchor="middle" fill="#34d399" font-family="Oswald, Impact, sans-serif" font-weight="700" font-size="24" letter-spacing="1">+1</text>
        </svg>
      `,
      activeStreaks: `
        <svg data-locked-kpi-svg="active-streaks" viewBox="0 0 72 48" class="w-12 h-8 shrink-0 opacity-80" aria-label="Active Streaks Badge">
          <rect x="2" y="2" width="68" height="44" rx="11" fill="#451a03" fill-opacity="0.45" stroke="#fbbf24" stroke-width="1.5" stroke-opacity="0.38" />
          <path d="M36 11 C40.5 17.5 45 21.5 45 27.5 C45 33.2 40.8 37.5 36 37.5 C31.2 37.5 27 33.2 27 27.5 C27 23.8 29.2 20.2 31.6 17.8 C31.6 20.8 33.2 22.4 34.8 22.4 C34.1 17.8 34.8 14.2 36 11 Z" fill="none" stroke="#fbbf24" stroke-width="2.4" stroke-linejoin="round" />
        </svg>
      `,
      competitionRounds: `
        <svg data-locked-kpi-svg="competition-rounds" viewBox="0 0 72 48" class="w-12 h-8 shrink-0 opacity-80" aria-label="Competition Rounds Badge">
          <rect x="2" y="2" width="68" height="44" rx="11" fill="#082f49" fill-opacity="0.45" stroke="#38bdf8" stroke-width="1.5" stroke-opacity="0.38" />
          <line x1="25" y1="12" x2="25" y2="36" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round" />
          <path d="M25 13 H47 L42.5 19.5 L47 26 H25 Z" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linejoin="round" />
        </svg>
      `
    };

    function getLockedQuickLookKpiSvg(key) {
      return LOCKED_QUICKLOOK_KPI_SVGS[key] || LOCKED_QUICKLOOK_KPI_SVGS.pointsToday;
    }

    function ensureDailyBaselineForToday() {
      const todayKey = getGurneeDateKey();
      if (!state.dailyBaseline || state.dailyBaseline.dateKey !== todayKey) {
        const classTotals = {};
        ALL_CLASSES.forEach(cls => {
          classTotals[cls.id] = getClassAllTimePoints(cls.id);
        });
        state.dailyBaseline = {
          dateKey: todayKey,
          classTotals
        };
      }
      return state.dailyBaseline;
    }

    function getPointsEarnedTodayDifferential() {
      const baseline = ensureDailyBaselineForToday();
      const baseMap = (baseline && baseline.classTotals) || {};
      let diffTotal = 0;
      ALL_CLASSES.forEach(cls => {
        const currentPts = getClassAllTimePoints(cls.id);
        const startOfDayPts = Number(baseMap[cls.id]) || 0;
        diffTotal += (currentPts - startOfDayPts);
      });
      return diffTotal;
    }

    function renderClassroomProfile() {
      const container = document.getElementById('classroom-profile-content');
      const switcher = document.getElementById('profile-entity-switcher');
      const eyebrow = document.getElementById('profile-page-eyebrow');

      if (state.activeTab === 'teamprofile') {
        const round = getRoundById(state.activeRoundId) || getCurrentLiveRound() || state.rounds[0];
        const entries = (round && round.entries) || [];
        const entry = entries.find(e => e.id === state.selectedProfileTeamId) || entries[0];
        if (!round || !entry) return;

        if (eyebrow) eyebrow.textContent = `${round.name} • Squad Profile`;
        if (switcher) {
          switcher.innerHTML = entries.map(e => `<option value="${e.id}" ${e.id === entry.id ? 'selected' : ''}>${e.teamName}</option>`).join('');
        }
        if (container) {
          const pts = getEntryTotalPoints(entry);
          container.innerHTML = `
            <div class="glass-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                  ${renderEntryLogo(entry, 44)}
                  <div>
                    <div class="text-xs font-black uppercase tracking-wider text-emerald-400">${round.name}</div>
                    <h3 class="font-broadcast text-3xl text-white uppercase">${entry.teamName}</h3>
                  </div>
                </div>
                <div class="font-broadcast text-3xl text-amber-300">${pts} PTS</div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                ${(entry.classes || []).map(c => {
                  const clsInfo = CLASS_MAP[c.classId] || { id: c.classId, name: c.classId, grade: '' };
                  return `
                    <button type="button" onclick="openClassroomProfile('${clsInfo.id}')" class="p-3.5 rounded-xl bg-slate-950/80 hover:bg-slate-900 border border-emerald-500/30 text-left flex items-center justify-between gap-2 cursor-pointer transition">
                      <div>
                        <div class="text-sm font-extrabold text-white">${clsInfo.name}</div>
                        <div class="text-[11px] text-slate-400">${clsInfo.grade} Grade • 🔥 ${Number(c.streak) || 0}d streak</div>
                      </div>
                      <div class="font-broadcast text-2xl text-emerald-300">${Number(c.points) || 0} PTS</div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }
        return;
      }

      const sortedClasses = getAlphabeticalClasses();
      const cls = CLASS_MAP[state.selectedProfileClassId] || sortedClasses[0];
      if (!cls) return;
      state.selectedProfileClassId = cls.id;

      if (eyebrow) eyebrow.textContent = `${cls.grade} Grade • Classroom Profile`;
      if (switcher) {
        switcher.innerHTML = sortedClasses.map(c => `<option value="${c.id}" ${c.id === cls.id ? 'selected' : ''}>${c.name}</option>`).join('');
      }

      const store = ensureClassBadgeStore(cls.id);
      const earnedBadges = BADGE_CATALOG.filter(b => Boolean(store[b.id]));
      const allTimePts = getClassAllTimePoints(cls.id);
      const bestStreak = getClassBestStreak(cls.id);

      if (container) {
        container.innerHTML = `
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="glass-card rounded-2xl p-4">
              <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">All-Time Points</div>
              <div class="font-broadcast text-3xl text-amber-300 mt-1">${allTimePts} PTS</div>
            </div>
            <div class="glass-card rounded-2xl p-4">
              <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Best Streak</div>
              <div class="font-broadcast text-3xl text-emerald-300 mt-1">🔥 ${bestStreak} Days</div>
            </div>
            <div class="glass-card rounded-2xl p-4">
              <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Badges Earned</div>
              <div class="font-broadcast text-3xl text-sky-300 mt-1">🏅 ${earnedBadges.length} / ${BADGE_CATALOG.length}</div>
            </div>
          </div>
          <div class="glass-card rounded-2xl p-5 space-y-3">
            <h3 class="font-broadcast text-2xl text-white uppercase">TROPHY CASE</h3>
            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              ${BADGE_CATALOG.map(badge => {
                const unlocked = Boolean(store[badge.id]);
                const isCoachRoarLetter = !state.projectorMode && badge.category === 'coach';
                const clickAttr = isCoachRoarLetter ? `onclick="toggleCoachRoarBadge('${cls.id}', '${badge.id}')"` : '';
                return `
                  <div ${clickAttr} class="p-3 rounded-xl bg-slate-950/85 border ${unlocked ? 'border-emerald-400/50' : 'border-slate-800'} flex items-center gap-2.5 ${isCoachRoarLetter ? 'cursor-pointer hover:border-amber-300/70' : ''}">
                    ${renderBadgeCoinSVG(badge, 36, !unlocked)}
                    <div class="min-w-0">
                      <div class="text-xs font-extrabold text-white truncate">${badge.shortName}</div>
                      <div class="text-[10px] font-bold ${unlocked ? 'text-emerald-300' : 'text-slate-500'}">${unlocked ? 'Unlocked' : 'Locked'}</div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }
    }

    function getTotalEarnedBadgeCount() {
      return ALL_CLASSES.reduce((total, cls) => {
        const store = ensureClassBadgeStore(cls.id);
        return total + BADGE_CATALOG.filter(badge => Boolean(store[badge.id])).length;
      }, 0);
    }

    function renderBadgeEmptyState(earnedBadgeCount) {
      if (earnedBadgeCount !== 0) return '';
      return `<div class="glass-card rounded-2xl p-4 sm:p-5 border border-amber-400/35" role="status">
        <div class="flex items-start gap-3">
          <span class="text-2xl" aria-hidden="true">🐾</span>
          <div>
            <h3 class="font-broadcast text-xl sm:text-2xl text-amber-300 uppercase">No badges earned yet</h3>
            <p class="text-sm text-slate-200 mt-1">Every classroom starts fresh. Badges will unlock as new points, check-ins, and round milestones are earned from here on.</p>
          </div>
        </div>
      </div>`;
    }

    // Safe fallback helpers for optional view/timer actions
    function renderBadges() {
      const summaryPills = document.getElementById('badges-summary-pills');
      const gridEl = document.getElementById('badges-collection-grid');
      const classBtnsEl = document.getElementById('badges-class-buttons');
      const trophyCaseEl = document.getElementById('badges-selected-trophy-case');

      const earnedBadgeCount = getTotalEarnedBadgeCount();

      ALL_CLASSES.forEach(cls => {
        const store = ensureClassBadgeStore(cls.id);
        ROAR_LETTER_BADGES.every(rb => Boolean(store[rb.id]));
      });

      if (gridEl) {
        const roarStatusBadge = BADGE_MAP['roar-status'];
        const roarBadges = BADGE_CATALOG.filter(b => b.category === 'coach' || b.category === 'roar-master');
        const milestoneBadges = BADGE_CATALOG.filter(b => b.category === 'milestone');

        const renderSection = (sectionTitle, sectionSubtitle, list, headerBadge = null) => {
          const roarHolders = headerBadge
            ? ALL_CLASSES.filter(cls => Boolean(ensureClassBadgeStore(cls.id)[headerBadge.id]))
            : [];
          const headingHTML = headerBadge
            ? `
              <div class="flex items-center gap-3">
                ${renderBadgeCoinSVG(headerBadge, 44, roarHolders.length === 0)}
                <div>
                  <h3 class="font-broadcast text-2xl sm:text-3xl text-white uppercase leading-none">${headerBadge.name}</h3>
                  <div class="text-[11px] font-extrabold uppercase tracking-wider text-amber-300 mt-0.5">${sectionTitle}</div>
                </div>
              </div>
            `
            : `<h3 class="font-broadcast text-2xl text-white uppercase">${sectionTitle}</h3>`;

          return `
            <div class="glass-card rounded-2xl p-4 sm:p-6 space-y-4">
              <div>
                ${headingHTML}
                <p class="text-xs text-slate-300 mt-1.5">${sectionSubtitle}</p>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                ${(list || []).map(badge => {
                  const holders = ALL_CLASSES.filter(cls => Boolean(ensureClassBadgeStore(cls.id)[badge.id]));
                  return `
                    <div class="p-3.5 rounded-2xl bg-slate-950/80 border border-emerald-500/25 flex items-center gap-3">
                      ${renderBadgeCoinSVG(badge, 40, holders.length === 0)}
                      <div class="min-w-0 flex-1">
                        <div class="text-sm font-extrabold text-white truncate">${badge.name}</div>
                        <p class="text-[11px] text-slate-300 leading-snug mt-0.5">${badge.description}</p>
                        <div class="text-[10px] font-bold text-emerald-300 mt-1 truncate">
                          ${holders.length ? holders.slice(0, 2).map(h => h.name).join(', ') : 'Not earned yet'}
                        </div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        };

        gridEl.innerHTML =
          renderBadgeEmptyState(earnedBadgeCount) +
          renderSection('R.O.A.R. Character & Mastery Badges', 'Earned through character leadership and completing all four R.O.A.R. letters.', roarBadges, roarStatusBadge) +
          renderSection('⚡ Running & Milestone Badges', 'Unlocked by new points, check-ins, and completed rounds from the start of the badge season.', milestoneBadges);
      }

      const sortedClasses = getAlphabeticalClasses();
      if (!selectedBadgesClassId || !CLASS_MAP[selectedBadgesClassId]) {
        selectedBadgesClassId = state.selectedProfileClassId || sortedClasses[0]?.id || 'andrada';
      }

      if (classBtnsEl) {
        classBtnsEl.className = 'flex flex-wrap gap-1.5';
        classBtnsEl.innerHTML = sortedClasses.map(cls => {
          const active = cls.id === selectedBadgesClassId;
          return `
            <button type="button" onclick="selectedBadgesClassId='${cls.id}'; renderBadges();" class="px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${active ? 'bg-[#0E6B38] text-white border border-emerald-400/50' : 'bg-slate-900/90 text-slate-300 hover:text-white border border-slate-700/80'}">
              ${cls.name}
            </button>
          `;
        }).join('');
      }

      if (trophyCaseEl) {
        const activeCls = CLASS_MAP[selectedBadgesClassId] || sortedClasses[0];
        if (activeCls) {
          const store = ensureClassBadgeStore(activeCls.id);
          trophyCaseEl.innerHTML = `
            <div class="pt-3 mt-2 border-t border-emerald-500/20 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div class="font-broadcast text-2xl text-white uppercase">${activeCls.name} (${activeCls.grade} Grade)</div>
                  <div class="text-xs text-slate-300">Tap a R.O.A.R. letter coin in Coach mode to toggle character honors.</div>
                </div>
                <button type="button" onclick="openClassroomProfile('${activeCls.id}')" class="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/35 text-xs font-extrabold text-emerald-300 cursor-pointer">
                  Open Profile →
                </button>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                ${BADGE_CATALOG.map(badge => {
                  const unlocked = Boolean(store[badge.id]);
                  const isCoachRoarLetter = !state.projectorMode && badge.category === 'coach';
                  const clickAttr = isCoachRoarLetter ? `onclick="toggleCoachRoarBadge('${activeCls.id}', '${badge.id}')"` : '';
                  return `
                    <div ${clickAttr} class="p-3 rounded-xl bg-slate-950/85 border ${unlocked ? 'border-emerald-400/50' : 'border-slate-800'} flex items-center gap-2.5 ${isCoachRoarLetter ? 'cursor-pointer hover:border-amber-300/70' : ''}">
                      ${renderBadgeCoinSVG(badge, 36, !unlocked)}
                      <div class="min-w-0">
                        <div class="text-xs font-extrabold text-white truncate">${badge.shortName}</div>
                        <div class="text-[10px] font-bold ${unlocked ? 'text-emerald-300' : 'text-slate-500'}">${unlocked ? 'Unlocked' : 'Locked'}</div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }
      }
    }

    function renderTrends() {
      const isCurrentScope = state.trendsScope === 'current';
      const activeRound = getRoundById(state.activeRoundId) || getCurrentLiveRound() || (state.rounds || [])[0];

      const scopeSubtitle = document.getElementById('trends-scope-subtitle');
      if (scopeSubtitle) {
        scopeSubtitle.textContent = isCurrentScope && activeRound
          ? `Showing scores for ${activeRound.name}`
          : 'Showing all-time cumulative totals across every round';
      }

      const setScopePair = (totalId, currentId) => {
        const tBtn = document.getElementById(totalId);
        const cBtn = document.getElementById(currentId);
        if (tBtn) {
          tBtn.className = !isCurrentScope
            ? 'px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer bg-[#0E6B38] text-white'
            : 'px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer text-slate-400 hover:text-white';
        }
        if (cBtn) {
          cBtn.className = isCurrentScope
            ? 'px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer bg-[#0E6B38] text-white'
            : 'px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer text-slate-400 hover:text-white';
        }
      };
      setScopePair('btn-trends-total', 'btn-trends-current');
      setScopePair('btn-table-trends-total', 'btn-table-trends-current');

      const getClassPointsForScope = (classId) => {
        if (!isCurrentScope) return getClassAllTimePoints(classId);
        if (!activeRound) return 0;
        let pts = 0;
        (activeRound.entries || []).forEach(e => {
          (e.classes || []).forEach(c => {
            if (c.classId === classId) pts += Number(c.points) || 0;
          });
        });
        return pts;
      };

      const classRows = ALL_CLASSES.map(cls => {
        const pts = getClassPointsForScope(cls.id);
        const bestStreak = getClassBestStreak(cls.id);
        const badgeCount = Object.keys(ensureClassBadgeStore(cls.id)).length;
        return { cls, pts, bestStreak, badgeCount };
      }).sort((a, b) => (b.pts - a.pts) || (b.bestStreak - a.bestStreak) || a.cls.name.localeCompare(b.cls.name));

      const totalPts = classRows.reduce((sum, r) => sum + r.pts, 0);
      const topClass = classRows[0];
      const pointsLeaders = topClass ? classRows.filter(row => row.pts === topClass.pts) : [];
      const topStreakRow = [...classRows].sort((a, b) => b.bestStreak - a.bestStreak)[0];
      const totalBadgesEarned = classRows.reduce((sum, r) => sum + r.badgeCount, 0);

      const highlightsEl = document.getElementById('trends-highlights-grid');
      if (highlightsEl) {
        highlightsEl.innerHTML = [
          { label: isCurrentScope ? 'Round Points' : 'Season Points', value: `${totalPts} PTS`, sub: isCurrentScope && activeRound ? activeRound.name : `${(state.rounds || []).length} Rounds Tracked`, accent: 'text-emerald-300' },
          { label: pointsLeaders.length > 1 ? 'Points Leaders' : 'Points Leader', value: pointsLeaders.length ? pointsLeaders.map(row => row.cls.name).join(', ') : '—', sub: topClass ? `${topClass.pts} PTS${pointsLeaders.length === 1 ? ` (${topClass.cls.grade} Gr)` : ''}` : '', accent: 'text-amber-300' },
          { label: 'Longest Streak', value: topStreakRow ? `🔥 ${topStreakRow.bestStreak}d` : '0d', sub: topStreakRow ? topStreakRow.cls.name : '', accent: 'text-sky-300' },
          { label: 'Badges Earned', value: `${totalBadgesEarned}`, sub: 'Across 12 Classrooms', accent: 'text-purple-300' }
        ].map(card => `
          <div class="glass-card rounded-2xl p-4 space-y-1">
            <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">${card.label}</div>
            <div class="font-broadcast text-2xl sm:text-3xl ${card.accent} ${card.label === 'Points Leaders' ? 'break-words' : 'truncate'}">${card.value}</div>
            <div class="text-xs text-slate-300 font-semibold truncate">${card.sub}</div>
          </div>
        `).join('');
      }

      const gradeCardsEl = document.getElementById('trends-grade-cards');
      if (gradeCardsEl) {
        const g4Pts = classRows.filter(r => r.cls.grade === '4th').reduce((s, r) => s + r.pts, 0);
        const g5Pts = classRows.filter(r => r.cls.grade === '5th').reduce((s, r) => s + r.pts, 0);
        const maxGradePts = Math.max(1, g4Pts, g5Pts);
        gradeCardsEl.innerHTML = [
          { grade: '4th', title: '4TH GRADE TOTAL', pts: g4Pts, barCls: 'from-emerald-500 to-teal-300' },
          { grade: '5th', title: '5TH GRADE TOTAL', pts: g5Pts, barCls: 'from-amber-500 to-yellow-300' }
        ].map(g => `
          <div class="glass-card rounded-2xl p-4 sm:p-5 space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="font-broadcast text-2xl text-white">${g.title}</span>
              <span class="font-broadcast text-2xl text-emerald-300">${g.pts} PTS</span>
            </div>
            <div class="w-full h-2.5 rounded-full bg-slate-950 overflow-hidden">
              <div class="h-full bg-gradient-to-r ${g.barCls}" style="width:${Math.round((g.pts / maxGradePts) * 100)}%"></div>
            </div>
          </div>
        `).join('');
      }

      const headingEl = document.getElementById('trends-table-heading');
      const scopeNoteEl = document.getElementById('trends-table-scope-note');
      const theadEl = document.getElementById('trends-table-head');
      const tbodyEl = document.getElementById('trends-table-body');

      if (headingEl) {
        headingEl.textContent = isCurrentScope && activeRound
          ? `${activeRound.name.toUpperCase()} STANDINGS BOARD`
          : 'ALL-TIME STANDINGS BOARD';
      }
      if (scopeNoteEl) {
        scopeNoteEl.textContent = isCurrentScope && activeRound
          ? `Points earned in ${activeRound.name}`
          : 'Cumulative points across every round';
      }
      if (theadEl) {
        theadEl.innerHTML = `
          <tr class="bg-slate-950/90 text-[10px] sm:text-[11px] font-black uppercase tracking-tight sm:tracking-wider text-slate-400 border-b border-slate-800">
            <th class="py-2.5 pl-3 pr-1.5 sm:py-3 sm:pl-5 sm:pr-4 w-11 sm:w-auto text-left">#</th>
            <th class="py-2.5 px-1.5 sm:py-3 sm:px-4 w-[42%] sm:w-auto text-left">Classroom</th>
            <th class="py-2.5 px-1 sm:py-3 sm:px-4 text-center align-middle w-14 sm:w-auto">Streak</th>
            <th class="py-2.5 px-1 sm:py-3 sm:px-4 text-center align-middle w-14 sm:w-auto">Badges</th>
            <th class="py-2.5 pl-1.5 pr-3 sm:py-3 sm:pl-4 sm:pr-5 text-right w-17 sm:w-auto">Pts</th>
          </tr>
        `;
      }
      if (tbodyEl) {
        tbodyEl.innerHTML = classRows.map(row => `
          <tr onclick="openClassroomProfile('${row.cls.id}')" class="hover:bg-emerald-950/35 cursor-pointer transition">
            <td class="py-2.5 pl-3 pr-1.5 sm:py-3 sm:pl-5 sm:pr-4 font-broadcast text-sm sm:text-lg text-emerald-400 tabular-nums align-middle">#${classRows.findIndex(item => item.pts === row.pts) + 1}</td>
            <td class="py-2.5 px-1.5 sm:py-3 sm:px-4 leading-tight align-middle">
              <div class="font-extrabold text-[11px] sm:text-sm text-white break-words">${row.cls.name}</div>
              <div class="text-[10px] font-bold text-emerald-400/90">${row.cls.grade} Grade</div>
            </td>
            <td class="py-2.5 px-1 sm:py-3 sm:px-4 text-center align-middle text-sm sm:text-base text-amber-300 font-extrabold whitespace-nowrap tabular-nums"><span class="inline-block">${row.bestStreak}d</span></td>
            <td class="py-2.5 px-1 sm:py-3 sm:px-4 text-center align-middle text-sm sm:text-base text-emerald-300 font-extrabold whitespace-nowrap tabular-nums"><span class="inline-block">${row.badgeCount}</span></td>
            <td class="py-2.5 pl-1.5 pr-3 sm:py-3 sm:pl-4 sm:pr-5 text-right align-middle font-broadcast text-base sm:text-xl text-amber-300 whitespace-nowrap tabular-nums">${row.pts}</td>
          </tr>
        `).join('');
      }
    }
    function closeStudentFormatModal() {
      const modal = document.getElementById('student-format-modal');
      if (modal) modal.classList.add('hidden');
    }
    function toggleRoundCompleted() {
      const round = getRoundById(state.activeRoundId);
      if (!round || state.projectorMode) return;
      round.completed = !round.completed;
      saveState();
      renderAll();
      showToast(round.completed ? `🏁 ${round.name} marked completed!` : `🔓 ${round.name} reopened!`, 'emerald');
    }
    function deleteCurrentRound() {
      if (state.projectorMode || state.rounds.length <= 1) return;
      const idx = state.rounds.findIndex(r => r.id === state.activeRoundId);
      if (idx === -1) return;
      const removed = state.rounds.splice(idx, 1)[0];
      const nextRound = state.rounds[Math.max(0, idx - 1)] || state.rounds[0];
      state.activeRoundId = nextRound.id;
      state.activeTab = nextRound.id;
      saveState();
      renderAll();
      showToast(`🗑️ Deleted ${removed.name}`, 'amber');
    }
    function toggleTimerFullscreen() {
      const dialog = document.getElementById('mobile-timer-dialog');
      if (dialog && dialog.open) {
        const isFullscreen = dialog.classList.toggle('mobile-timer-fullscreen');
        const button = document.getElementById('timer-fullscreen-btn');
        if (button) {
          button.textContent = isFullscreen ? '⛶ Exit Fullscreen' : '⛶ Fullscreen';
          button.setAttribute('aria-pressed', String(isFullscreen));
        }
        return;
      }
      document.body.classList.toggle('timer-fullscreen-mode');
      updateMobileBottomDockVisibility();
      const button = document.getElementById('timer-fullscreen-btn');
      if (button) {
        const isFullscreen = document.body.classList.contains('timer-fullscreen-mode');
        button.textContent = isFullscreen ? '⛶ Exit Fullscreen' : '⛶ Fullscreen';
        button.setAttribute('aria-pressed', String(isFullscreen));
      }
    }

    function initializeMobileTimerPopup() {
      const dialog = document.getElementById('mobile-timer-dialog');
      if (!dialog) return;
      dialog.addEventListener('close', restoreMobileTimerFromPopup);
      window.addEventListener('resize', updateMobileFloatingTimerButton);
      updateMobileFloatingTimerButton();
    }

    function updateMobileFloatingTimerButton() {
      const button = document.getElementById('mobile-floating-timer-btn');
      const dialog = document.getElementById('mobile-timer-dialog');
      if (!button) return;
      const liveRound = getCurrentLiveRound();
      const visible = window.matchMedia('(max-width: 767px)').matches
        && isFirebaseSignedIn()
        && !state.projectorMode
        && Boolean(liveRound)
        && !liveRound.completed
        && !(dialog && dialog.open);
      button.classList.toggle('hidden', !visible);
      button.setAttribute('aria-expanded', String(Boolean(dialog && dialog.open)));
    }

    function openMobileTimerPopup() {
      const dialog = document.getElementById('mobile-timer-dialog');
      const dialogContent = document.getElementById('mobile-timer-dialog-content');
      const timerSection = document.getElementById('timer-card-section');
      const liveRound = getCurrentLiveRound();
      if (!isFirebaseSignedIn() || state.projectorMode || !liveRound || liveRound.completed) return;
      if (!dialog || !dialogContent || !timerSection || typeof dialog.showModal !== 'function') {
        showToast('The mobile timer window is unavailable in this browser.', 'amber');
        return;
      }
      if (dialog.open) return;

      mobileTimerReturnFocus = document.activeElement;
      mobileTimerPlaceholder = document.createComment('Timer return location');
      timerSection.parentNode.insertBefore(mobileTimerPlaceholder, timerSection);
      dialogContent.appendChild(timerSection);
      dialog.showModal();
      document.body.classList.add('mobile-timer-dialog-open');
      renderAll();
      const hideButton = document.getElementById('timer-hide-btn');
      if (hideButton) hideButton.focus();
    }

    function hideTimerPanel() {
      const dialog = document.getElementById('mobile-timer-dialog');
      if (dialog && dialog.open) {
        dialog.close();
        return;
      }
      state.showTimer = false;
      document.body.classList.remove('timer-fullscreen-mode');
      resetTimerFullscreenButton();
      saveState();
      renderAll();
    }

    function resetTimerFullscreenButton() {
      const button = document.getElementById('timer-fullscreen-btn');
      if (!button) return;
      button.textContent = '⛶ Fullscreen';
      button.setAttribute('aria-pressed', 'false');
    }

    function restoreMobileTimerFromPopup() {
      const timerSection = document.getElementById('timer-card-section');
      const dialog = document.getElementById('mobile-timer-dialog');
      if (timerSection && mobileTimerPlaceholder && mobileTimerPlaceholder.parentNode) {
        mobileTimerPlaceholder.parentNode.insertBefore(timerSection, mobileTimerPlaceholder);
        mobileTimerPlaceholder.remove();
      }
      mobileTimerPlaceholder = null;
      document.body.classList.remove('mobile-timer-dialog-open');
      if (dialog) dialog.classList.remove('mobile-timer-fullscreen');
      resetTimerFullscreenButton();
      renderAll();
      const returnFocus = mobileTimerReturnFocus;
      mobileTimerReturnFocus = null;
      if (returnFocus && returnFocus.isConnected && typeof returnFocus.focus === 'function') {
        returnFocus.focus();
      } else {
        updateMobileFloatingTimerButton();
      }
    }
    function toggleTimerPanel() {
      state.showTimer = !state.showTimer;
      if (!state.showTimer) {
        document.body.classList.remove('timer-fullscreen-mode');
        resetTimerFullscreenButton();
      }
      saveState();
      renderAll();
    }
    const DEFAULT_TIMER_SECONDS = 135;
    const SQUAD_SPOTS_SECONDS = 30;
    const TIMER_RING_CIRCUMFERENCE = 2 * Math.PI * 84;

    const TIMER_PHASE_STYLES = {
      squadSpots: {
        label: 'SQUAD SPOTS',
        ringColor: '#f59e0b',
        bannerClass: 'w-full max-w-xl px-6 py-3 rounded-2xl bg-amber-500/25 border border-amber-400/65 text-center transition-colors duration-300',
        textClass: 'font-broadcast text-2xl sm:text-4xl text-amber-300 tracking-wide uppercase inline-flex items-center justify-center gap-2.5 flex-wrap'
      },
      ready: {
        label: 'READY TO RUN',
        ringColor: '#10b981',
        bannerClass: 'w-full max-w-xl px-6 py-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-center transition-colors duration-300',
        textClass: 'font-broadcast text-2xl sm:text-4xl text-emerald-300 tracking-wide uppercase inline-flex items-center justify-center gap-2.5 flex-wrap'
      },
      running: {
        label: 'RUNNING',
        ringColor: '#10b981',
        bannerClass: 'w-full max-w-xl px-6 py-3 rounded-2xl bg-emerald-500/25 border border-emerald-300/70 text-center transition-colors duration-300',
        textClass: 'font-broadcast text-2xl sm:text-4xl text-emerald-200 tracking-wide uppercase inline-flex items-center justify-center gap-2.5 flex-wrap'
      },
      finalPush: {
        label: 'FINAL PUSH • FINISH STRONG',
        ringColor: '#fb7185',
        bannerClass: 'w-full max-w-xl px-5 sm:px-7 py-3 rounded-2xl bg-rose-500/25 border border-rose-400/65 text-center transition-colors duration-300',
        textClass: 'font-broadcast text-xl sm:text-3xl md:text-4xl text-rose-200 tracking-normal sm:tracking-wide leading-snug uppercase inline-flex items-center justify-center gap-2 sm:gap-2.5 flex-wrap'
      },
      walking: {
        label: 'WALKING',
        ringColor: '#38bdf8',
        bannerClass: 'w-full max-w-xl px-6 py-3 rounded-2xl bg-sky-500/20 border border-sky-400/55 text-center transition-colors duration-300',
        textClass: 'font-broadcast text-2xl sm:text-4xl text-sky-200 tracking-wide uppercase inline-flex items-center justify-center gap-2.5 flex-wrap'
      }
    };

    let timerTotalSeconds = DEFAULT_TIMER_SECONDS;
    let timerRemainingSeconds = DEFAULT_TIMER_SECONDS;
    let timerRunning = false;
    let timerIntervalId = null;
    let timerIsSquadSpots = false;

    function formatTimerClock(totalSecs) {
      const safe = Math.max(0, Math.floor(Number(totalSecs) || 0));
      const mins = Math.floor(safe / 60);
      const secs = safe % 60;
      return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    function getActiveTimerRoundAndFormat() {
      const round = getRoundById(state.activeRoundId) || getCurrentLiveRound() || (state.rounds || [])[0] || null;
      const fmt = round
        ? (CONTEST_FORMATS.find(f => f.id === round.formatId) || CONTEST_FORMATS[0])
        : CONTEST_FORMATS[0];
      return { round, fmt };
    }

    function getCurrentTimerPhase(hasStarted) {
      if (timerIsSquadSpots) return TIMER_PHASE_STYLES.squadSpots;
      if (!hasStarted) return TIMER_PHASE_STYLES.ready;
      if (timerRemainingSeconds > 45) return TIMER_PHASE_STYLES.running;
      if (timerRemainingSeconds > 30) return TIMER_PHASE_STYLES.finalPush;
      return TIMER_PHASE_STYLES.walking;
    }

    function updateTimerDisplayUI() {
      const displayEl = document.getElementById('fs-timer-display-text');
      const phaseLabelEl = document.getElementById('fs-timer-phase-label');
      const contestSvgEl = document.getElementById('fs-timer-contest-svg');
      const phaseBannerEl = document.getElementById('fs-timer-phase-banner');
      const phaseTextEl = document.getElementById('fs-timer-phase-text');
      const playBtn = document.getElementById('fs-timer-play-btn');
      const ringCircle = document.getElementById('fs-timer-ring-progress');

      if (displayEl) {
        displayEl.textContent = formatTimerClock(timerRemainingSeconds);
      }

      const hasStarted = timerRunning || timerRemainingSeconds < timerTotalSeconds || timerIsSquadSpots;
      const phase = getCurrentTimerPhase(hasStarted);

      if (contestSvgEl) {
        if (!hasStarted && !timerIsSquadSpots) {
          const { round, fmt } = getActiveTimerRoundAndFormat();
          contestSvgEl.innerHTML = renderRoundContestFormatSVG(round, fmt);
        } else {
          contestSvgEl.innerHTML = '';
        }
      }

      if (phaseLabelEl) phaseLabelEl.textContent = phase.label;
      if (phaseBannerEl) phaseBannerEl.className = phase.bannerClass;
      if (phaseTextEl) phaseTextEl.className = phase.textClass;

      if (playBtn) {
        playBtn.innerHTML = timerRunning
          ? '<span>⏸</span><span>Pause</span>'
          : '<span>▶</span><span>Start</span>';
      }

      if (ringCircle) {
        const denom = Math.max(1, timerTotalSeconds);
        const ratio = Math.max(0, Math.min(1, timerRemainingSeconds / denom));
        ringCircle.style.strokeDasharray = String(TIMER_RING_CIRCUMFERENCE);
        ringCircle.style.strokeDashoffset = String(TIMER_RING_CIRCUMFERENCE * (1 - ratio));
        ringCircle.setAttribute('stroke', phase.ringColor);
      }
    }

    function clearTimerInterval() {
      if (timerIntervalId !== null) {
        clearInterval(timerIntervalId);
        timerIntervalId = null;
      }
    }

    function startSquadSpotsCountdown() {
      timerIsSquadSpots = true;
      timerTotalSeconds = SQUAD_SPOTS_SECONDS;
      timerRemainingSeconds = SQUAD_SPOTS_SECONDS;
      updateTimerDisplayUI();
    }

    function startTimerCountdownLoop() {
      clearTimerInterval();
      timerIntervalId = setInterval(() => {
        if (!timerRunning) {
          clearTimerInterval();
          return;
        }
        if (timerRemainingSeconds > 1) {
          timerRemainingSeconds -= 1;
          updateTimerDisplayUI();
        } else if (!timerIsSquadSpots) {
          startSquadSpotsCountdown();
        } else {
          timerIsSquadSpots = false;
          timerTotalSeconds = DEFAULT_TIMER_SECONDS;
          timerRemainingSeconds = DEFAULT_TIMER_SECONDS;
          timerRunning = false;
          clearTimerInterval();
          updateTimerDisplayUI();
          showToast('🐾 Squad Spots complete! Timer reset to 02:15.', 'amber');
        }
      }, 1000);
    }

    function adjustTimerSeconds(deltaSecs) {
      const delta = Number(deltaSecs) || 0;
      const nextVal = Math.max(0, Math.min(5999, timerRemainingSeconds + delta));
      timerRemainingSeconds = nextVal;
      if (!timerRunning && nextVal > timerTotalSeconds) {
        timerTotalSeconds = nextVal;
      }
      if (timerRemainingSeconds === 0 && timerRunning) {
        if (!timerIsSquadSpots) {
          startSquadSpotsCountdown();
        } else {
          timerIsSquadSpots = false;
          timerTotalSeconds = DEFAULT_TIMER_SECONDS;
          timerRemainingSeconds = DEFAULT_TIMER_SECONDS;
          timerRunning = false;
          clearTimerInterval();
        }
      }
      updateTimerDisplayUI();
    }

    function toggleTimerPlayPause() {
      if (timerRunning) {
        timerRunning = false;
        clearTimerInterval();
        updateTimerDisplayUI();
        return;
      }

      if (timerRemainingSeconds <= 0) {
        timerTotalSeconds = timerIsSquadSpots ? SQUAD_SPOTS_SECONDS : DEFAULT_TIMER_SECONDS;
        timerRemainingSeconds = timerTotalSeconds;
      } else if (timerRemainingSeconds > timerTotalSeconds) {
        timerTotalSeconds = timerRemainingSeconds;
      }

      timerRunning = true;
      updateTimerDisplayUI();
      startTimerCountdownLoop();
    }

    function stopTimer() {
      timerRunning = false;
      clearTimerInterval();
      timerIsSquadSpots = false;
      timerTotalSeconds = DEFAULT_TIMER_SECONDS;
      timerRemainingSeconds = DEFAULT_TIMER_SECONDS;
      updateTimerDisplayUI();
    }

    function resetTimer() {
      stopTimer();
    }
    function setBoardCompact(compact) {
      state.boardCompact = Boolean(compact);
      saveState();
      renderActiveRound();
    }
    function toggleLeaderboardEditMenu(roundId, entryId, classId) {
      if (state.projectorMode) return;
      const key = `${roundId}::${entryId}::${classId}`;
      openLeaderboardEditKey = openLeaderboardEditKey === key ? '' : key;
      renderActiveRound();
    }
    function setClassResultStatus(roundId, entryId, classId, status) {
      if (state.projectorMode) return;
      const round = getRoundById(roundId);
      if (!round || round.completed) return;
      const entry = (round.entries || []).find(e => e.id === entryId);
      const clsObj = entry && (entry.classes || []).find(c => c.classId === classId);
      if (!clsObj) return;
      const prevStatus = clsObj.status;
      clsObj.status = status;
      if (status === 'Yes' && prevStatus !== 'Yes') {
        recordStandings(round);
        clsObj.points = (Number(clsObj.points) || 0) + 1;
        clsObj.streak = (Number(clsObj.streak) || 0) + 1;
        recordBadgeCheckIn(round, entry, classId, 'Yes');
        recordStandings(round, true);
        triggerPointCelebration(round, entry, 1);
      } else if (status === 'No') {
        clsObj.streak = 0;
        if (prevStatus !== 'No') recordBadgeCheckIn(round, entry, classId, 'No');
        if (prevStatus !== 'No') {
          clsObj.missedDays = (Number(clsObj.missedDays) || 0) + 1;
        }
      }
      openLeaderboardEditKey = '';
      saveState();
      renderAll();
    }
    function reopenClassForEdit(roundId, entryId, classId) {
      if (state.projectorMode) return;
      const round = getRoundById(roundId);
      if (!round || round.completed) return;
      const entry = (round.entries || []).find(e => e.id === entryId);
      const clsObj = entry && (entry.classes || []).find(c => c.classId === classId);
      if (!clsObj) return;
      clsObj.status = 'Please Update';
      openLeaderboardEditKey = '';
      saveState();
      renderAll();
    }
    function adjustClassPoints(roundId, entryId, classId, delta) {
      if (state.projectorMode) return;
      const round = getRoundById(roundId);
      if (!round || round.completed) return;
      const entry = (round.entries || []).find(e => e.id === entryId);
      const clsObj = entry && (entry.classes || []).find(c => c.classId === classId);
      if (!clsObj) return;
      const d = Number(delta) || 0;
      const nextPts = Math.max(0, (Number(clsObj.points) || 0) + d);
      const actualDelta = nextPts - (Number(clsObj.points) || 0);
      if (actualDelta !== 0) recordStandings(round);
      clsObj.points = nextPts;
      if (actualDelta !== 0) recordStandings(round, true);
      if (actualDelta > 0) {
        if (clsObj.status !== 'Yes') {
          clsObj.status = 'Yes';
          clsObj.streak = (Number(clsObj.streak) || 0) + 1;
          recordBadgeCheckIn(round, entry, classId, 'Yes');
        }
        triggerPointCelebration(round, entry, actualDelta);
      }
      saveState();
      renderAll();
    }
    function exportCSV() {
      const rows = [['Round', 'Squad/Team', 'Classroom', 'Grade', 'Points', 'Streak', 'Status']];
      (state.rounds || []).forEach(r => {
        (r.entries || []).forEach(e => {
          (e.classes || []).forEach(c => {
            const clsInfo = CLASS_MAP[c.classId] || { name: c.classId, grade: '' };
            rows.push([
              r.name,
              e.teamName,
              clsInfo.name,
              clsInfo.grade,
              Number(c.points) || 0,
              Number(c.streak) || 0,
              c.status || ''
            ]);
          });
        });
      });
      const csvContent = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `wildcat-run-club-${getGurneeDateKey()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('📥 Exported CSV!', 'emerald');
    }
    function resetAllDemoData() {
      localStorage.removeItem(STORAGE_KEY);
      state = createDefaultState();
      saveState();
      renderAll();
      showToast('🔄 Reset sample data!', 'emerald');
    }
    function closeMadLabReveal() {
      const modal = document.getElementById('madlab-reveal-modal');
      if (modal) modal.classList.add('hidden');
    }

    // =========================================================================
    // STORAGE, ROUND HELPERS & BADGE EVALUATION
    // =========================================================================
    function saveState() {
      saveStateLocally();
      if (!firebaseAuth || !firebaseStateRef || !firebaseCoachAuthorized || firebaseApplyingRemote || !firebaseSnapshotReceived) return;
      if (firebaseWriteTimer) clearTimeout(firebaseWriteTimer);
      firebaseWriteTimer = setTimeout(() => {
        firebaseWriteTimer = null;
        if (!firebaseCoachAuthorized) return;
        const stateToSave = JSON.parse(JSON.stringify(state));
        firebaseStateRef.set(stateToSave).catch(error => {
          console.error('Unable to save state to Firebase:', error);
          showToast('Firebase denied the save. Check coach access and database rules.', 'amber');
        });
      }, 350);
    }

    function saveStateLocally() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {
        console.warn('Unable to save state:', e);
      }
    }

    function isFirebaseSignedIn() {
      return firebaseCoachAuthorized && Boolean(firebaseCurrentUser);
    }

    function updateFirebaseAuthButton() {
      const button = document.getElementById('firebase-auth-button');
      if (!button) return;
      button.disabled = firebaseAuthCheckPending;
      button.textContent = firebaseAuthCheckPending
        ? 'Checking access…'
        : isFirebaseSignedIn() ? 'Sign Out' : 'Coach Mode';
      button.title = firebaseAuthCheckPending
        ? 'Checking this Google account against the Firebase coach allowlist'
        : isFirebaseSignedIn()
          ? `Signed in as ${firebaseCurrentUser.email || 'Google user'}; click to sign out`
          : 'Sign in with an authorized coach Google account';
    }

    async function toggleFirebaseAuth() {
      if (!firebaseAuth || !firebaseGoogleProvider) {
        showToast('Firebase Authentication is not ready. Check the Firebase configuration.', 'amber');
        return;
      }
      try {
        if (isFirebaseSignedIn()) {
          await firebaseAuth.signOut();
        } else {
          await firebaseAuth.signInWithPopup(firebaseGoogleProvider);
        }
      } catch (error) {
        console.error('Firebase sign-in failed:', error);
        showToast('Google sign-in failed. Check Firebase Authentication settings and authorized domains.', 'amber');
      }
    }

    function maybeSeedFirebaseState() {
      if (!firebaseStateRef || !firebaseSnapshotReceived || firebaseCloudHasData || !isFirebaseSignedIn() || firebaseSeedStarted) return;
      firebaseSeedStarted = true;
      const initialState = JSON.parse(JSON.stringify(state));
      firebaseStateRef.transaction(
        current => current === null ? initialState : undefined,
        (error, committed, snapshot) => {
          if (error) {
            firebaseSeedStarted = false;
            console.error('Unable to initialize Firebase state:', error);
            showToast('Could not initialize Firebase. Check coach access and database rules.', 'amber');
            return;
          }
          firebaseCloudHasData = Boolean(snapshot && snapshot.exists());
          if (committed) badgeMigrationPending = false;
          if (!committed && firebaseCloudHasData) {
            const remoteState = normalizeStateData(snapshot.val());
            if (remoteState) {
              firebaseApplyingRemote = true;
              state = remoteState;
              state.projectorMode = !isFirebaseSignedIn();
              saveStateLocally();
              renderAll();
              firebaseApplyingRemote = false;
              persistBadgeMigrationIfAllowed();
            }
          }
        },
        false
      );
    }

    function initializeFirebaseSync() {
      try {
        if (typeof firebase === 'undefined') {
          throw new Error('Firebase SDK did not load.');
        }
        firebase.initializeApp(FIREBASE_CONFIG);
        firebaseAuth = firebase.auth();
        firebaseStateRef = firebase.database().ref('clubState');
        firebaseGoogleProvider = new firebase.auth.GoogleAuthProvider();

        firebaseStateRef.on('value', snapshot => {
          firebaseSnapshotReceived = true;
          firebaseCloudHasData = snapshot.exists();
          if (!firebaseCloudHasData) {
            maybeSeedFirebaseState();
            return;
          }
          const remoteState = normalizeStateData(snapshot.val());
          if (!remoteState) {
            showToast('Firebase contains invalid club data; local data was kept.', 'amber');
            return;
          }
          firebaseApplyingRemote = true;
          const currentDisplayMode = Boolean(state.projectorMode);
          state = remoteState;
          state.projectorMode = !isFirebaseSignedIn() || currentDisplayMode;
          saveStateLocally();
          renderAll();
          firebaseApplyingRemote = false;
          persistBadgeMigrationIfAllowed();
        }, error => {
          console.error('Unable to read state from Firebase:', error);
          showToast('Could not read Firebase data. Check Realtime Database rules.', 'amber');
        });

        firebaseAuth.onAuthStateChanged(async user => {
          firebaseCurrentUser = user;
          firebaseCoachAuthorized = false;
          firebaseAuthCheckPending = Boolean(user);
          document.body.classList.add('firebase-viewer');
          state.projectorMode = true;
          const timerDialog = document.getElementById('mobile-timer-dialog');
          if (!user && timerDialog && timerDialog.open) timerDialog.close();
          updateFirebaseAuthButton();
          renderAll();
          if (!user) return;

          try {
            await firebase.database().ref(`coachAccess/${user.uid}`).once('value');
            if (!firebaseCurrentUser || firebaseCurrentUser.uid !== user.uid) return;
            firebaseCoachAuthorized = true;
            firebaseAuthCheckPending = false;
            document.body.classList.remove('firebase-viewer');
            state.projectorMode = false;
            updateFirebaseAuthButton();
            renderAll();
            persistBadgeMigrationIfAllowed();
            maybeSeedFirebaseState();
          } catch (error) {
            if (!firebaseCurrentUser || firebaseCurrentUser.uid !== user.uid) return;
            firebaseAuthCheckPending = false;
            console.error('Unable to verify Firebase coach access:', error);
            showToast(error.code === 'PERMISSION_DENIED'
              ? 'Coach access could not be verified. Check the coachAccess rule and email allowlist.'
              : 'Could not verify coach access. Check your connection and database rules.', 'amber');
            try {
              await firebaseAuth.signOut();
            } catch (signOutError) {
              console.error('Unable to sign out unauthorized Firebase user:', signOutError);
              updateFirebaseAuthButton();
            }
          }
        });

      } catch (error) {
        console.error('Unable to initialize Firebase:', error);
        showToast('Firebase could not start. Check the Firebase configuration and SDK connection.', 'amber');
      }
    }

    function getRoundById(roundId) {
      return (state.rounds || []).find(r => r.id === roundId) || null;
    }

    function getUnfinishedRound() {
      return (state.rounds || []).find(round => !round.completed) || null;
    }

    function getCurrentLiveRound() {
      return (
        getUnfinishedRound() ||
        getRoundById(state.activeRoundId) ||
        (state.rounds || [])[state.rounds.length - 1] ||
        (state.rounds || [])[0] ||
        null
      );
    }

    function openWhyWeRunModal(pillarKey) {
      const pillars = {
        physical: {
          category: '💪 Physical Health',
          title: 'STRONGER HEART & BODY',
          summary: 'Steady running trains your heart muscle to pump smoothly, strengthens your legs and core, and supports growing bones as part of getting 60 active minutes each day.',
          outside: [
            'Gives you more stamina for recess games, neighborhood bike rides, and weekend sports.',
            'Helps your legs and joints handle everyday walking and stairs with less fatigue.',
            'Builds a lifelong habit of daily movement beyond PE class.'
          ]
        },
        mind: {
          category: '🧠 How We Think',
          title: 'BETTER FOCUS & MEMORY',
          summary: 'Moving at a steady run pace increases blood flow and oxygen to your brain, helping clear mental fog and sharpen attention.',
          outside: [
            'Makes it easier to stay tuned in to multi-step directions and problem solving.',
            'Supports remembering key ideas and details throughout the school day.',
            'Helps reset a tired or distracted mind between activities.'
          ]
        },
        mood: {
          category: '💛 How We Feel',
          title: 'STEADIER MOOD & CALM',
          summary: 'A consistent run gives bottled-up energy and everyday stress a healthy release, helping you feel calmer, more confident, and more balanced.',
          outside: [
            'Helps take the edge off frustrating moments at school or at home.',
            'Boosts confidence when you stick with a steady pace from start to finish.',
            'Supports better wind-down and restful sleep later in the evening.'
          ]
        },
        academics: {
          category: '📚 Academics',
          title: 'READY FOR CLASSWORK',
          summary: 'When your body gets a healthy movement reset and your focus is steady, it is easier to sit, read, write, and collaborate back in the classroom.',
          outside: [
            'Helps you settle into reading, math, and project work with less restlessness.',
            'Supports following along during group discussions and partner tasks.',
            'Carries strong follow-through from the track into homework and class projects.'
          ]
        },
        self: {
          category: '🌟 Treating Yourself Well',
          title: 'EFFORT OVER SPEED',
          summary: 'Wildcat Run Club is about honest effort and finding a sustainable pace—not comparing yourself to the fastest runner around you.',
          outside: [
            'Teaches you to listen to your body and pace yourself instead of burning out.',
            'Builds grit and self-trust when a task feels challenging.',
            'Encourages patience and kindness toward yourself on tough days.'
          ]
        },
        others: {
          category: '🤝 Treating Others Well',
          title: 'INCLUSIVE PRIDE SPIRIT',
          summary: 'Sharing the track, giving space to pass, and encouraging every classmate turns individual laps into a positive team atmosphere.',
          outside: [
            'Practices everyday respect, encouragement, and good sportsmanship with peers.',
            'Helps classmates of all paces feel welcome and included.',
            'Strengthens classroom and school pride across Woodland Intermediate.'
          ]
        }
      };

      const item = pillars[pillarKey] || pillars.physical;
      const modal = document.getElementById('why-pillar-modal');
      const catEl = document.getElementById('why-modal-category');
      const titleEl = document.getElementById('why-modal-title');
      const summaryEl = document.getElementById('why-modal-summary');
      const listEl = document.getElementById('why-modal-outside-list');

      if (catEl) catEl.textContent = item.category;
      if (titleEl) titleEl.textContent = item.title;
      if (summaryEl) summaryEl.textContent = item.summary;
      if (listEl) {
        listEl.innerHTML = (item.outside || []).map(line => `<li>${line}</li>`).join('');
      }

      document.querySelectorAll('[data-why-card]').forEach(card => {
        card.classList.toggle('why-pillar-active', card.getAttribute('data-why-card') === pillarKey);
      });

      if (modal) modal.classList.remove('hidden');
    }

    function closeWhyWeRunModal() {
      const modal = document.getElementById('why-pillar-modal');
      if (modal) modal.classList.add('hidden');
      document.querySelectorAll('[data-why-card]').forEach(card => {
        card.classList.remove('why-pillar-active');
      });
    }

    function toggleCoachRoarBadge(classId, badgeId) {
      if (state.projectorMode) return;
      const store = ensureClassBadgeStore(classId);
      if (store[badgeId]) {
        delete store[badgeId];
      } else {
        const now = Date.now();
        store[badgeId] = { earnedAt: now, earnedDateKey: getGurneeDateKey(now), roundId: state.activeRoundId };
      }
      evaluateAllBadges(state.activeRoundId);
      saveState();
      renderAll();
    }

    // =========================================================================
    // TOAST & CELEBRATION HELPERS
    // =========================================================================
    function showToast(message, tone = 'emerald') {
      const container = document.getElementById('toast-container');
      if (!container) return;
      const toneMap = {
        emerald: 'bg-emerald-950/95 border-emerald-400/60 text-emerald-100',
        amber: 'bg-amber-950/95 border-amber-400/60 text-amber-100',
        rose: 'bg-rose-950/95 border-rose-400/60 text-rose-100'
      };
      const cls = toneMap[tone] || toneMap.emerald;
      const el = document.createElement('div');
      el.className = `feedback-toast-enter px-4 py-2.5 rounded-2xl border shadow-xl text-xs font-extrabold ${cls}`;
      el.textContent = message;
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s ease';
        setTimeout(() => el.remove(), 260);
      }, 2400);
    }

    let celebrationTimeoutId = null;
    function closePointCelebration() {
      const overlay = document.getElementById('point-celebration-overlay');
      if (overlay) overlay.classList.add('hidden');
      if (celebrationTimeoutId) {
        clearTimeout(celebrationTimeoutId);
        celebrationTimeoutId = null;
      }
    }

    function triggerPointCelebration(round, entry, delta = 1) {
      try {
        if (typeof confetti === 'function') {
          confetti({ particleCount: 38, spread: 62, origin: { y: 0.65 } });
        }
      } catch (e) {}

      const overlay = document.getElementById('point-celebration-overlay');
      const body = document.getElementById('point-celebration-body');
      const bar = document.getElementById('point-celebration-progress');
      if (!overlay || !body) return;

      const totalPts = getEntryTotalPoints(entry);
      body.innerHTML = `
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            ${renderEntryLogo(entry, 44)}
            <div class="min-w-0">
              <div class="text-xs font-black uppercase tracking-widest text-amber-300">+${delta} ${delta === 1 ? 'Point' : 'Points'} Logged • ${escapeHTML(round.name)}</div>
              <div class="font-broadcast text-3xl sm:text-4xl text-white truncate">${escapeHTML(entry.teamName)}</div>
            </div>
          </div>
          <div class="px-4 py-2 rounded-2xl bg-emerald-950/90 border border-emerald-400/50 text-center shrink-0">
            <div class="font-broadcast text-3xl text-emerald-300 leading-none">${totalPts}</div>
            <div class="text-[10px] font-extrabold uppercase text-emerald-200 mt-0.5">Total PTS</div>
          </div>
        </div>
      `;

      if (bar) {
        bar.className = 'h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-emerald-400 celebration-progress-bar';
      }
      overlay.classList.remove('hidden');

      if (celebrationTimeoutId) clearTimeout(celebrationTimeoutId);
      celebrationTimeoutId = setTimeout(() => closePointCelebration(), 3000);
    }

    // =========================================================================
    // NAVIGATION, SIDEBAR & VIEW SWITCHING
    // =========================================================================
    function toggleSidebar(forceOpen = null) {
      const sidebar = document.getElementById('left-sidebar');
      const backdrop = document.getElementById('sidebar-backdrop');
      if (!sidebar || !backdrop) return;

      const isCurrentlyClosed = sidebar.classList.contains('translate-x-full') || sidebar.classList.contains('invisible');
      const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : isCurrentlyClosed;

      if (shouldOpen) {
        sidebar.classList.remove('invisible');
        backdrop.classList.remove('hidden');
        requestAnimationFrame(() => {
          sidebar.classList.remove('translate-x-full');
          sidebar.classList.add('translate-x-0');
        });
      } else {
        sidebar.classList.remove('translate-x-0');
        sidebar.classList.add('translate-x-full');
        backdrop.classList.add('hidden');
        setTimeout(() => {
          if (sidebar.classList.contains('translate-x-full')) {
            sidebar.classList.add('invisible');
          }
        }, 280);
      }

      if (typeof setMobileDockScrollHidden === 'function') {
        setMobileDockScrollHidden(false);
      }
    }

    function toggleClassroomProfileMenu() {
      const btn = document.getElementById('classprofile-menu-btn');
      const list = document.getElementById('classprofile-dropdown-list');
      const chevron = document.getElementById('classprofile-menu-chevron');
      if (!list) return;
      const willOpen = list.classList.contains('hidden');
      list.classList.toggle('hidden', !willOpen);
      if (btn) btn.setAttribute('aria-expanded', String(willOpen));
      if (chevron) chevron.style.transform = willOpen ? 'rotate(180deg)' : '';
    }

    function getBackTargetInfo() {
      const prev = state.previousTab;
      if (!prev || prev === state.activeTab || prev === 'classprofile' || prev === 'teamprofile') {
        return { tab: 'quicklook', label: '← Quick Look' };
      }
      if (prev === 'quicklook') {
        return { tab: 'quicklook', label: '← Quick Look' };
      }
      if (prev === 'trends') {
        return { tab: 'trends', label: '← Trends' };
      }
      if (prev === 'badges') {
        return { tab: 'badges', label: '← Badges' };
      }
      if (prev === 'whywerun') {
        return { tab: 'whywerun', label: '← Why We Run' };
      }
      if (prev === 'formats') {
        return { tab: 'formats', label: '← Formats' };
      }
      const round = getRoundById(prev);
      if (round) {
        return { tab: round.id, label: `← ${round.name}` };
      }
      return { tab: 'quicklook', label: '← Quick Look' };
    }

    function updateBackButtons() {
      const target = getBackTargetInfo();
      document.querySelectorAll('[data-back-button]').forEach((backBtn) => {
        backBtn.textContent = target.label;
        backBtn.onclick = () => switchTab(target.tab);
      });
    }

    function renderNavigation() {
      document.body.classList.toggle('projector-mode', Boolean(state.projectorMode));

      const headerTeacherBtn = document.getElementById('header-btn-teacher');
      const headerStudentBtn = document.getElementById('header-btn-student');
      if (headerTeacherBtn && headerStudentBtn) {
        headerTeacherBtn.className = !state.projectorMode
          ? 'w-8 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer bg-[#0E6B38] text-white border border-emerald-400/50 shadow'
          : 'w-8 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer text-slate-400 hover:text-white';
        headerStudentBtn.className = state.projectorMode
          ? 'w-8 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer bg-amber-500 text-slate-950 border border-amber-300/60 shadow'
          : 'w-8 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer text-slate-400 hover:text-white';
      }

      const teacherBtn = document.getElementById('btn-view-teacher');
      const studentBtn = document.getElementById('btn-view-student');
      if (teacherBtn && studentBtn) {
        teacherBtn.className = !state.projectorMode
          ? 'px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer bg-[#0E6B38] text-white shadow'
          : 'px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer text-slate-400 hover:text-white';
        studentBtn.className = state.projectorMode
          ? 'px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer bg-amber-500 text-slate-950 shadow'
          : 'px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer text-slate-400 hover:text-white';
      }

      const tabIds = ['quicklook', 'whywerun', 'badges', 'trends', 'formats'];
      tabIds.forEach(t => {
        const btn = document.getElementById(`tab-btn-${t}`);
        if (!btn) return;
        const active = state.activeTab === t;
        btn.className = active
          ? 'nav-tab-btn w-full h-11 px-3.5 rounded-xl text-sm font-extrabold flex items-center gap-3 transition cursor-pointer bg-[#0E6B38] text-white border border-emerald-400/50 shadow'
          : 'nav-tab-btn w-full h-11 px-3.5 rounded-xl text-sm font-extrabold flex items-center gap-3 transition cursor-pointer text-slate-300 hover:text-white hover:bg-slate-900/90';
      });

      const dropdownList = document.getElementById('classprofile-dropdown-list');
      if (dropdownList) {
        dropdownList.innerHTML = getAlphabeticalClasses().map(cls => `
          <button type="button" onclick="openClassroomProfile('${cls.id}'); toggleSidebar(false);" class="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-bold text-slate-200 hover:text-white hover:bg-emerald-950/80 flex items-center justify-between gap-2 cursor-pointer">
            <span class="truncate">${cls.name}</span>
            <span class="text-[10px] font-extrabold text-emerald-400 shrink-0">${cls.grade}</span>
          </button>
        `).join('');
      }

      const roundsNav = document.getElementById('rounds-nav-container');
      if (roundsNav) {
        roundsNav.innerHTML = (state.rounds || []).map(r => {
          const isCurrent = state.activeTab === r.id;
          const safeRoundName = escapeHTML(r.name);
          return `
            <button type="button" onclick="switchTab('${r.id}'); toggleSidebar(false);" class="w-full px-3 py-2 rounded-xl text-left text-xs font-extrabold flex items-center justify-between gap-2 transition cursor-pointer ${isCurrent ? 'bg-emerald-950 text-emerald-200 border border-emerald-400/50' : 'bg-slate-900/75 text-slate-300 hover:text-white hover:bg-slate-800/90 border border-transparent'}">
              <span class="truncate">${safeRoundName}</span>
              <span class="text-[10px] uppercase px-1.5 py-0.5 rounded bg-black/40 text-amber-300 shrink-0">${r.completed ? 'Done' : 'Live'}</span>
            </button>
          `;
        }).join('');
      }

      const viewMap = {
        quicklook: 'view-quicklook',
        whywerun: 'view-whywerun',
        trends: 'view-trends',
        badges: 'view-badges',
        classprofile: 'view-classprofile',
        teamprofile: 'view-classprofile',
        formats: 'view-formats'
      };
      const activeViewId = viewMap[state.activeTab] || 'view-round';
      updateHeaderLiveRoundShortcut();

      ['view-quicklook', 'view-whywerun', 'view-round', 'view-trends', 'view-badges', 'view-classprofile', 'view-formats'].forEach(vid => {
        const el = document.getElementById(vid);
        if (el) el.classList.toggle('hidden', vid !== activeViewId);
      });

      const bottomNavMap = {
        quicklook: 'bottom-nav-quicklook',
        trends: 'bottom-nav-trends',
        badges: 'bottom-nav-badges'
      };
      Object.entries(bottomNavMap).forEach(([tabKey, btnId]) => {
        const b = document.getElementById(btnId);
        if (!b) return;
        const active = state.activeTab === tabKey;
        b.className = active
          ? 'h-12 min-w-0 px-1 rounded-xl bg-emerald-950/90 text-emerald-200 border border-emerald-400/45 flex flex-col items-center justify-center gap-0.5 transition cursor-pointer active:scale-95'
          : 'h-12 min-w-0 px-1 rounded-xl text-slate-300 hover:text-white hover:bg-slate-900/90 border border-transparent flex flex-col items-center justify-center gap-0.5 transition cursor-pointer active:scale-95';
      });

      const livePawBtn = document.getElementById('bottom-nav-liveround');
      if (livePawBtn) {
        const currentRound = getCurrentLiveRound();
        const isLiveRound = activeViewId === 'view-round' && (!currentRound || state.activeRoundId === currentRound.id);
        livePawBtn.classList.toggle('paw-lit-active', isLiveRound);
      }

      updateBackButtons();
    }

    function updateHeaderLiveRoundShortcut() {
      const shortcut = document.getElementById('header-live-round-btn');
      const label = document.getElementById('header-live-round-label');
      if (!shortcut || !label) return;
      const unfinishedRound = getUnfinishedRound();
      const shortcutTargetTab = unfinishedRound ? unfinishedRound.id : 'quicklook';
      const shortcutLabel = unfinishedRound ? 'Live Round' : 'Quick Look';
      shortcut.classList.toggle('hidden', state.activeTab === shortcutTargetTab);
      shortcut.setAttribute('aria-label', `Open ${shortcutLabel}`);
      shortcut.title = `Go to ${shortcutLabel}`;
      label.textContent = shortcutLabel;
    }

    function switchTab(tabName) {
      if (!tabName) return;
      if (state.activeTab !== tabName) {
        state.previousTab = state.activeTab;
      }
      if (getRoundById(tabName)) {
        state.activeRoundId = tabName;
      }
      state.activeTab = tabName;
      toggleSidebar(false);
      saveState();
      renderAll();
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }

    function openCurrentRoundWithTimer() {
      const targetRound = getUnfinishedRound();
      if (!targetRound) {
        switchTab('quicklook');
        return;
      }
      if (state.activeTab !== targetRound.id) {
        state.previousTab = state.activeTab;
      }
      state.activeRoundId = targetRound.id;
      state.activeTab = targetRound.id;
      state.showTimer = true;
      toggleSidebar(false);
      saveState();
      renderAll();
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }

    function returnToHub() {
      const target = getBackTargetInfo();
      switchTab(target.tab || 'quicklook');
    }

    function returnToSpotlightFromRound() {
      const targetClassId = state.spotlightReturnClassId || state.selectedProfileClassId || '';
      state.spotlightReturnClassId = '';
      state.trendsScope = 'total';
      if (targetClassId) {
        state.trendsSelectedClassId = targetClassId;
      }
      saveState();
      switchTab('trends');
    }

    function openClassroomProfile(classId) {
      if (!CLASS_MAP[classId]) return;
      if (state.activeTab !== 'classprofile') {
        state.previousTab = state.activeTab;
      }
      state.selectedProfileClassId = classId;
      state.activeTab = 'classprofile';
      toggleSidebar(false);
      saveState();
      renderAll();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function openTeamProfile(roundId, entryId) {
      const round = getRoundById(roundId) || getRoundById(state.activeRoundId);
      const entry = round && (round.entries || []).find(e => e.id === entryId);
      if (!round || !entry) return;
      if (state.activeTab !== 'teamprofile') {
        state.previousTab = state.activeTab;
      }
      state.activeRoundId = round.id;
      state.selectedProfileTeamId = entry.id;
      state.activeTab = 'teamprofile';
      toggleSidebar(false);
      saveState();
      renderAll();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Mobile-only (< md) confirmation pop-up before opening a team or classroom profile
    let pendingMobileProfileAction = null;

    function isMobileViewportForProfileConfirm() {
      return typeof window !== 'undefined' && window.innerWidth < 768;
    }

    function closeMobileProfileConfirm() {
      pendingMobileProfileAction = null;
      const modal = document.getElementById('mobile-profile-confirm-modal');
      if (modal) modal.classList.add('hidden');
    }

    function confirmMobileProfileNavigation() {
      const action = pendingMobileProfileAction;
      closeMobileProfileConfirm();
      if (!action) return;
      if (action.kind === 'team') {
        openTeamProfile(action.roundId, action.entryId);
      } else if (action.kind === 'class') {
        openClassroomProfile(action.classId);
      }
    }

    function requestTeamProfileNavigation(roundId, entryId) {
      if (!isMobileViewportForProfileConfirm()) {
        openTeamProfile(roundId, entryId);
        return;
      }
      const round = getRoundById(roundId) || getRoundById(state.activeRoundId);
      const entry = round && (round.entries || []).find(e => e.id === entryId);
      if (!round || !entry) return;

      pendingMobileProfileAction = { kind: 'team', roundId: round.id, entryId: entry.id };
      const modal = document.getElementById('mobile-profile-confirm-modal');
      const eyebrow = document.getElementById('mobile-profile-confirm-eyebrow');
      const title = document.getElementById('mobile-profile-confirm-title');
      const desc = document.getElementById('mobile-profile-confirm-desc');
      if (eyebrow) eyebrow.textContent = `${round.name} • Confirm Profile`;
      if (title) title.textContent = `OPEN ${entry.teamName} PROFILE?`;
      if (desc) desc.textContent = `Open the profile for ${entry.teamName} (${round.name})?`;
      if (modal) modal.classList.remove('hidden');
    }

    function requestClassroomProfileNavigation(classId) {
      if (!isMobileViewportForProfileConfirm()) {
        openClassroomProfile(classId);
        return;
      }
      const cls = CLASS_MAP[classId];
      if (!cls) return;

      pendingMobileProfileAction = { kind: 'class', classId: cls.id };
      const modal = document.getElementById('mobile-profile-confirm-modal');
      const eyebrow = document.getElementById('mobile-profile-confirm-eyebrow');
      const title = document.getElementById('mobile-profile-confirm-title');
      const desc = document.getElementById('mobile-profile-confirm-desc');
      if (eyebrow) eyebrow.textContent = `${cls.grade} Grade • Confirm Profile`;
      if (title) title.textContent = `OPEN ${cls.name} PROFILE?`;
      if (desc) desc.textContent = `Open ${cls.name}'s classroom profile, streaks, and trophy case?`;
      if (modal) modal.classList.remove('hidden');
    }

    function handleProfileSwitcherChange(value) {
      if (!value) return;
      if (state.activeTab === 'teamprofile') {
        openTeamProfile(state.activeRoundId, value);
      } else {
        openClassroomProfile(value);
      }
    }

    function setDisplayMode(isStudentMode) {
      if (!isFirebaseSignedIn() && !isStudentMode) return;
      state.projectorMode = Boolean(isStudentMode);
      saveState();
      renderAll();
    }

    function setTrendsScope(scope) {
      state.trendsScope = scope === 'current' ? 'current' : 'total';
      saveState();
      renderTrends();
    }

    function updateMobileBottomDockVisibility() {
      const dock = document.getElementById('mobile-bottom-dock');
      if (!dock) return;
      const hidden = document.body.classList.contains('timer-fullscreen-mode');
      dock.classList.toggle('hidden', hidden);
      if (hidden) {
        dock.classList.remove('opacity-0', 'translate-y-24', 'pointer-events-none');
      }
    }

    // Track scroll direction so the mobile bottom dock hides when scrolling down
    // and smoothly reappears when scrolling up or near the top of the page.
    let lastScrollY = window.scrollY || window.pageYOffset || 0;
    let scrollDockHiddenByDirection = false;
    let dockScrollTicking = false;

    // Horizontal swipe order across main views:
    // Quick Look -> Trends & Progress -> Live Round -> Badges & Milestones
    const SWIPE_PAGE_SEQUENCE = ['quicklook', 'trends', 'liveround', 'badges'];
    let pageSwipeStartX = 0;
    let pageSwipeStartY = 0;
    let pageSwipeIgnored = false;
    let pageSwipeTracking = false;

    function getCurrentSwipePageKey() {
      if (state.activeTab === 'quicklook') return 'quicklook';
      if (state.activeTab === 'trends') return 'trends';
      if (state.activeTab === 'badges') return 'badges';
      if (state.activeTab === 'formats') return 'formats';
      if (getRoundById(state.activeTab)) return 'liveround';
      return null;
    }

    function navigateSwipePage(direction) {
      const curKey = getCurrentSwipePageKey();
      if (!curKey) return;
      if (curKey === 'formats') {
        if (direction < 0) {
          switchTab('badges');
        } else {
          toggleSidebar(true);
        }
        return;
      }
      const curIdx = SWIPE_PAGE_SEQUENCE.indexOf(curKey);
      if (curIdx === -1) return;
      const nextIdx = curIdx + direction;
      if (nextIdx < 0 || nextIdx >= SWIPE_PAGE_SEQUENCE.length) return;
      const targetKey = SWIPE_PAGE_SEQUENCE[nextIdx];
      if (targetKey === 'liveround') {
        openCurrentRoundWithTimer();
      } else {
        switchTab(targetKey);
      }
    }

    function isSidebarDrawerOpen() {
      const sidebar = document.getElementById('left-sidebar');
      return Boolean(sidebar && !sidebar.classList.contains('translate-x-full') && !sidebar.classList.contains('invisible'));
    }

    function shouldIgnorePageSwipe(target) {
      if (!target || typeof target.closest !== 'function') return false;
      if (target.closest('#launch-modal:not(.hidden), #why-pillar-modal:not(.hidden), #madlab-reveal-modal:not(.hidden), #point-celebration-overlay:not(.hidden)')) {
        return true;
      }
      if (target.closest('input, select, textarea, .podium-deck-track, .finish-cards-track, .ql-checkin-scroll, .overflow-x-auto')) {
        return true;
      }
      return false;
    }

    document.addEventListener('touchstart', (e) => {
      if (!e.touches || e.touches.length !== 1) {
        pageSwipeTracking = false;
        return;
      }
      if (document.body.classList.contains('timer-fullscreen-mode') || shouldIgnorePageSwipe(e.target)) {
        pageSwipeIgnored = true;
        pageSwipeTracking = false;
        return;
      }
      pageSwipeIgnored = false;
      pageSwipeTracking = true;
      pageSwipeStartX = e.touches[0].clientX;
      pageSwipeStartY = e.touches[0].clientY;
    }, { passive: true });

    document.addEventListener('touchend', (e) => {
      if (!pageSwipeTracking || pageSwipeIgnored || !e.changedTouches || e.changedTouches.length !== 1) {
        pageSwipeTracking = false;
        return;
      }
      pageSwipeTracking = false;
      const deltaX = e.changedTouches[0].clientX - pageSwipeStartX;
      const deltaY = e.changedTouches[0].clientY - pageSwipeStartY;
      const absX = Math.abs(deltaX);
      const absY = Math.abs(deltaY);

      if (absX < 36 || absX <= absY * 1.15) {
        return;
      }

      // If the right-side sidebar is open, swiping right closes it first
      if (isSidebarDrawerOpen()) {
        if (deltaX > 0) {
          toggleSidebar(false);
        }
        return;
      }

      // On the Badges & Milestones page, swiping left pulls out the right-side menu drawer;
      // swiping right navigates back toward Live Round
      if (state.activeTab === 'badges') {
        if (deltaX < 0) {
          toggleSidebar(true);
        } else {
          navigateSwipePage(-1);
        }
        return;
      }

      // Navigate across pages for all other left/right horizontal swipes
      if (deltaX < 0) {
        navigateSwipePage(1);
      } else {
        navigateSwipePage(-1);
      }
    }, { passive: true });

    function setMobileDockScrollHidden(shouldHide) {
      const dock = document.getElementById('mobile-bottom-dock');
      if (!dock || dock.classList.contains('hidden')) return;
      const nextHidden = Boolean(shouldHide);
      if (scrollDockHiddenByDirection === nextHidden) return;
      scrollDockHiddenByDirection = nextHidden;
      dock.classList.toggle('opacity-0', scrollDockHiddenByDirection);
      dock.classList.toggle('translate-y-24', scrollDockHiddenByDirection);
      dock.classList.toggle('pointer-events-none', scrollDockHiddenByDirection);
    }

    function handleMobileDockScroll() {
      dockScrollTicking = false;
      const dock = document.getElementById('mobile-bottom-dock');
      if (!dock || dock.classList.contains('hidden')) return;

      if (window.innerWidth >= 768 || isSidebarDrawerOpen()) {
        setMobileDockScrollHidden(false);
        lastScrollY = Math.max(0, window.scrollY || window.pageYOffset || 0);
        return;
      }

      const currentY = Math.max(0, window.scrollY || window.pageYOffset || 0);
      const delta = currentY - lastScrollY;

      if (currentY <= 24) {
        setMobileDockScrollHidden(false);
      } else if (delta > 6) {
        setMobileDockScrollHidden(true);
      } else if (delta < -6) {
        setMobileDockScrollHidden(false);
      }

      lastScrollY = currentY;
    }

    window.addEventListener('scroll', () => {
      if (!dockScrollTicking) {
        dockScrollTicking = true;
        window.requestAnimationFrame(handleMobileDockScroll);
      }
    }, { passive: true });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 768) {
        setMobileDockScrollHidden(false);
      }
      updateMobileBottomDockVisibility();
    });

    function syncCompletedPodiumIndicators(totalCards, activeIdx, scrollTrack = false) {
      if (!totalCards) return;
      const safeIdx = Math.max(0, Math.min(totalCards - 1, activeIdx));
      completedPodiumCardIndex = safeIdx;

      const track = document.getElementById('completed-podium-track');
      const cards = track ? Array.from(track.querySelectorAll('.podium-deck-card')) : [];
      cards.forEach((card, idx) => {
        const isFront = idx === safeIdx;
        const isLeft = !isFront && idx < safeIdx;
        const isRight = !isFront && idx > safeIdx;
        card.classList.toggle('is-prominent', isFront);
        card.classList.toggle('is-peeking', !isFront);
        card.classList.toggle('is-peeking-left', isLeft);
        card.classList.toggle('is-peeking-right', isRight);
      });

      document.querySelectorAll('[data-podium-dot]').forEach((dot, idx) => {
        const active = idx === safeIdx;
        dot.setAttribute('aria-pressed', String(active));
        dot.className = active
          ? 'h-2 w-5 rounded-full bg-amber-300 transition-all cursor-pointer'
          : 'h-2 w-2 rounded-full bg-slate-600 hover:bg-slate-400 transition-all cursor-pointer';
      });

      if (scrollTrack && track && cards[safeIdx]) {
        const centeredLeft = cards[safeIdx].offsetLeft - track.offsetLeft - Math.max(0, (track.clientWidth - cards[safeIdx].clientWidth) / 2);
        track.scrollTo({ left: Math.max(0, centeredLeft), behavior: 'smooth' });
      }
    }

    function goToCompletedPodiumCard(targetIdx, scrollTrack = true) {
      const track = document.getElementById('completed-podium-track');
      const cards = track ? Array.from(track.querySelectorAll('.podium-deck-card')) : [];
      const total = cards.length;
      if (!total) return;
      const wrappedIdx = ((targetIdx % total) + total) % total;

      // On mobile (< md), rotate the card array like a true carousel so any card cycles into center
      if (isMobileViewportForProfileConfirm() && total > 1) {
        const round = getRoundById(state.activeRoundId);
        const sortedEntries = round
          ? [...(round.entries || [])].sort((a, b) => getEntryTotalPoints(b) - getEntryTotalPoints(a))
          : [];
        const baseSlots = getCompletedPodiumSlots(sortedEntries);
        const centerSlotIdx = Math.max(0, baseSlots.findIndex(s => s.placeIndex === 0));
        if (!round.meta || typeof round.meta !== 'object') round.meta = {};
        const currentShift = Number(round.meta.mobileCarouselShift) || 0;
        const shift = (((currentShift + wrappedIdx - centerSlotIdx) % baseSlots.length) + baseSlots.length) % baseSlots.length;
        round.meta.mobileCarouselShift = shift;
        completedPodiumCardIndex = centerSlotIdx;
        renderActiveRound();
        if (scrollTrack) {
          requestAnimationFrame(() => {
            const freshTrack = document.getElementById('completed-podium-track');
            const freshCards = freshTrack ? Array.from(freshTrack.querySelectorAll('.podium-deck-card')) : [];
            const activeCard = freshCards[centerSlotIdx];
            if (freshTrack && activeCard) {
              const centeredLeft = activeCard.offsetLeft - freshTrack.offsetLeft - Math.max(0, (freshTrack.clientWidth - activeCard.clientWidth) / 2);
              freshTrack.scrollTo({ left: Math.max(0, centeredLeft), behavior: 'smooth' });
            }
          });
        }
        return;
      }

      syncCompletedPodiumIndicators(total, wrappedIdx, scrollTrack);
    }

    function bindCompletedPodiumTrack(totalCards) {
      const track = document.getElementById('completed-podium-track');
      if (!track || totalCards <= 0) return;

      let scrollRafId = null;
      let wheelStepLock = false;
      track.addEventListener('scroll', () => {
        if (scrollRafId) return;
        scrollRafId = window.requestAnimationFrame(() => {
          scrollRafId = null;
          const cards = Array.from(track.querySelectorAll('.podium-deck-card'));
          if (!cards.length) return;
          const trackCenter = track.scrollLeft + track.clientWidth / 2;
          let closestIdx = 0;
          let closestDist = Infinity;
          cards.forEach((card, idx) => {
            const cardCenter = card.offsetLeft - track.offsetLeft + card.clientWidth / 2;
            const dist = Math.abs(cardCenter - trackCenter);
            if (dist < closestDist) {
              closestDist = dist;
              closestIdx = idx;
            }
          });
          syncCompletedPodiumIndicators(cards.length, closestIdx, false);
        });
      }, { passive: true });

      track.addEventListener('wheel', (e) => {
        const absX = Math.abs(e.deltaX || 0);
        const absY = Math.abs(e.deltaY || 0);
        if (absX <= absY || absX < 12) return;
        e.preventDefault();
        if (wheelStepLock) return;
        wheelStepLock = true;
        const direction = (e.deltaX || 0) > 0 ? 1 : -1;
        goToCompletedPodiumCard(completedPodiumCardIndex + direction, true);
        setTimeout(() => {
          wheelStepLock = false;
        }, 260);
      }, { passive: false });
    }

    function getCompletedPodiumFinishNote(round, sortedEntries, entry, placeIndex) {
      try {
        const entryPts = getEntryTotalPoints(entry);
        const topEntry = Array.isArray(sortedEntries) && sortedEntries.length ? sortedEntries[0] : entry;
        const leaderPts = getEntryTotalPoints(topEntry);
        const gap = Math.max(0, leaderPts - entryPts);

        if (placeIndex === 0) {
          return gap === 0 && (Array.isArray(sortedEntries) && sortedEntries.length > 1 && getEntryTotalPoints(sortedEntries[1]) === entryPts)
            ? `Tied at the top with ${entryPts} PTS`
            : `Led the round with ${entryPts} PTS`;
        }
        if (gap === 0) {
          return `Tied for 1st at ${entryPts} PTS`;
        }
        return `${gap} ${gap === 1 ? 'PT' : 'PTS'} behind 1st place`;
      } catch (err) {
        return 'Completed round finish';
      }
    }

    function renderCompletedPodiumDeck(round, sortedEntries, podiumContainer) {
      const wrapEl = document.getElementById('completed-finish-cards-wrap');
      if (wrapEl) {
        wrapEl.classList.add('hidden');
        wrapEl.innerHTML = '';
      }
      if (!podiumContainer) return;

      let podiumSlots = getCompletedPodiumSlots(sortedEntries);
      if (!podiumSlots.length) {
        podiumContainer.className = 'grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 items-end';
        podiumContainer.innerHTML = '';
        return;
      }

      const shift = isMobileViewportForProfileConfirm() && round.meta && typeof round.meta.mobileCarouselShift === 'number'
        ? (((round.meta.mobileCarouselShift % podiumSlots.length) + podiumSlots.length) % podiumSlots.length)
        : 0;
      if (shift > 0 && podiumSlots.length > 1) {
        podiumSlots = podiumSlots.slice(shift).concat(podiumSlots.slice(0, shift));
      }

      const defaultCenterIdx = isMobileViewportForProfileConfirm()
        ? Math.max(0, getCompletedPodiumSlots(sortedEntries).findIndex(s => s.placeIndex === 0))
        : Math.max(0, podiumSlots.findIndex(s => s.placeIndex === 0));
      const deckSig = `${round.id}:${shift}:${podiumSlots.map(s => `${s.entry.id}:${getEntryTotalPoints(s.entry)}`).join('|')}`;
      if (completedPodiumRoundKey !== deckSig) {
        completedPodiumCardIndex = defaultCenterIdx;
        completedPodiumRoundKey = deckSig;
      } else {
        completedPodiumCardIndex = Math.max(0, Math.min(podiumSlots.length - 1, completedPodiumCardIndex));
      }

      podiumContainer.className = 'space-y-2.5';
      podiumContainer.innerHTML = `
        <div class="flex items-center justify-end gap-2 px-1">
          <div class="flex items-center gap-1.5">
            <button type="button" onclick="goToCompletedPodiumCard(completedPodiumCardIndex - 1, true)" aria-label="Rotate podium left" class="w-7 h-7 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-black text-slate-200 flex items-center justify-center cursor-pointer transition">‹</button>
            <button type="button" onclick="goToCompletedPodiumCard(completedPodiumCardIndex + 1, true)" aria-label="Rotate podium right" class="w-7 h-7 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-black text-slate-200 flex items-center justify-center cursor-pointer transition">›</button>
          </div>
        </div>
        <div id="completed-podium-track" class="podium-deck-track flex overflow-x-auto md:overflow-x-auto md:grid md:grid-flow-col md:auto-cols-[minmax(15rem,1fr)] gap-4 md:gap-5 px-8 md:px-2 py-3.5 items-center">
          ${podiumSlots.map((slot, idx) => {
            const { entry, placeIndex, medal, placeLabel, styleCls } = slot;
            const isFront = idx === completedPodiumCardIndex;
            const isLeft = !isFront && idx < completedPodiumCardIndex;
            const isRight = !isFront && idx > completedPodiumCardIndex;
            const finishNote = getCompletedPodiumFinishNote(round, sortedEntries, entry, placeIndex);
            const memberClasses = Array.isArray(entry.classes) ? entry.classes : [];
            const gradesList = Array.from(new Set(
              memberClasses
                .map(c => CLASS_MAP[c.classId] && CLASS_MAP[c.classId].grade)
                .filter(Boolean)
            ));
            const gradeSubLabel = gradesList.length > 0
              ? `${gradesList.join(' & ')} Grade`
              : (entry.icon === '4️⃣' ? '4th Grade' : entry.icon === '5️⃣' ? '5th Grade' : 'Wildcat Squad');
            const depthCls = isFront
              ? 'is-prominent'
              : `is-peeking ${isLeft ? 'is-peeking-left' : ''} ${isRight ? 'is-peeking-right' : ''}`;
            const cardClickHandler = isMobileViewportForProfileConfirm()
              ? `requestTeamProfileNavigation('${round.id}', '${entry.id}')`
              : `if (${idx} === completedPodiumCardIndex) { openTeamProfile('${round.id}', '${entry.id}'); } else { goToCompletedPodiumCard(${idx}, true); }`;
            const cardKeyHandler = isMobileViewportForProfileConfirm()
              ? `if(event.key==='Enter'||event.key===' '){event.preventDefault();requestTeamProfileNavigation('${round.id}','${entry.id}');}`
              : `if(event.key==='Enter'||event.key===' '){event.preventDefault();if(${idx}===completedPodiumCardIndex){openTeamProfile('${round.id}','${entry.id}');}else{goToCompletedPodiumCard(${idx},true);}}`;

            return `
              <div
                onclick="${cardClickHandler}"
                role="button"
                tabindex="0"
                onkeydown="${cardKeyHandler}"
                class="podium-deck-card ${depthCls} shrink-0 w-52 sm:w-56 md:w-full md:min-w-0 p-4 md:p-5 ${styleCls} flex flex-col justify-between gap-2.5 cursor-pointer select-none"
              >
                <div class="flex items-center justify-between gap-2 pb-2 border-b border-white/15">
                  <span class="px-2.5 py-0.5 rounded-md bg-black/50 border border-white/15 text-[10px] font-black uppercase text-amber-200 whitespace-nowrap">
                    ${placeLabel}
                  </span>
                  <span class="text-xl leading-none shrink-0">${medal}</span>
                </div>

                <div class="flex flex-col items-center justify-center text-center my-auto py-1 space-y-2">
                  <div class="w-15 h-15 rounded-2xl bg-slate-950/85 border ${isFront ? 'border-amber-300/45 shadow-lg shadow-amber-500/15' : 'border-white/15'} flex items-center justify-center">
                    ${renderEntryLogo(entry, 42)}
                  </div>
                  <div class="w-full px-1 space-y-0.5">
                    <div class="font-broadcast text-3xl sm:text-4xl text-white leading-snug line-clamp-2 break-words">${entry.teamName}</div>
                    <div class="text-xs font-bold text-emerald-300 whitespace-nowrap">
                      ${gradeSubLabel}
                    </div>
                  </div>
                  <div class="px-3.5 py-1 rounded-xl bg-black/55 border border-amber-300/35 font-broadcast text-2xl text-amber-300 leading-none whitespace-nowrap">
                    ${getEntryTotalPoints(entry)} PTS
                  </div>
                </div>

                <div class="pt-2 border-t border-white/15 space-y-1 text-center">
                  <p class="text-[11px] font-bold text-slate-100 leading-snug">${finishNote}</p>
                  <div class="hidden md:block text-[10px] font-extrabold uppercase text-emerald-300 pt-0.5 whitespace-nowrap">
                    ${isFront ? 'View Profile →' : 'Bring Front'}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="flex items-center justify-center gap-1.5 pt-0.5">
          ${podiumSlots.map((slot, idx) => `
            <button type="button" data-podium-dot="${idx}" onclick="goToCompletedPodiumCard(${idx}, true)" aria-label="Rotate #${slot.rank} ${slot.entry.teamName} card to center" aria-pressed="${idx === completedPodiumCardIndex}" class="${idx === completedPodiumCardIndex ? 'h-2 w-5 rounded-full bg-amber-300 transition-all cursor-pointer' : 'h-2 w-2 rounded-full bg-slate-600 hover:bg-slate-400 transition-all cursor-pointer'}"></button>
          `).join('')}
        </div>
      `;

      bindCompletedPodiumTrack(podiumSlots.length);
      requestAnimationFrame(() => {
        const track = document.getElementById('completed-podium-track');
        const activeCard = track && track.querySelectorAll('.podium-deck-card')[completedPodiumCardIndex];
        if (track && activeCard) {
          const centeredLeft = activeCard.offsetLeft - track.offsetLeft - Math.max(0, (track.clientWidth - activeCard.clientWidth) / 2);
          track.scrollTo({ left: Math.max(0, centeredLeft), behavior: 'auto' });
        }
        syncCompletedPodiumIndicators(podiumSlots.length, completedPodiumCardIndex, false);
      });
    }

    function renderActiveRound() {
      const round = getRoundById(state.activeRoundId) || state.rounds[0];
      if (!round) return;
      state.activeRoundId = round.id;

      const fmt = CONTEST_FORMATS.find(f => f.id === round.formatId) || CONTEST_FORMATS[0];

      const pillEl = document.getElementById('round-format-badge');
      if (pillEl) {
        const seasonPillHTML = `
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm font-black uppercase tracking-wider bg-[#0E6B38] text-emerald-100 border border-emerald-400/55 shadow-sm">
            ${getNonRedundantRoundPill(round)}
          </span>
        `;
        const completedPillHTML = round.completed
          ? `
            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm font-black uppercase tracking-wider bg-emerald-400 text-slate-950 border border-emerald-200 shadow-sm">
              ROUND COMPLETE
            </span>
          `
          : '';
        pillEl.outerHTML = `<div id="round-format-badge" class="inline-flex flex-wrap items-center gap-2">${seasonPillHTML}${completedPillHTML}</div>`;
      }

      const mainTitleEl = document.getElementById('round-main-title');
      if (mainTitleEl) {
        mainTitleEl.className = 'font-broadcast text-xl sm:text-4xl text-white leading-tight break-words flex items-center gap-2 sm:gap-2.5';
        mainTitleEl.innerHTML = `${renderRoundContestFormatSVG(round, fmt)}<span class="min-w-0">${escapeHTML(round.name).toUpperCase()}</span>`;
      }

      const spotlightBackBtn = document.getElementById('spotlight-back-btn');
      if (spotlightBackBtn) {
        const hasSpotlightReturn = Boolean(state.spotlightReturnClassId);
        spotlightBackBtn.classList.toggle('hidden', !hasSpotlightReturn);
        if (hasSpotlightReturn && CLASS_MAP[state.spotlightReturnClassId]) {
          spotlightBackBtn.textContent = `🔦 Back to ${CLASS_MAP[state.spotlightReturnClassId].name} Spotlight`;
        } else {
          spotlightBackBtn.textContent = '🔦 Back to Spotlight';
        }
      }

      const subtitleEl = document.getElementById('round-subtitle');
      if (subtitleEl) {
        subtitleEl.textContent = fmt.desc;
      }

      const specialFormatBanner = document.getElementById('special-format-banner');
      if (specialFormatBanner) {
        const isLandmarkExpedition = round.formatId === 'landmark-expedition';
        specialFormatBanner.classList.toggle('hidden', !isLandmarkExpedition);
        specialFormatBanner.innerHTML = isLandmarkExpedition ? renderLandmarkExpedition(round) : '';
      }

      const completeBtn = document.getElementById('toggle-complete-round-btn');
      if (completeBtn) {
        completeBtn.textContent = round.completed ? '🔓 Reopen Round' : '🏁 Complete Round';
      }

      const deleteBtn = document.getElementById('delete-round-btn');
      if (deleteBtn) {
        deleteBtn.classList.toggle('hidden', state.rounds.length <= 1);
      }

      const completedBanner = document.getElementById('round-completed-banner');
      if (completedBanner) {
        completedBanner.classList.toggle('hidden', !round.completed);
      }

      const timerSection = document.getElementById('timer-card-section');
      if (timerSection) {
        const timerPopupOpen = Boolean(document.getElementById('mobile-timer-dialog')?.open);
        timerSection.classList.toggle('hidden', Boolean(state.projectorMode) || (!timerPopupOpen && (!state.showTimer || Boolean(round.completed))));
      }
      const showTimerButton = document.getElementById('show-timer-btn');
      if (showTimerButton) {
        showTimerButton.classList.toggle('hidden', Boolean(round.completed));
        showTimerButton.textContent = state.showTimer ? '⏱️ Hide Timer' : '⏱️ Show Timer';
        showTimerButton.setAttribute('aria-pressed', String(Boolean(state.showTimer)));
      }
      updateMobileFloatingTimerButton();

      if (!Array.isArray(round.entries) || round.entries.length === 0) {
        const defaultTemplate = createDefaultState();
        const fallbackRound = defaultTemplate.rounds.find(r => r.id === round.id) || defaultTemplate.rounds[1] || defaultTemplate.rounds[0];
        round.entries = fallbackRound ? JSON.parse(JSON.stringify(fallbackRound.entries)) : [];
      }

      const rankedEntries = getStandingsRanks(round.entries || []);
      const sortedEntries = rankedEntries.map(item => item.entry);
      const maxEntryPts = Math.max(1, ...sortedEntries.map(e => getEntryTotalPoints(e)));

      const recapEl = document.getElementById('round-recap');
      if (recapEl) {
        recapEl.classList.toggle('hidden', !round.completed);
        if (round.completed) {
          const recap = getRoundRecap(round);
          document.getElementById('round-recap-highlights').innerHTML = recap.highlights.map(item => `
            <div class="rounded-xl bg-slate-950/75 border border-emerald-500/25 p-3">
              <div class="text-xs font-black uppercase tracking-wide text-emerald-300">${escapeHTML(item.label)}</div>
              <p class="mt-1 text-sm font-bold text-slate-100">${escapeHTML(item.text)}</p>
            </div>
          `).join('');
          document.getElementById('round-recap-history-note').textContent = recap.historyNote;
          document.getElementById('standings-progress-content').innerHTML = renderStandingsProgress(round);
        }
      }

      const podiumContainer = document.getElementById('podium-container');
      if (podiumContainer) {
        if (round.completed) {
          renderCompletedPodiumDeck(round, sortedEntries, podiumContainer);
        } else {
          const wrapEl = document.getElementById('completed-finish-cards-wrap');
          if (wrapEl) {
            wrapEl.classList.add('hidden');
            wrapEl.innerHTML = '';
          }
          completedPodiumCardIndex = 0;
          completedPodiumRoundKey = '';

          podiumContainer.className = 'grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 items-end';
          const orderedPodium = rankedEntries.slice(0, 3).map(({ entry, rank }, index) => ({
            entry, place: rank, medal: ['🥇', '🥈', '🥉'][rank - 1],
            cardCls: `podium-${rank} ${['md:order-2 md:-translate-y-2', 'md:order-1', 'md:order-3'][index]}`
          }));

          podiumContainer.innerHTML = orderedPodium.map(item => `
            <div onclick="openTeamProfile('${round.id}', '${item.entry.id}')" role="button" tabindex="0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openTeamProfile('${round.id}','${item.entry.id}');}" class="rounded-2xl p-4 ${item.cardCls} flex items-center justify-between gap-3 cursor-pointer transition">
              <div class="flex items-center gap-3 min-w-0">
                <span class="text-2xl shrink-0">${item.medal}</span>
                ${renderEntryLogo(item.entry, 36)}
                <div class="min-w-0">
                  <div class="text-[10px] font-black uppercase tracking-wider text-amber-200/90">#${item.place} Place</div>
                  <div class="font-broadcast text-2xl sm:text-3xl text-white truncate">${item.entry.teamName}</div>
                </div>
              </div>
              <div class="font-broadcast text-2xl sm:text-3xl text-amber-300 shrink-0">${getEntryTotalPoints(item.entry)} PTS</div>
            </div>
          `).join('');
          const extraPodiumEntries = Math.max(0, rankedEntries.filter(item => item.rank <= 3).length - orderedPodium.length);
          if (extraPodiumEntries) {
            podiumContainer.innerHTML += `<p class="md:col-span-3 text-xs font-bold text-slate-300">+${extraPodiumEntries} more tied in the top three; see standings below.</p>`;
          }
        }
      }

      const compactBtn = document.getElementById('btn-density-compact');
      const spaciousBtn = document.getElementById('btn-density-spacious');
      if (compactBtn && spaciousBtn) {
        compactBtn.className = state.boardCompact
          ? 'px-2.5 py-1 rounded-md text-[11px] font-extrabold transition cursor-pointer bg-[#0E6B38] text-white'
          : 'px-2.5 py-1 rounded-md text-[11px] font-extrabold transition cursor-pointer text-slate-400 hover:text-white';
        spaciousBtn.className = !state.boardCompact
          ? 'px-2.5 py-1 rounded-md text-[11px] font-extrabold transition cursor-pointer bg-[#0E6B38] text-white'
          : 'px-2.5 py-1 rounded-md text-[11px] font-extrabold transition cursor-pointer text-slate-400 hover:text-white';
      }

      const standingsList = document.getElementById('standings-list');
      if (standingsList) {
        const standingsTitleEl = document.getElementById('standings-board-title');
        if (standingsTitleEl) {
          standingsTitleEl.textContent = round.completed ? 'FINAL STANDINGS' : 'CURRENT STANDINGS';
        }

        standingsList.className = state.boardCompact
          ? 'grid grid-cols-1 md:grid-cols-2 gap-3.5'
          : 'grid grid-cols-1 gap-3.5';

        standingsList.innerHTML = rankedEntries.map(({ entry, rank }) => {
          const entryPts = getEntryTotalPoints(entry);
          const pct = Math.round((entryPts / maxEntryPts) * 100);

          const classRowsHTML = (entry.classes || []).map(c => {
            const clsInfo = CLASS_MAP[c.classId] || { id: c.classId, name: c.classId, grade: '' };
            const earnedIds = Object.keys(ensureClassBadgeStore(c.classId));
            const desktopCoinsHTML = earnedIds.slice(0, 4).map((bid, bIdx) => {
              const bObj = BADGE_MAP[bid];
              return bObj ? renderSpinningLeaderboardBadge(bObj, 22, bIdx * 0.35) : '';
            }).join('');

            const statusCls = c.status === 'Yes'
              ? 'status-pill-yes'
              : c.status === 'No'
              ? 'status-pill-no'
              : 'status-pill-pending';

            const displayStatusText = (!c.status || c.status === 'Please Update')
              ? (state.projectorMode ? 'Stay Tuned' : 'Please Update')
              : c.status;

            const isUnupdated = !c.status || c.status === 'Please Update';
            const isLockedIn = c.status === 'Yes' || c.status === 'No';
            const rowBorderCls = isUnupdated
              ? 'border-amber-400/65'
              : 'border-emerald-400/65';
            const editMenuKey = `${round.id}::${entry.id}::${clsInfo.id}`;
            const isMenuOpen = !state.projectorMode && !round.completed && openLeaderboardEditKey === editMenuKey;

            const rightControls = round.completed
              ? `<span class="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-[11px] font-black text-amber-200">${Number(c.points) || 0} pts</span>`
              : isLockedIn
              ? `
                <div class="relative flex items-center gap-1.5 shrink-0">
                  <button type="button" onclick="event.stopPropagation(); toggleLeaderboardEditMenu('${round.id}', '${entry.id}', '${clsInfo.id}')" aria-expanded="${isMenuOpen}" aria-label="Edit ${clsInfo.name} result (${displayStatusText})" class="status-btn h-7 sm:h-6 px-2.5 sm:px-2 rounded-lg sm:rounded-md text-[11px] sm:text-[10px] font-extrabold tracking-wide shadow-xs transition cursor-pointer active:scale-95 whitespace-nowrap ${statusCls}">
                    ${displayStatusText}
                  </button>
                  <span class="px-2 py-0.5 rounded-md bg-slate-900/90 border border-emerald-500/25 text-xs font-black text-emerald-300 tabular-nums whitespace-nowrap">
                    ${Number(c.points) || 0} pts
                  </span>
                  ${isMenuOpen ? `
                    <div onclick="event.stopPropagation()" class="absolute bottom-full right-0 mb-2.5 z-50 w-64 rounded-xl bg-[#07130e]/98 border border-emerald-400/55 shadow-[0_12px_28px_-6px_rgba(0,0,0,0.85)] p-3 space-y-2.5 backdrop-blur-md">
                      <div class="flex items-center justify-between gap-2">
                        <span class="font-broadcast text-xs tracking-wide uppercase text-emerald-300">Status</span>
                        <div class="inline-flex items-center gap-1.5">
                          <button type="button" onclick="setClassResultStatus('${round.id}', '${entry.id}', '${clsInfo.id}', 'Yes')" class="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition active:scale-95 ${c.status === 'Yes' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-emerald-200 border border-emerald-500/25 hover:bg-slate-800'}">Yes</button>
                          <button type="button" onclick="setClassResultStatus('${round.id}', '${entry.id}', '${clsInfo.id}', 'No')" class="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition active:scale-95 ${c.status === 'No' ? 'bg-rose-500 text-white' : 'bg-slate-900 text-rose-200 border border-rose-500/25 hover:bg-slate-800'}">No</button>
                          <button type="button" onclick="reopenClassForEdit('${round.id}', '${entry.id}', '${clsInfo.id}')" class="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-slate-900 hover:bg-slate-800 border border-amber-400/30 text-amber-200 cursor-pointer transition active:scale-95">Reset</button>
                        </div>
                      </div>
                      <div class="flex items-center justify-between gap-2 pt-2.5 border-t border-emerald-500/20">
                        <span class="font-broadcast text-xs tracking-wide uppercase text-emerald-300">Points</span>
                        <div class="inline-flex items-center gap-2">
                          <button type="button" onclick="adjustClassPoints('${round.id}', '${entry.id}', '${clsInfo.id}', -1)" class="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-500/30 text-slate-200 font-black text-sm flex items-center justify-center cursor-pointer transition active:scale-95">−</button>
                          <span class="min-w-[1.75rem] text-center text-sm font-black text-amber-300 tabular-nums">${Number(c.points) || 0}</span>
                          <button type="button" onclick="adjustClassPoints('${round.id}', '${entry.id}', '${clsInfo.id}', 1)" class="w-8 h-8 rounded-lg bg-[#0E6B38] hover:bg-emerald-500 border border-emerald-400/40 text-white font-black text-sm flex items-center justify-center cursor-pointer transition active:scale-95">+</button>
                        </div>
                      </div>
                    </div>
                  ` : ''}
                </div>
              `
              : `
                <div class="flex items-center gap-1.5 sm:gap-1 shrink-0">
                  <div class="coach-only inline-flex items-center rounded-lg sm:rounded-md bg-slate-900/95 border border-emerald-500/30 p-0.5 shadow-inner shrink-0">
                    <button type="button" onclick="event.stopPropagation(); adjustClassPoints('${round.id}', '${entry.id}', '${clsInfo.id}', -1)" aria-label="Decrease points for ${clsInfo.name}" class="w-7 h-7 sm:w-5 sm:h-5 rounded-md sm:rounded bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white font-black text-xs flex items-center justify-center transition cursor-pointer active:scale-95">−</button>
                    <span class="min-w-[1.75rem] sm:min-w-[1.5rem] px-1 text-center text-xs font-black text-emerald-300 tabular-nums">${Number(c.points) || 0}</span>
                    <button type="button" onclick="event.stopPropagation(); adjustClassPoints('${round.id}', '${entry.id}', '${clsInfo.id}', 1)" aria-label="Increase points for ${clsInfo.name}" class="w-7 h-7 sm:w-5 sm:h-5 rounded-md sm:rounded bg-[#0E6B38] hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center transition cursor-pointer active:scale-95">+</button>
                  </div>
                </div>
              `;

            return `
              <div class="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 sm:py-1.5 rounded-xl bg-slate-950/75 border ${rowBorderCls} min-w-0">
                <div class="flex items-center gap-2 min-w-0 flex-1">
                  ${isUnupdated ? `<span class="w-2 h-2 rounded-full bg-amber-400/80 shrink-0" title="Not updated yet"></span>` : ''}
                  <button type="button" onclick="event.stopPropagation(); openClassroomProfile('${clsInfo.id}')" class="text-sm sm:text-xs font-extrabold text-white hover:text-emerald-300 truncate cursor-pointer text-left">
                    ${clsInfo.name}
                  </button>
                  <span class="text-[10px] font-bold text-amber-300 shrink-0">🔥${Number(c.streak) || 0}d</span>
                  <span class="standings-class-pills hidden sm:inline-flex items-center gap-0.5 shrink-0">${desktopCoinsHTML}</span>
                </div>
                ${rightControls}
              </div>
            `;
          }).join('');

          return `
            <div onclick="openTeamProfile('${round.id}', '${entry.id}')" role="button" tabindex="0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openTeamProfile('${round.id}','${entry.id}');}" class="standings-entry-card glass-card-hover rounded-2xl p-4 bg-slate-900/75 border border-emerald-500/35 space-y-3 cursor-pointer">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="font-broadcast text-xl text-emerald-400">#${rank}</span>
                  ${renderEntryLogo(entry, 34)}
                  <span class="font-broadcast text-2xl sm:text-3xl text-white truncate">${entry.teamName}</span>
                </div>
                <span class="standings-pts-label font-broadcast text-2xl text-amber-300 shrink-0">${entryPts} PTS</span>
              </div>
              <div class="standings-progress-bar w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                <div class="h-full bg-gradient-to-r from-emerald-500 to-amber-400" style="width:${pct}%"></div>
              </div>
              <div class="space-y-1.5">${classRowsHTML}</div>
            </div>
          `;
        }).join('');
      }
    }

    function openLaunchModal(formatId) {
      if (state.projectorMode) {
        showToast('👀 Student view can only view format descriptions.', 'amber');
        return;
      }
      const fmt = CONTEST_FORMATS.find(f => f.id === formatId) || CONTEST_FORMATS[0];
      const modal = document.getElementById('launch-modal');
      if (!fmt || !modal) return;

      modal.dataset.formatId = fmt.id;
      const badgeEl = document.getElementById('modal-format-badge');
      const titleEl = document.getElementById('modal-format-title');
      const descEl = document.getElementById('modal-format-desc');
      const nameInput = document.getElementById('modal-round-name');

      if (badgeEl) badgeEl.textContent = `${fmt.icon} ${fmt.badge}`;
      if (titleEl) titleEl.textContent = `Launch ${fmt.title}`;
      if (descEl) descEl.textContent = fmt.desc;
      if (nameInput) {
        const nextNum = state.rounds.length + 1;
        nameInput.value = `Round ${nextNum} • ${fmt.title}`;
      }

      const pickerMap = {
        'landmark-expedition': 'modal-landmark-picker',
        'school-coop': 'modal-coop-picker',
        'ice-breaker': 'modal-ice-picker',
        'ice-bucket': 'modal-bucket-picker',
        'mad-lab': 'modal-lab-picker',
        'race-remi': 'modal-remi-picker',
        'wildcat-olympics': 'modal-olympics-picker',
        'grand-prix': 'modal-grandprix-picker',
        'nfl-playoffs': 'modal-nfl-picker'
      };
      Object.values(pickerMap).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
      if (pickerMap[fmt.id]) {
        const activePicker = document.getElementById(pickerMap[fmt.id]);
        if (activePicker) activePicker.classList.remove('hidden');
      }

      modal.classList.remove('hidden');
    }

    function closeLaunchModal() {
      const modal = document.getElementById('launch-modal');
      if (modal) modal.classList.add('hidden');
    }

    function buildEntriesForFormat(formatId) {
      if (formatId === 'big-cat-duos') {
        const squads = [
          { name: 'Tigers',   logoKey: 'tigers',   icon: '🐅', ids: ['butera-threewitt', 'andrada'] },
          { name: 'Jaguars',  logoKey: 'jaguars',  icon: '🐆', ids: ['figueroa-meinke', 'santner-kohler'] },
          { name: 'Pumas',    logoKey: 'pumas',    icon: '🐾', ids: ['staats-dombele', 'campanella-saiz'] },
          { name: 'Leopards', logoKey: 'leopards', icon: '🌟', ids: ['ulloa-barshak', 'herren'] },
          { name: 'Cheetahs', logoKey: 'cheetahs', icon: '⚡', ids: ['quinn-cooksey', 'gomez-wojdyla'] },
          { name: 'Panthers', logoKey: 'panthers', icon: '🖤', ids: ['odden', 'klein-werner'] }
        ];
        return squads.map((sq, idx) => ({
          id: `entry-${Date.now()}-${idx}`,
          teamName: sq.name,
          logoKey: sq.logoKey,
          icon: sq.icon,
          classes: sq.ids.map(classId => ({
            classId,
            points: 0,
            status: 'Please Update',
            streak: 0,
            missedDays: 0
          }))
        }));
      }

      if (formatId === 'grade-war') {
        return [
          {
            id: `entry-grade-4-${Date.now()}`,
            teamName: '4th Grade Squad',
            icon: '4️⃣',
            classes: ALL_CLASSES.filter(c => c.grade === '4th').map(c => ({
              classId: c.id,
              points: 0,
              status: 'Please Update',
              streak: 0,
              missedDays: 0
            }))
          },
          {
            id: `entry-grade-5-${Date.now()}`,
            teamName: '5th Grade Squad',
            icon: '5️⃣',
            classes: ALL_CLASSES.filter(c => c.grade === '5th').map(c => ({
              classId: c.id,
              points: 0,
              status: 'Please Update',
              streak: 0,
              missedDays: 0
            }))
          }
        ];
      }

      return ALL_CLASSES.map((cls, idx) => ({
        id: `entry-${Date.now()}-${idx}`,
        teamName: cls.name,
        icon: cls.grade === '4th' ? '4️⃣' : '5️⃣',
        classes: [{
          classId: cls.id,
          points: 0,
          status: 'Please Update',
          streak: 0,
          missedDays: 0
        }]
      }));
    }

    function confirmLaunchRound() {
      const modal = document.getElementById('launch-modal');
      const formatId = (modal && modal.dataset.formatId) || 'classic-12';
      const fmt = CONTEST_FORMATS.find(f => f.id === formatId) || CONTEST_FORMATS[0];
      const nameInput = document.getElementById('modal-round-name');
      const customName = (nameInput && nameInput.value && nameInput.value.trim()) || `Round ${state.rounds.length + 1} • ${fmt.title}`;
      let landmarkExpedition = null;
      if (fmt.id === 'landmark-expedition') {
        const destinationId = document.getElementById('modal-landmark-select')?.value;
        const pointGoal = document.getElementById('modal-landmark-goal')?.valueAsNumber;
        if (!LANDMARK_DESTINATIONS[destinationId] || !Number.isInteger(pointGoal) || pointGoal < 120 || pointGoal > 240) {
          showToast('Choose a landmark and a whole-number school goal from 120 to 240 points.', 'amber');
          return;
        }
        landmarkExpedition = { destinationId, pointGoal };
      }

      const newRound = {
        id: `round-${Date.now()}`,
        name: customName,
        formatId: fmt.id,
        roundDate: getGurneeDateKey(),
        dateLabel: 'Active Round',
        lastCheckInDate: getGurneeDateKey(),
        completed: false,
        entries: buildEntriesForFormat(fmt.id),
        meta: landmarkExpedition ? { landmarkExpedition } : {}
      };

      recordStandings(newRound);
      state.rounds.push(newRound);
      state.activeRoundId = newRound.id;
      state.activeTab = newRound.id;
      closeLaunchModal();
      saveState();
      renderAll();
      showToast(`🚀 Launched ${newRound.name}!`, 'emerald');
    }

    function checkMidnightRollover() {
      const todayKey = getGurneeDateKey();
      const prevBaselineKey = state.dailyBaseline && state.dailyBaseline.dateKey;
      ensureDailyBaselineForToday();
      let didRollover = Boolean(prevBaselineKey && prevBaselineKey !== todayKey);

      (state.rounds || []).forEach(r => {
        if (!r.completed && r.lastCheckInDate && r.lastCheckInDate !== todayKey) {
          r.lastCheckInDate = todayKey;
          didRollover = true;
          (r.entries || []).forEach(e => {
            (e.classes || []).forEach(c => {
              if (c.status === 'Yes' || c.status === 'No') {
                c.status = 'Please Update';
              }
            });
          });
        } else if (!r.completed && !r.lastCheckInDate) {
          r.lastCheckInDate = todayKey;
        }
      });

      if (didRollover) {
        saveState();
      }
      return didRollover;
    }

    function renderQuickLook() {
      const liveRound = getCurrentLiveRound() || (state.rounds || [])[0];
      if (!liveRound) return;

      const titleEl = document.getElementById('ql-active-round-title');
      if (titleEl) {
        titleEl.textContent = String(liveRound.name || '').toUpperCase();
      }

      const qlRoarCard = document.getElementById('ql-roar-leaders')?.closest('.glass-card');
      if (qlRoarCard) {
        qlRoarCard.querySelectorAll('button').forEach(btn => {
          if (btn.textContent.includes('Launch Run Timer')) {
            btn.remove();
          }
        });
      }

      const jumpBtn = document.getElementById('ql-jump-round-btn');
      if (jumpBtn) {
        jumpBtn.setAttribute('onclick', `switchTab('${liveRound.id}')`);
      }

      const top3El = document.getElementById('ql-top3-cards');
      if (top3El) {
        const ranked = getStandingsRanks(liveRound.entries || []);
        const medals = ['🥇', '🥈', '🥉'];
        const cardStyles = ['podium-1', 'podium-2', 'podium-3'];
        top3El.innerHTML = ranked.slice(0, 3).map(({ entry, rank }) => `
          <div onclick="openTeamProfile('${liveRound.id}', '${entry.id}')" role="button" tabindex="0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openTeamProfile('${liveRound.id}','${entry.id}');}" class="rounded-2xl p-4 ${cardStyles[rank - 1]} flex items-center justify-between gap-3 h-full cursor-pointer transition">
            <div class="flex items-center gap-3 min-w-0">
              <span class="text-2xl shrink-0">${medals[rank - 1]}</span>
              ${renderEntryLogo(entry, 34)}
              <div class="min-w-0">
                <div class="font-broadcast text-3xl sm:text-4xl text-white leading-tight break-words">${entry.teamName}</div>
              </div>
            </div>
            <div class="font-broadcast text-2xl text-amber-300 shrink-0 whitespace-nowrap">${getEntryTotalPoints(entry)} PTS</div>
          </div>
        `).join('');
        const extraPodiumEntries = Math.max(0, ranked.filter(item => item.rank <= 3).length - 3);
        if (extraPodiumEntries) {
          top3El.innerHTML += `<p class="md:col-span-3 text-xs font-bold text-slate-300">+${extraPodiumEntries} more tied in the top three; see the full board.</p>`;
        }
      }

      const roarEl = document.getElementById('ql-roar-leaders');
      if (roarEl) {
        const roarHeaderBadgeEl = document.getElementById('ql-roar-header-badge');
        if (roarHeaderBadgeEl && BADGE_MAP['roar-status']) {
          roarHeaderBadgeEl.innerHTML = renderBadgeCoinSVG(BADGE_MAP['roar-status'], 34, false);
        }

        const rankedClasses = ALL_CLASSES.map(cls => {
          const store = ensureClassBadgeStore(cls.id);
          const roarCount = ROAR_LETTER_BADGES.filter(rb => Boolean(store[rb.id])).length;
          const totalPts = getClassAllTimePoints(cls.id);
          return { cls, store, roarCount, totalPts };
        }).sort((a, b) => (b.roarCount - a.roarCount) || (b.totalPts - a.totalPts));

        roarEl.innerHTML = rankedClasses.slice(0, 3).map(item => {
          const lettersHTML = ROAR_LETTER_BADGES.map(rb => {
            const unlocked = Boolean(item.store[rb.id]);
            return renderBadgeCoinSVG(rb, 28, !unlocked);
          }).join('');
          return `
            <div onclick="openClassroomProfile('${item.cls.id}')" role="button" tabindex="0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openClassroomProfile('${item.cls.id}');}" class="rounded-2xl p-3.5 bg-slate-950/75 border border-emerald-500/30 hover:border-emerald-400/60 flex items-center justify-between gap-3 cursor-pointer transition">
              <div class="min-w-0">
                <div class="font-bold text-sm text-white truncate">${item.cls.name}</div>
                <div class="text-[11px] text-emerald-300 font-semibold">${item.roarCount}/4 ROAR Letters</div>
              </div>
              <div class="flex items-center gap-1 shrink-0">${lettersHTML}</div>
            </div>
          `;
        }).join('');
      }

      const checkinEl = document.getElementById('ql-checkin-summary');
      if (checkinEl) {
        const statusByClass = {};
        (liveRound.entries || []).forEach(entry => {
          (entry.classes || []).forEach(c => {
            statusByClass[c.classId] = c.status || 'Please Update';
          });
        });

        checkinEl.innerHTML = getAlphabeticalClasses().map(cls => {
          const st = statusByClass[cls.id] || 'Please Update';
          const pillCls = st === 'Yes' ? 'status-pill-yes' : st === 'No' ? 'status-pill-no' : 'status-pill-pending';
          return `
            <button type="button" onclick="openClassroomProfile('${cls.id}')" class="px-3 py-2 rounded-xl bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 flex items-center justify-between gap-2 text-left cursor-pointer transition">
              <span class="text-xs font-extrabold text-white truncate">${cls.name}</span>
              <span class="px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 ${pillCls}">${st}</span>
            </button>
          `;
        }).join('');
      }

      const gradeEl = document.getElementById('ql-grade-battle');
      if (gradeEl) {
        const g4 = ALL_CLASSES.filter(c => c.grade === '4th').reduce((s, c) => s + getClassAllTimePoints(c.id), 0);
        const g5 = ALL_CLASSES.filter(c => c.grade === '5th').reduce((s, c) => s + getClassAllTimePoints(c.id), 0);
        const maxG = Math.max(1, g4, g5);
        gradeEl.innerHTML = [
          { label: '4th Grade', pts: g4, barCls: 'from-emerald-500 to-teal-300' },
          { label: '5th Grade', pts: g5, barCls: 'from-amber-500 to-yellow-300' }
        ].map(g => `
          <div class="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-1.5">
            <div class="flex items-center justify-between text-xs font-extrabold">
              <span class="text-white">${g.label}</span>
              <span class="text-emerald-300">${g.pts} PTS</span>
            </div>
            <div class="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
              <div class="h-full bg-gradient-to-r ${g.barCls}" style="width:${Math.round((g.pts / maxG) * 100)}%"></div>
            </div>
          </div>
        `).join('');
      }

      const streaksEl = document.getElementById('ql-streaks-list');
      if (streaksEl) {
        const topStreaks = ALL_CLASSES.map(cls => ({
          cls,
          best: getClassBestStreak(cls.id)
        })).sort((a, b) => b.best - a.best).slice(0, 4);

        streaksEl.innerHTML = topStreaks.map(item => `
          <div onclick="openClassroomProfile('${item.cls.id}')" role="button" tabindex="0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openClassroomProfile('${item.cls.id}');}" class="px-3 py-2 rounded-xl bg-slate-950/75 border border-slate-800 hover:border-amber-400/40 flex items-center justify-between gap-2 cursor-pointer transition">
            <span class="text-xs font-extrabold text-white truncate">${item.cls.name}</span>
            <span class="text-xs font-black text-amber-300 shrink-0">🔥 ${item.best}d</span>
          </div>
        `).join('');
      }
    }

    function renderAll() {
      evaluateAllBadges(state.activeRoundId);
      renderNavigation();
      renderQuickLook();
      renderTrends();
      renderBadges();
      renderClassroomProfile();
      if (state.activeTab === 'formats' || document.getElementById('view-formats')) {
        const grid = document.getElementById('formats-grid');
        if (grid) {
          grid.innerHTML = CONTEST_FORMATS.map(fmt => `
            <div class="glass-card glass-card-hover rounded-2xl p-4 flex flex-col justify-between gap-3">
              <div class="space-y-1">
                <div class="text-[10px] font-black uppercase tracking-wider text-emerald-400">${fmt.icon} ${fmt.badge}</div>
                <h3 class="font-broadcast text-2xl text-white">${fmt.title}</h3>
                <p class="text-xs text-slate-300 leading-relaxed">${fmt.desc}</p>
              </div>
              ${state.projectorMode ? '' : `
              <button type="button" onclick="openLaunchModal('${fmt.id}')" class="w-full py-2 rounded-xl bg-[#0E6B38] hover:bg-emerald-500 text-white text-xs font-extrabold uppercase tracking-wider border border-emerald-400/40 cursor-pointer transition">
                Launch Format
              </button>
              `}
            </div>
          `).join('');
        }
      }
      renderActiveRound();
      updateTimerDisplayUI();
      updateMobileBottomDockVisibility();
    }

    document.addEventListener('DOMContentLoaded', () => {
      checkMidnightRollover();
      document.body.classList.add('firebase-viewer');
      state.projectorMode = true;
      renderAll();
      updateTimerDisplayUI();
      startMobileOpeningScreen();
      initializeMobileTimerPopup();
      initializeFirebaseSync();
      setInterval(() => {
        if (checkMidnightRollover()) {
          renderAll();
        }
      }, 60000);
    });

    // Self-contained mobile-only (< md) opening splash animation
    function startMobileOpeningScreen() {
      const splashEl = document.getElementById('mobile-opening-splash');
      const splashCanvas = document.getElementById('mobile-opening-canvas');
      if (!splashEl || !splashCanvas || typeof window === 'undefined' || window.innerWidth >= 768) {
        if (splashEl) splashEl.classList.add('hidden');
        return;
      }

      const splashCtx = splashCanvas.getContext('2d');
      if (!splashCtx) {
        splashEl.classList.add('hidden');
        return;
      }

      splashEl.classList.remove('hidden', 'is-fading');
      splashEl.style.opacity = '1';

      const startMs = performance.now();
      let prevMs = startMs;
      let rafId = null;
      let fadeTimeoutId = null;
      let hideTimeoutId = null;
      let finished = false;

      const pulseCount = 12;
      let pulses = [];

      function seedPulses() {
        pulses = Array.from({ length: pulseCount }, (_, i) => ({
          xRatio: (i + 0.5) / pulseCount,
          speed: 0.35 + (i % 4) * 0.12,
          phase: (i * 0.23) % 1,
          len: 44 + (i % 3) * 20,
          bright: i % 3 === 0
        }));
      }

      function sizeCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        splashCanvas.width = Math.max(1, Math.floor(w * dpr));
        splashCanvas.height = Math.max(1, Math.floor(h * dpr));
        splashCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      function dismissSplash() {
        if (finished) return;
        finished = true;
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        window.removeEventListener('resize', sizeCanvas);
        splashEl.classList.add('is-fading');
        hideTimeoutId = setTimeout(() => {
          splashEl.classList.add('hidden');
          splashEl.classList.remove('is-fading');
          splashEl.style.opacity = '';
        }, 290);
      }

      function drawBackdrop(w, h, t, dt) {
        const grad = splashCtx.createRadialGradient(w * 0.5, h * 0.44, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
        grad.addColorStop(0, '#0d3b25');
        grad.addColorStop(0.52, '#071710');
        grad.addColorStop(1, '#040806');
        splashCtx.fillStyle = grad;
        splashCtx.fillRect(0, 0, w, h);

        splashCtx.save();
        splashCtx.strokeStyle = 'rgba(52, 211, 153, 0.055)';
        splashCtx.lineWidth = 1;
        const step = Math.max(36, Math.min(60, Math.round(w / 10)));
        for (let gx = step; gx < w; gx += step) {
          splashCtx.beginPath();
          splashCtx.moveTo(gx, 0);
          splashCtx.lineTo(gx, h);
          splashCtx.stroke();
        }
        for (let gy = step; gy < h; gy += step) {
          splashCtx.beginPath();
          splashCtx.moveTo(0, gy);
          splashCtx.lineTo(w, gy);
          splashCtx.stroke();
        }

        for (const p of pulses) {
          p.phase = (p.phase + dt * p.speed) % 1;
          const px = p.xRatio * w;
          const py = h - p.phase * (h + p.len);
          const lineGrad = splashCtx.createLinearGradient(px, py, px, py + p.len);
          lineGrad.addColorStop(0, p.bright ? 'rgba(110, 231, 183, 0.34)' : 'rgba(52, 211, 153, 0.16)');
          lineGrad.addColorStop(1, 'rgba(52, 211, 153, 0)');
          splashCtx.strokeStyle = lineGrad;
          splashCtx.lineWidth = p.bright ? 2 : 1.25;
          splashCtx.beginPath();
          splashCtx.moveTo(px, py);
          splashCtx.lineTo(px, py + p.len);
          splashCtx.stroke();
        }

        const cx = w * 0.5;
        const cy = h * 0.46;
        const radius = Math.min(w, h) * 0.19;
        splashCtx.save();
        splashCtx.translate(cx, cy);
        splashCtx.rotate(t * 0.65);
        splashCtx.strokeStyle = 'rgba(52, 211, 153, 0.22)';
        splashCtx.lineWidth = 2;
        splashCtx.setLineDash([18, 12]);
        splashCtx.beginPath();
        splashCtx.arc(0, 0, radius, 0, Math.PI * 1.45);
        splashCtx.stroke();
        splashCtx.restore();
        splashCtx.restore();
      }

      function drawBanner(w, h, t) {
        const burstRaw = Math.min(1, Math.max(0, t / 0.45));
        if (burstRaw <= 0) return;

        const burstEase = 1 - Math.pow(1 - burstRaw, 3);
        const slideRaw = Math.min(1, Math.max(0, (t - 0.52) / 0.72));
        const slideEase = slideRaw < 0.5
          ? 4 * slideRaw * slideRaw * slideRaw
          : 1 - Math.pow(-2 * slideRaw + 2, 3) / 2;

        const logoSize = 60;
        const titleFontPx = 22;
        const subtitleFontPx = 9.5;

        splashCtx.font = `900 ${titleFontPx}px system-ui, -apple-system, sans-serif`;
        const titleWidth = splashCtx.measureText('WILDCAT RUN CLUB').width;
        splashCtx.font = `800 ${subtitleFontPx}px system-ui, -apple-system, sans-serif`;
        const subtitleWidth = splashCtx.measureText('WOODLAND INTERMEDIATE').width;

        const gapAfterLogo = 12;
        const textBlockWidth = Math.max(titleWidth, subtitleWidth);
        const headerWidth = Math.min(w - 24, logoSize + gapAfterLogo + textBlockWidth);
        const centerX = w * 0.5;
        const centerY = h * 0.46;

        const headerLeftX = centerX - headerWidth * 0.5;
        const logoFinalCenterX = headerLeftX + logoSize * 0.5;
        const currentLogoX = centerX + (logoFinalCenterX - centerX) * slideEase;
        const currentLogoY = centerY;
        const currentScale = (0.45 + burstEase * 0.61) * (1 - slideEase * 0.06);

        splashCtx.save();
        splashCtx.globalAlpha = Math.min(1, burstRaw * 2.2);

        if (t > 0.08 && t < 1.55) {
          const ringT = Math.min(1, (t - 0.08) / 1.25);
          const ringRadius = logoSize * 0.52 + ringT * 42;
          const ringAlpha = (1 - ringT) * 0.35;
          splashCtx.save();
          splashCtx.strokeStyle = `rgba(52, 211, 153, ${ringAlpha.toFixed(3)})`;
          splashCtx.lineWidth = 2.5;
          splashCtx.beginPath();
          splashCtx.arc(currentLogoX, currentLogoY, ringRadius, 0, Math.PI * 2);
          splashCtx.stroke();
          splashCtx.restore();
        }

        if (slideEase > 0.02) {
          const textAlpha = Math.min(1, Math.max(0, (slideEase - 0.05) / 0.95));
          const logoHalfRendered = (logoSize * currentScale) * 0.5;
          const textClipLeft = currentLogoX + logoHalfRendered + 4;
          const textTargetX = currentLogoX + logoHalfRendered + gapAfterLogo;
          const revealOffset = (1 - slideEase) * 44;

          const titleY = centerY - 11;
          const subtitleY = centerY + 8;
          const accentBarY = centerY + 18;

          splashCtx.save();
          splashCtx.globalAlpha = textAlpha;
          splashCtx.beginPath();
          splashCtx.rect(textClipLeft, centerY - logoSize * 0.85, Math.max(0, w - textClipLeft - 8), logoSize * 1.7);
          splashCtx.clip();

          splashCtx.fillStyle = '#ffffff';
          splashCtx.font = `900 ${titleFontPx}px system-ui, -apple-system, sans-serif`;
          splashCtx.textAlign = 'left';
          splashCtx.textBaseline = 'middle';
          splashCtx.fillText('WILDCAT RUN CLUB', textTargetX + revealOffset, titleY);

          splashCtx.fillStyle = '#34d399';
          splashCtx.font = `800 ${subtitleFontPx}px system-ui, -apple-system, sans-serif`;
          splashCtx.textAlign = 'left';
          splashCtx.textBaseline = 'middle';
          splashCtx.fillText('WOODLAND INTERMEDIATE', textTargetX + revealOffset, subtitleY);

          if (slideEase > 0.45) {
            const barAlpha = Math.min(1, (slideEase - 0.45) / 0.55);
            const barW = Math.min(textBlockWidth, textBlockWidth * ((slideEase - 0.45) / 0.55));
            const barGrad = splashCtx.createLinearGradient(textTargetX + revealOffset, 0, textTargetX + revealOffset + textBlockWidth, 0);
            barGrad.addColorStop(0, `rgba(52, 211, 153, ${(0.85 * barAlpha).toFixed(2)})`);
            barGrad.addColorStop(0.75, `rgba(251, 191, 36, ${(0.75 * barAlpha).toFixed(2)})`);
            barGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
            splashCtx.fillStyle = barGrad;
            splashCtx.fillRect(textTargetX + revealOffset, accentBarY, barW, 2.5);
          }
          splashCtx.restore();
        }

        splashCtx.save();
        splashCtx.translate(currentLogoX, currentLogoY);
        splashCtx.scale(currentScale, currentScale);

        const boxRadius = 16;
        const boxGrad = splashCtx.createLinearGradient(-logoSize * 0.5, -logoSize * 0.5, logoSize * 0.5, logoSize * 0.5);
        boxGrad.addColorStop(0, '#0E6B38');
        boxGrad.addColorStop(1, '#084523');

        splashCtx.shadowColor = 'rgba(74, 222, 128, 0.55)';
        splashCtx.shadowBlur = 22;
        splashCtx.fillStyle = boxGrad;
        splashCtx.strokeStyle = 'rgba(110, 231, 183, 0.78)';
        splashCtx.lineWidth = 2.5;
        splashCtx.beginPath();
        splashCtx.roundRect(-logoSize * 0.5, -logoSize * 0.5, logoSize, logoSize, boxRadius);
        splashCtx.fill();
        splashCtx.stroke();
        splashCtx.shadowBlur = 0;

        splashCtx.beginPath();
        splashCtx.roundRect(-logoSize * 0.5 + 2, -logoSize * 0.5 + 2, logoSize - 4, logoSize - 4, Math.max(8, boxRadius - 2));
        splashCtx.clip();

        const artBoxSize = logoSize * 0.78;
        const artScale = Math.min(artBoxSize / 120, artBoxSize / 100);
        const artOffsetX = -(120 * artScale) * 0.5;
        const artOffsetY = -(100 * artScale) * 0.5;

        splashCtx.save();
        splashCtx.translate(artOffsetX, artOffsetY);
        splashCtx.scale(artScale, artScale);

        splashCtx.fillStyle = '#ffffff';
        splashCtx.strokeStyle = '#052e16';
        splashCtx.lineWidth = 3.5;
        splashCtx.lineJoin = 'round';
        splashCtx.beginPath();
        splashCtx.moveTo(8, 16);
        splashCtx.lineTo(31, 16);
        splashCtx.lineTo(41, 64);
        splashCtx.lineTo(51, 26);
        splashCtx.lineTo(69, 26);
        splashCtx.lineTo(79, 64);
        splashCtx.lineTo(89, 16);
        splashCtx.lineTo(112, 16);
        splashCtx.lineTo(92, 88);
        splashCtx.lineTo(68, 88);
        splashCtx.lineTo(60, 56);
        splashCtx.lineTo(52, 88);
        splashCtx.lineTo(28, 88);
        splashCtx.closePath();
        splashCtx.fill();
        splashCtx.stroke();

        splashCtx.save();
        splashCtx.translate(74, 54);
        splashCtx.scale(0.84, 0.84);
        splashCtx.fillStyle = '#0E6B38';
        splashCtx.strokeStyle = '#ffffff';
        splashCtx.lineWidth = 2.5;
        splashCtx.beginPath();
        splashCtx.ellipse(20, 24, 11, 9, 0, 0, Math.PI * 2);
        splashCtx.fill();
        splashCtx.stroke();

        [[8, 11], [16, 6], [25, 6], [33, 11]].forEach(([px, py]) => {
          splashCtx.beginPath();
          splashCtx.arc(px, py, 4.5, 0, Math.PI * 2);
          splashCtx.fill();
          splashCtx.stroke();
        });
        splashCtx.restore();
        splashCtx.restore();

        splashCtx.restore();
        splashCtx.restore();
      }

      function step(now) {
        if (finished) return;
        const dt = Math.min(0.05, (now - prevMs) / 1000);
        prevMs = now;
        const t = (now - startMs) / 1000;

        try {
          drawBackdrop(window.innerWidth, window.innerHeight, t, dt);
          drawBanner(window.innerWidth, window.innerHeight, t);
        } catch (err) {
          dismissSplash();
          return;
        }

        rafId = requestAnimationFrame(step);
      }

      seedPulses();
      sizeCanvas();
      window.addEventListener('resize', sizeCanvas);
      rafId = requestAnimationFrame(step);
      fadeTimeoutId = setTimeout(dismissSplash, 1750);
    }
  </script>
</body>
</html>