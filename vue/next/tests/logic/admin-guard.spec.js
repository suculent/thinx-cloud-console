// Admin guard proof through the REAL router.js (STATE-02, TEST-02; 04-RESEARCH V6, T-04-10).
// The guard is a UX gate (the API enforces admin on every /api/v2/admin route), but it must fail
// closed: a profile that is still the `{}` sentinel is fetched first, and only a loaded
// `admin === true` passes. The router and pinia are module singletons, so each scenario resets the
// module registry, stubs the globals createWebHashHistory() reads at load, and imports them fresh.
// Fixtures are synthetic; nothing here logs a token, key or owner id.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, markRaw } from 'vue';
import { freshPinia } from './helpers/pinia.js';
import { reply } from './helpers/fake-fetch.js';

function stubBrowserGlobals() {
  const loc = { host: 'localhost', pathname: '/', search: '', hash: '', href: 'http://localhost/', origin: 'http://localhost' };
  const hist = { state: null, pushState() {}, replaceState() {}, go() {}, back() {}, forward() {} };
  vi.stubGlobal('location', loc);
  vi.stubGlobal('history', hist);
  vi.stubGlobal('window', { location: loc, history: hist, addEventListener() {}, removeEventListener() {}, scrollX: 0, scrollY: 0 });
  vi.stubGlobal('document', { querySelector() { return null; }, cookie: '', addEventListener() {}, removeEventListener() {} });
}

// A recording $get: every path requested lands in getCalls, the answer comes from `answer`.
function recordingApi(answer) {
  const api = {
    getCalls: [],
    async $get(path) {
      api.getCalls.push(path);
      return answer(path);
    },
  };
  return api;
}

const NETWORK_FAILURE = () => ({ success: false, networkError: true });

// Loads the real router over a fresh pinia whose $api is `api`, with a token so hydrate is skipped.
async function realRouter(api, profile) {
  vi.resetModules();
  stubBrowserGlobals();
  const { pinia } = await import('../../src/pinia.js');
  pinia.use(({ store }) => {
    store.$api = markRaw(api);
  });
  // REQUIRED: without an installed app the plugin never runs, $api is undefined, and the guard's
  // try/catch swallows the TypeError, so the redirect would pass while proving nothing (Pitfall 2).
  createApp({}).use(pinia);
  const { useAuthStore } = await import('../../src/stores/auth.js');
  const { useProfileStore } = await import('../../src/stores/profile.js');
  useAuthStore(pinia).accessToken = 'synthetic-token';
  if (profile !== undefined) useProfileStore(pinia).profile = profile;
  const { default: router } = await import('../../src/router.js');
  return { router, pinia, useProfileStore };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('admin guard: fails closed on the {} sentinel', () => {
  it('redirects to the dashboard when the profile cannot be loaded, and the sentinel really fetched /profile', async () => {
    const api = recordingApi(NETWORK_FAILURE);
    const { router } = await realRouter(api);
    await router.push('/app/admin/users');
    expect(router.currentRoute.value.path).toBe('/app/dashboard');
    // Load-bearing: proves the redirect came from a failed fetch, not a swallowed TypeError.
    expect(api.getCalls).toEqual(['/profile']);
  });

  it('redirects when $get itself rejects (still fails closed, /profile still requested)', async () => {
    const api = recordingApi(() => {
      throw new TypeError('Failed to fetch');
    });
    const { router } = await realRouter(api);
    await router.push('/app/admin/users');
    expect(router.currentRoute.value.path).toBe('/app/dashboard');
    expect(api.getCalls).toEqual(['/profile']);
  });

  it('redirects when the fetched profile is not an admin', async () => {
    const api = recordingApi(() => ({ success: true, response: { admin: false } }));
    const { router } = await realRouter(api);
    await router.push('/app/admin/users');
    expect(router.currentRoute.value.path).toBe('/app/dashboard');
    expect(api.getCalls).toEqual(['/profile']);
  });

  it('lets the fetched admin through', async () => {
    const api = recordingApi(() => ({ success: true, response: { admin: true } }));
    const { router } = await realRouter(api);
    await router.push('/app/admin/users');
    expect(router.currentRoute.value.path).toBe('/app/admin/users');
    expect(api.getCalls).toEqual(['/profile']);
  });

  it('redirects on a refused reply with no profile (the store stays {})', async () => {
    const api = recordingApi(() => ({ success: false }));
    const { router, pinia, useProfileStore } = await realRouter(api);
    await router.push('/app/admin/users');
    expect(router.currentRoute.value.path).toBe('/app/dashboard');
    expect(api.getCalls).toEqual(['/profile']);
    expect(useProfileStore(pinia).profile).toEqual({});
  });
});

describe('admin guard: a loaded profile is decided with zero fetches', () => {
  it('passes a loaded admin', async () => {
    const api = recordingApi(NETWORK_FAILURE);
    const { router } = await realRouter(api, { admin: true });
    await router.push('/app/admin/users');
    expect(router.currentRoute.value.path).toBe('/app/admin/users');
    expect(api.getCalls).toEqual([]);
  });

  // Only strict `admin === true` passes: false, the string 'true', 1, an object and a missing flag
  // on an otherwise loaded profile all redirect without a request.
  it.each([
    ['false', { admin: false }],
    ["the string 'true'", { admin: 'true' }],
    ['the number 1', { admin: 1 }],
    ['an object', { admin: {} }],
    ['a missing flag', { owner: 'synthetic-owner' }],
  ])('redirects a loaded non-admin (%s)', async (_label, profile) => {
    const api = recordingApi(NETWORK_FAILURE);
    const { router } = await realRouter(api, profile);
    await router.push('/app/admin/users');
    expect(router.currentRoute.value.path).toBe('/app/dashboard');
    expect(api.getCalls).toEqual([]);
  });

  it('does not consult the profile at all for a non-admin route', async () => {
    const api = recordingApi(NETWORK_FAILURE);
    const { router } = await realRouter(api);
    await router.push('/app/devices');
    expect(router.currentRoute.value.path).toBe('/app/devices');
    expect(api.getCalls).toEqual([]);
  });
});

describe('identity switch resets the profile to {}', () => {
  const LOADED = { owner: 'synthetic-owner', admin: true };

  async function authOverStubbedLogout() {
    vi.stubGlobal('fetch', reply(200, {}));
    const api = { composePath: (p) => p, setAccessToken() {}, setRefreshToken() {} };
    freshPinia(api);
    const { useAuthStore } = await import('../../src/stores/auth.js');
    const { useProfileStore } = await import('../../src/stores/profile.js');
    const auth = useAuthStore();
    const profile = useProfileStore();
    profile.saveProfile({ ...LOADED });
    return { auth, profile };
  }

  it('logout resets the profile to {}', async () => {
    const { auth, profile } = await authOverStubbedLogout();
    await auth.logout();
    expect(profile.profile).toEqual({});
  });

  it('clearSession alone leaves the profile untouched (the expiry path silently re-hydrates the same account)', async () => {
    const { auth, profile } = await authOverStubbedLogout();
    auth.clearSession();
    expect(profile.profile).toEqual(LOADED);
  });
});
