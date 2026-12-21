/**
 * Router
 * Client-side SPA Router using the History API (pushState & popstate) on HTTP(S),
 * with automatic fallback to hash routing when opened directly via file:// protocol.
 *
 * Supported routes:
 *   /home      -> Home (Meals & Recipes)
 *   /meal/:id  -> Meal Details
 *   /scanner   -> Product Scanner
 *   /foodlog   -> Food Log
 */
export class Router {
  static ROUTE_DEFINITIONS = [
    { name: 'home', pattern: /^\/home\/?$/i },
    { name: 'meal', pattern: /^\/meal\/([^/]+)\/?$/i, paramNames: ['id'] },
    { name: 'scanner', pattern: /^\/scanner\/?$/i },
    { name: 'foodlog', pattern: /^\/foodlog\/?$/i },
  ];

  /**
   * @param {(route: { name: string, path: string, params: Object }) => void} onRouteChange
   */
  constructor(onRouteChange) {
    this.onRouteChange = onRouteChange;
    this.useHash = window.location.protocol === 'file:';
    this.currentRoute = null;

    this.boundPopState = () => this.#handlePopState();
    this.boundHashChange = () => this.#handleHashChange();
  }

  /**
   * Start listening to browser Back/Forward events and dispatch the initial route
   */
  start() {
    if (this.useHash) {
      window.addEventListener('hashchange', this.boundHashChange);
    } else {
      window.addEventListener('popstate', this.boundPopState);
    }

    const initialPath = this.getCurrentPath();
    const matched = this.match(initialPath);

    if (!matched) {
      this.navigate('/home', { replace: true });
      return;
    }

    // Ensure root '/' or '/index.html' resolves cleanly to '/home' in address bar
    if (initialPath !== matched.path) {
      this.navigate(matched.path, { replace: true });
      return;
    }

    this.#dispatch(matched);
  }

  /**
   * Stop listening to navigation events
   */
  destroy() {
    window.removeEventListener('popstate', this.boundPopState);
    window.removeEventListener('hashchange', this.boundHashChange);
  }

  /**
   * Read the active logical path from either History pathname or Hash
   */
  getCurrentPath() {
    if (this.useHash) {
      const hash = window.location.hash.replace(/^#/, '');
      return this.#normalizePath(hash || '/home');
    }

    // Support direct hash links even on HTTP (e.g., /#/foodlog)
    if (window.location.hash && window.location.hash.startsWith('#/')) {
      return this.#normalizePath(window.location.hash.slice(1));
    }

    return this.#normalizePath(window.location.pathname);
  }

  #normalizePath(raw) {
    if (!raw || raw === '/' || /^\/index\.html$/i.test(raw)) {
      return '/home';
    }
    const clean = raw.startsWith('/') ? raw : `/${raw}`;
    return clean.length > 1 ? clean.replace(/\/+$/, '') : clean;
  }

  /**
   * Match a logical path against route definitions
   * @param {string} rawPath
   */
  match(rawPath) {
    const path = this.#normalizePath(rawPath);

    for (const def of Router.ROUTE_DEFINITIONS) {
      const m = path.match(def.pattern);
      if (m) {
        const params = {};
        if (def.paramNames) {
          def.paramNames.forEach((key, idx) => {
            params[key] = decodeURIComponent(m[idx + 1] || '');
          });
        }
        return {
          name: def.name,
          path,
          params,
        };
      }
    }

    return null;
  }

  /**
   * Navigate programmatically to a route
   * @param {string} targetPath - e.g. '/home', '/meal/52772', '/scanner', '/foodlog'
   * @param {{ replace?: boolean }} options
   */
  navigate(targetPath, { replace = false } = {}) {
    const matched = this.match(targetPath) || { name: 'home', path: '/home', params: {} };

    if (this.useHash) {
      const nextHash = `#${matched.path}`;
      if (window.location.hash === nextHash) {
        this.#dispatch(matched);
      } else if (replace) {
        window.location.replace(nextHash);
      } else {
        window.location.hash = nextHash;
      }
      return;
    }

    const currentFull = `${window.location.pathname}${window.location.hash}`;
    if (currentFull !== matched.path) {
      if (replace) {
        window.history.replaceState({ path: matched.path }, '', matched.path);
      } else {
        window.history.pushState({ path: matched.path }, '', matched.path);
      }
    }

    this.#dispatch(matched);
  }

  /**
   * Navigate back if history exists, otherwise go to /home
   */
  back() {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      this.navigate('/home');
    }
  }

  #handlePopState() {
    const path = this.getCurrentPath();
    const matched = this.match(path) || { name: 'home', path: '/home', params: {} };
    this.#dispatch(matched);
  }

  #handleHashChange() {
    const path = this.getCurrentPath();
    const matched = this.match(path) || { name: 'home', path: '/home', params: {} };
    this.#dispatch(matched);
  }

  #dispatch(route) {
    this.currentRoute = route;
    if (typeof this.onRouteChange === 'function') {
      this.onRouteChange(route);
    }
  }
}
