/**
 * Startup fetch priority gate.
 * Order on refresh (authenticated): main content → Cart → Wishlist.
 * Guest flows never wait on these signals (localStorage only, no backend fetch).
 */

let contentReady = false;
let cartSettled = false;
const contentCallbacks = [];
const cartCallbacks = [];

const CONTENT_FALLBACK_MS = 2500;
const CART_FALLBACK_MS = 2500;

function flush(list) {
  list.splice(0).forEach((cb) => {
    try {
      cb();
    } catch {
      // Gate must never break startup if a listener throws.
    }
  });
}

export function signalContentReady() {
  if (contentReady) return;
  contentReady = true;
  flush(contentCallbacks);
}

export function onContentReady(cb, { timeoutMs = CONTENT_FALLBACK_MS } = {}) {
  if (contentReady) {
    cb();
    return () => {};
  }

  let done = false;
  const wrapper = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    const index = contentCallbacks.indexOf(wrapper);
    if (index >= 0) contentCallbacks.splice(index, 1);
    cb();
  };
  contentCallbacks.push(wrapper);
  const timer = setTimeout(wrapper, timeoutMs);

  return () => {
    done = true;
    clearTimeout(timer);
    const index = contentCallbacks.indexOf(wrapper);
    if (index >= 0) contentCallbacks.splice(index, 1);
  };
}

export function signalCartSettled() {
  if (cartSettled) return;
  cartSettled = true;
  flush(cartCallbacks);
}

export function onCartSettled(cb, { timeoutMs = CART_FALLBACK_MS } = {}) {
  if (cartSettled) {
    cb();
    return () => {};
  }

  let done = false;
  const wrapper = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    const index = cartCallbacks.indexOf(wrapper);
    if (index >= 0) cartCallbacks.splice(index, 1);
    cb();
  };
  cartCallbacks.push(wrapper);
  const timer = setTimeout(wrapper, timeoutMs);

  return () => {
    done = true;
    clearTimeout(timer);
    const index = cartCallbacks.indexOf(wrapper);
    if (index >= 0) cartCallbacks.splice(index, 1);
  };
}
