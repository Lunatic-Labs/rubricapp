/**
 * Tracks the browser's native "install this app" prompt
 * (`beforeinstallprompt`), exposed as external state components can
 * subscribe to via React's `useSyncExternalStore`.
 *
 * Only Chromium-based browsers (Chrome, Edge, Android WebView, ...) fire
 * this event at all -- Safari (iOS and macOS) and Firefox have no
 * equivalent API, so canPromptInstall() simply never becomes true there.
 * Callers are expected to fall back to manual instructions in that case
 * (see getManualInstallPlatform()).
 *
 * The listeners below are attached once, at module load time, rather than
 * inside a component's useEffect -- some browsers fire beforeinstallprompt
 * before any component has mounted, and a listener only added once a
 * component renders could miss that already-fired event entirely. This
 * file is imported from src/index.tsx specifically so that happens as
 * early as possible, before React even renders.
 */

export interface BeforeInstallPromptEvent extends Event {
    readonly platforms: string[];
    readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
    prompt(): Promise<void>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installedThisSession = false;
const listeners = new Set<() => void>();

function notify(): void {
    listeners.forEach((listener) => listener());
}

window.addEventListener('beforeinstallprompt', (event) => {
    // Stops the browser's own default install banner/UI so our own button
    // is the only prompt the user sees -- otherwise some browsers would
    // show both.
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notify();
});

window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedThisSession = true;
    notify();
});

// appinstalled isn't fully reliable across every browser -- it's had a
// history of inconsistent, sometimes delayed or missing, behavior. Rather
// than depend on it as the only way isRunningInstalled()'s result ever
// gets re-checked, this listens directly to the actual signal that
// function reads: the display-mode media query flipping, independent of
// whether appinstalled happened to fire alongside it.
window.matchMedia('(display-mode: standalone)').addEventListener('change', notify);

/**
 * True once the page is running as an installed app -- either this
 * session's `appinstalled` event already fired, or (covers the case where
 * it was installed in an earlier session, so appinstalled never fires
 * again) the page is currently being displayed in standalone mode.
 * `navigator.standalone` is iOS Safari's own non-standard equivalent of
 * the `display-mode` media query.
 */
export function isRunningInstalled(): boolean {
    if (installedThisSession) {
        return true;
    }
    const nav = navigator as Navigator & { standalone?: boolean };
    return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
}

export function canPromptInstall(): boolean {
    return deferredPrompt !== null;
}

// 'chromium' covers Chrome/Edge/other Chromium browsers when they don't
// currently have a captured beforeinstallprompt in hand -- either it
// hasn't fired yet, or it was already consumed by an earlier prompt/
// dismissal. That's not the same as "this browser can't install at all":
// these browsers have their own manual fallback (an install icon in the
// desktop address bar, or "Install app" in the mobile menu), so they get
// real guidance too, not a "this isn't supported" message.
// 'ios' covers any browser running on an iPhone/iPad (Safari, or a
// third-party browser's required-by-Apple WebKit build) -- they all share
// the same system Share-sheet "Add to Home Screen" mechanism, regardless
// of which app's toolbar the user actually tapped Share from.
// 'windows-firefox' is deliberately NOT version-gated. Firefox 143 added a
// taskbar-install feature on Windows, but parsing a version number out of
// a user agent string is fragile, and Mozilla's rollout here (version,
// channel, possible further restrictions) isn't something this code can
// verify with confidence. Detecting the platform honestly and hedging the
// instructions themselves ("look for this option; if it's not there, you
// don't have it yet") avoids asserting support or non-support we can't
// actually confirm either way.
// 'android-webview' is fundamentally different from the others: it's not
// "a different install path," it's "no install path is reachable from
// here at all." A WebView is a bare rendering surface an app embeds
// inside itself (e.g. an in-app browser opened from a link in another
// app) -- it has no address bar and no browser menu of its own, so
// there's no install icon or menu option to point anyone toward.
// 'macos-safari-old' is Mac Safari that fails the Sonoma+Safari-17 check
// below -- a distinct case from 'unsupported', since it's wrong to tell
// someone already running Safari to "try Safari" (the generic
// 'unsupported' message's advice). They get a message naming the actual
// macOS requirement and suggesting Chrome/Edge instead.
export type ManualInstallPlatform =
    | 'ios'
    | 'macos-safari'
    | 'macos-safari-old'
    | 'android-firefox'
    | 'windows-firefox'
    | 'android-webview'
    | 'chromium'
    | 'unsupported';

