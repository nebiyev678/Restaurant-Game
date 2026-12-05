import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {ErrorBoundary} from './components/StartupError';
import {IS_NATIVE_APP} from './platform';
import './index.css';

if (IS_NATIVE_APP) {
  // The Android app ships every file inside the app, so the website's offline cache isn't needed there.
  // Worse, after a Play Store update it would serve the previous version first and then reload the game
  // mid-play. Remove one left behind by older test builds.
  navigator.serviceWorker
    ?.getRegistrations()
    .then((regs) => regs.forEach((r) => r.unregister()))
    .catch(() => {});
  if (typeof caches !== 'undefined') {
    caches
      .keys()
      .then((keys) => keys.forEach((k) => caches.delete(k)))
      .catch(() => {});
  }
} else {
  registerSW({immediate: true});
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
