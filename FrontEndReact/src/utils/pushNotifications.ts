import Cookies from 'universal-cookie';
import { apiUrl } from '../App';
import { refreshAccessTokens } from '../refreshLock';

// Not routed through utility.ts's genericResourceGET/POST/DELETE -- those
// call component.setState() internally and are built for class components,
// which doesn't fit a standalone, reusable piece of logic like this. Same
// reasoning as Login.tsx/Logout.tsx/refreshLock.tsx using a direct fetch();
// this one still needs the Authorization header those raw-fetch call sites
// don't, since (unlike login) it's an authenticated resource.
//
// Still shares utility.ts's refresh-and-retry behavior for an expired access
// token (mirroring handleTokenErrorsAndRetry there), via the same refreshLock
// so a refresh already in flight from elsewhere is reused rather than firing
// a second one. isRetry guards against looping if the retried request fails
// the same way again.
//
// allowRefresh lets a caller opt out of that refresh-and-retry entirely.
// refreshAccessTokens() isn't tied to this call's AbortSignal, and it writes
// new tokens into cookies -- fine for a normal request, but wrong for a
// best-effort cleanup call (deletePushSubscriptionOnServer) that might be
// abandoned mid-flight: a refresh it triggered would keep running
// unsupervised and could overwrite a subsequent login's cookies with the
// outgoing account's tokens, or mint a token pair logout never told the
// server to revoke.
async function authedFetch(path: string, options: RequestInit = {}, isRetry = false, allowRefresh = true): Promise<Response> {
  const cookies = new Cookies();
  const accessToken: string = cookies.get('access_token');
  const user = cookies.get('user');
  const userId = user?.user_id;
  const hasQuery = path.indexOf('?') > -1;
  const url = `${apiUrl}${path}${userId != null ? `${hasQuery ? '&' : '?'}user_id=${userId}` : ''}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      // No-op outside ngrok's free tier; skips its anti-abuse interstitial
      // during real-device testing over a tunnel.
      'ngrok-skip-browser-warning': 'true',
      ...options.headers,
    },
  });

  if (response.status === 401 && !isRetry && allowRefresh) {
    let expired = false;
    try {
      const body = await response.clone().json();
      expired = body?.msg === 'Token has expired';
    } catch {
      // Not JSON; fall through and hand the caller the original response.
    }
    if (expired) {
      const refreshResult = await refreshAccessTokens();
      if (refreshResult !== undefined) {
        return authedFetch(path, options, true, allowRefresh);
      }
    }
  }

  return response;
}

async function fetchAndCheckSuccess(path: string, options?: RequestInit, allowRefresh = true): Promise<any> {
  const response = await authedFetch(path, options, false, allowRefresh);
  const result = await response.json();
  if (!result.success) {
    throw new Error(result.message ?? 'Request failed.');
  }
  return result;
}
    
// applicationServerKey must be a Uint8Array, but the VAPID public key comes
// from the backend as a base64url string -- this is the standard
// (MDN-documented) conversion between the two.
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isPushSupported(): boolean {
  // vite.config.ts's VitePWA devOptions.enabled is false, so `npm run dev`
  // never registers a service worker at all. Without this check, a fresh
  // browser profile in dev reports push as supported, then hangs forever
  // in getExistingPushSubscription()'s `navigator.serviceWorker.ready`
  // await, since no worker will ever become ready to resolve it.
  if (import.meta.env.DEV) return false;
  return 'serviceWorker' in navigator && 'PushManager' in window;
}

export async function getExistingPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

// A browser-level subscription (PushManager.getSubscription()) only proves
// *some* account subscribed this device -- not that it was the currently
// logged-in one. Without reconciling against the server, a previous
// account's subscription on a shared device would show the toggle as
// already "on" for whoever logs in next, while the server keeps sending
// that previous account's notifications to this browser and none addressed
// to the new one. If the endpoint isn't recorded as this user's, it's
// detached here so it stops looking like this account's subscription.
//
// A failed lookup (network error, non-2xx, malformed body) is not evidence
// either way -- it's answered neither "yes" nor "no" -- so fetchAndCheckSuccess
// throws in that case rather than falling through to unsubscribe(). Only an
// explicit `subscribed: false` from a successful lookup counts as "not
// yours." Callers (PushNotificationToggle.tsx) already surface a rejected
// promise here as an honest "could not check" error instead of guessing.
export async function getOwnPushSubscription(): Promise<PushSubscription | null> {
  const subscription = await getExistingPushSubscription();
  if (!subscription) return null;

  const result = await fetchAndCheckSuccess(`/push_subscription?endpoint=${encodeURIComponent(subscription.endpoint)}`);
  const subscribedToThisAccount = Boolean(result?.content?.push_subscription?.[0]?.subscribed);

  if (!subscribedToThisAccount) {
    await subscription.unsubscribe();
    return null;
  }

  return subscription;
}

export async function subscribeToPushNotifications(): Promise<void> {
  if (!isPushSupported()) {
    throw new Error('Push notifications are not supported in this browser.');
  }

  // Safari/iOS requires Notification.requestPermission() to be triggered
  // synchronously within the user's click, with no awaited work in
  // between. Requesting it first, before any network call, keeps that
  // chain intact. Browsers that already prompt from subscribe() itself
  // just resolve this immediately (already granted/denied) without a
  // second prompt.
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Notification permission was not granted.');
  }

  const keyResponse = await authedFetch('/vapid_public_key');
  const keyResult = await keyResponse.json();
  if (!keyResult.success) {
    throw new Error(keyResult.message ?? 'Could not fetch the VAPID public key.');
  }
  const publicKey: string = keyResult.content.vapid_public_key[0].public_key;

  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    // Cast needed because @types/node's ambient Uint8Array<ArrayBufferLike>
    // override shadows the DOM lib's plain Uint8Array that BufferSource
    // expects -- this is a lib-typing mismatch, not a runtime concern.
    applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
  });

  const subscriptionJson = subscription.toJSON();
  // The whole save-and-parse step is inside this try, not just the
  // `!result.success` check below -- a network failure or a non-JSON
  // response (e.g. a 500 HTML error page) would otherwise skip rollback
  // entirely, leaving the browser subscribed with nothing saved server-side.
  try {
    await fetchAndCheckSuccess('/push_subscription', {
      method: 'POST',
      body: JSON.stringify({
        endpoint: subscriptionJson.endpoint,
        keys: subscriptionJson.keys,
      }),
    });
  } catch (err) {
    // Roll back the browser-side subscription so it doesn't end up
    // subscribed locally with nothing recorded server-side to receive it.
    await subscription.unsubscribe();
    throw err instanceof Error ? err : new Error('Could not save the push subscription.');
  }
}

export async function unsubscribeFromPushNotifications(): Promise<void> {
  const subscription = await getExistingPushSubscription();
  if (!subscription) return;

  const endpoint = subscription.endpoint;

  // Server first, browser second -- the mirror image of subscribe()'s own
  // rollback above. If the DELETE fails, leave the browser subscription
  // alone rather than unsubscribing locally while the server still thinks
  // it's active; a failed call here throws (via fetchAndCheckSuccess) and
  // the browser-side unsubscribe below is never reached.
  await fetchAndCheckSuccess('/push_subscription', {
    method: 'DELETE',
    body: JSON.stringify({ endpoint }),
  });

  await subscription.unsubscribe();
}

// Logout-specific counterpart to the DELETE call inside
// unsubscribeFromPushNotifications() above. That function's server-first
// ordering is correct for an explicit, single toggle action, but logout
// needs the server attempt and the local unsubscribe decoupled (see
// Logout.tsx) and needs a way to actually stop a stalled request rather
// than leave it running unsupervised against cookies that may have since
// changed (a new login on the same device). `signal` lets the caller abort
// it once it gives up waiting.
//
// allowRefresh is disabled: a refresh triggered here isn't covered by
// `signal` (it's a separate request authedFetch fires on its own) and
// writes new tokens into cookies, so a refresh still running after logout
// gives up could overwrite a subsequent login's cookies with the outgoing
// account's tokens, or mint a pair logout never told the server to revoke.
// This call is best-effort cleanup -- if the token happens to be expired
// right now, letting it just fail is the safe outcome.
export async function deletePushSubscriptionOnServer(endpoint: string, signal: AbortSignal): Promise<void> {
  await fetchAndCheckSuccess('/push_subscription', {
    method: 'DELETE',
    body: JSON.stringify({ endpoint }),
    signal,
  }, false);
}