/**
 * Which platform-specific manual instructions to show when there's no
 * captured native prompt to use directly. Most browsers checked here do
 * have a real manual path -- 'unsupported' is reserved for the ones that
 * genuinely don't (desktop Firefox chief among them, which dropped PWA
 * install support entirely).
 */
export function getManualInstallPlatform(): ManualInstallPlatform {
    const ua = navigator.userAgent;
    const isIOSDevice = /iphone|ipad|ipod/i.test(ua);
    const isMac = /macintosh/i.test(ua);
    // iPadOS Safari's default "desktop-class browsing" mode reports a plain
    // Mac user agent, with no "iPad" in it anywhere -- isIOSDevice alone
    // misses these entirely. maxTouchPoints is how you tell a real Mac
    // (no multi-touch screen, reports 0 or 1) apart from an iPad disguised
    // as one (still has a real touchscreen, reports a high value).
    const isDesktopModeIPad = isMac && navigator.maxTouchPoints > 1;
    const isAndroid = /android/i.test(ua);
    const isWindows = /windows/i.test(ua);
    // iOS's own Chrome/Firefox/Edge builds (CriOS/FxiOS/EdgiOS) are
    // required by Apple to run on Safari's WebKit engine underneath, with
    // none of their usual desktop/Android install mechanisms available --
    // excluded from the Chromium/Firefox checks below for that reason, but
    // NOT from "this is an iOS device" overall: every one of them still
    // has the same system Share-sheet "Add to Home Screen" option Safari
    // does, so they all get the same iOS instructions, not 'unsupported'.
    const isIOSBrowserBuild = /crios|fxios|edgios/i.test(ua);
    const isChromium = /chrome|chromium/i.test(ua) && !isIOSBrowserBuild;
    const isFirefox = /firefox/i.test(ua) && !isIOSBrowserBuild;
    const isSafari = /safari/i.test(ua) && !isChromium && !isIOSBrowserBuild;
    // Android WebView self-identifies with a "; wv)" token in its user
    // agent -- regular Chrome for Android never has this. Checked ahead of
    // isChromium below, since a WebView's UA otherwise contains "Chrome"
    // and would match that check first.
    const isAndroidWebView = isAndroid && /;\s*wv\)/i.test(ua);
    // Unlike Firefox's version rollout (deliberately not parsed -- see
    // 'windows-firefox' above), Safari's "Version/X" token is reliable:
    // Apple ties it tightly to macOS releases. But Safari 17 itself isn't
    // sufficient on its own -- Apple backports Safari updates to the
    // previous couple of macOS releases, so Safari 17 can run on Monterey
    // or Ventura too. "Add to Dock" specifically needs macOS Sonoma (14)
    // or later, so both the Safari version AND the macOS version (the
    // "Mac OS X 14_1"-style token, also reliable for real Mac hardware)
    // have to clear their own bar.
    const safariVersionMatch = ua.match(/version\/(\d+)/i);
    const safariVersion = safariVersionMatch?.[1] ? parseInt(safariVersionMatch[1], 10) : 0;
    const macosVersionMatch = ua.match(/mac os x (\d+)[_.]/i);
    const macosVersion = macosVersionMatch?.[1] ? parseInt(macosVersionMatch[1], 10) : 0;
    const supportsAddToDock = safariVersion >= 17 && macosVersion >= 14;

    if (isIOSDevice || isDesktopModeIPad) {
        return 'ios';
    }
    if (isMac && isSafari && supportsAddToDock) {
        return 'macos-safari';
    }
    if (isMac && isSafari) {
        return 'macos-safari-old';
    }
    if (isAndroidWebView) {
        return 'android-webview';
    }
    if (isAndroid && isFirefox) {
        return 'android-firefox';
    }
    if (isWindows && isFirefox) {
        return 'windows-firefox';
    }
    if (isChromium) {
        return 'chromium';
    }
    return 'unsupported';
}

/**
 * Triggers the browser's real install prompt. Only meaningful when
 * canPromptInstall() is true -- returns 'unavailable' otherwise, which
 * callers shouldn't normally hit if they're gating the button on
 * canPromptInstall() first.
 */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
    if (!deferredPrompt) {
        return 'unavailable';
    }
    const promptEvent = deferredPrompt;
    // The captured event can only be used once -- clear it immediately so
    // a second click can't try to re-prompt a now-consumed event.
    deferredPrompt = null;
    notify();

    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    return choice.outcome;
}

export function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function getCanPromptSnapshot(): boolean {
    return canPromptInstall();
}

export function getInstalledSnapshot(): boolean {
    return isRunningInstalled();
}
