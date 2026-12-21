import { Meal } from '../models/Meal.js';
import { Product } from '../models/Product.js';
import { NutritionEstimator } from './NutritionEstimator.js';

/**
 * ApiService
 * Centralized, decoupled HTTP client for the NutriPlan API:
 *   Base URL: https://nutriplan-api.vercel.app/api
 * Handles caching, error normalization, and graceful fallbacks.
 */
export class ApiService {
  static BASE_URL = 'https://nutriplan-api.vercel.app/api';
  static USDA_KEY_STORAGE = 'nutriplan_usda_api_key';

  /**
   * Popular cuisines confirmed to have rich recipe coverage in NutriPlan API
   */
  static FEATURED_AREAS = [
    'Egyptian',
    'Italian',
    'British',
    'Chinese',
    'Turkish',
    'Spanish',
    'Thai',
    'Japanese',
    'Greek',
    'Mexican',
    'Moroccan',
    'Canadian',
    'Tunisian',
    'Portuguese',
    'Vietnamese',
    'Malaysian',
    'Dutch',
    'Irish',
    'Jamaican',
    'Polish',
    'Russian',
    'Filipino',
    'Croatian',
  ];

  constructor(baseUrl = ApiService.BASE_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.cache = new Map();
    this.mealCache = new Map();
    this.nutritionCache = new Map();
  }

  /**
   * Get stored optional USDA API key
   */
  getUsdaApiKey() {
    try {
      return localStorage.getItem(ApiService.USDA_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  }

  /**
   * Save or clear optional USDA API key
   */
  setUsdaApiKey(key) {
    try {
      const trimmed = String(key || '').trim();
      if (trimmed) {
        localStorage.setItem(ApiService.USDA_KEY_STORAGE, trimmed);
      } else {
        localStorage.removeItem(ApiService.USDA_KEY_STORAGE);
      }
      this.nutritionCache.clear();
    } catch {
      // Ignore storage errors
    }
  }

  /**
   * Core fetch wrapper with timeout and error handling
   */
  async #request(endpoint, options = {}, { useCache = true, timeoutMs = 15000 } = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const cacheKey = `${options.method || 'GET'}:${url}`;

    if (useCache && (!options.method || options.method === 'GET') && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });

      const text = await response.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = { raw: text };
      }

      if (!response.ok) {
        const msg =
          data?.error?.message ||
          (typeof data?.error === 'string' ? data.error : null) ||
          data?.message ||
          `Request failed with status ${response.status}`;
        const err = new Error(msg);
        err.status = response.status;
        err.payload = data;
        throw err;
      }

      if (useCache && (!options.method || options.method === 'GET')) {
        this.cache.set(cacheKey, data);
      }
      return data;
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error('Request timed out. Please check your internet connection and try again.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  // ==================== MEALS ENDPOINTS ====================

  /**
   * Fetch initial 25 meals for the Home Page
   * @param {number} limit
   * @returns {Promise<Meal[]>}
   */
  async getInitialMeals(limit = 25) {
    const data = await this.#request(`/meals/search?q=&page=1&limit=${limit}`);
    let rawMeals = Array.isArray(data?.results) ? data.results : [];

    // Fallback to random endpoint if search returned fewer than expected
    if (rawMeals.length === 0) {
      const randomData = await this.#request(`/meals/random?count=${limit}`, {}, { useCache: false });
      rawMeals = Array.isArray(randomData?.results) ? randomData.results : [];
    }

    return this.#hydrateMeals(rawMeals.slice(0, limit));
  }

  /**
   * Search meals by query
   * @param {string} query
   * @param {number} limit
   * @returns {Promise<Meal[]>}
   */
  async searchMeals(query, limit = 25) {
    const q = encodeURIComponent(String(query || '').trim());
    const data = await this.#request(`/meals/search?q=${q}&page=1&limit=${limit}`);
    const rawMeals = Array.isArray(data?.results) ? data.results : [];
    return this.#hydrateMeals(rawMeals);
  }

  /**
   * Filter meals by category and/or area
   * Note: NutriPlan /meals/filter accepts one primary filter at a time reliably;
   * if both are passed, we filter the category results by area client-side.
   * @param {{ category?: string, area?: string, limit?: number }} params
   * @returns {Promise<Meal[]>}
   */
  async filterMeals({ category = '', area = '', limit = 25 } = {}) {
    const params = new URLSearchParams();
    if (category) {
      params.set('category', category);
    } else if (area) {
      params.set('area', area);
    }
    params.set('page', '1');
    params.set('limit', String(limit));

    if (!category && !area) {
      return this.getInitialMeals(limit);
    }

    const data = await this.#request(`/meals/filter?${params.toString()}`);
    let meals = this.#hydrateMeals(Array.isArray(data?.results) ? data.results : []);

    if (category && area) {
      const areaLower = area.toLowerCase();
      meals = meals.filter((m) => (m.area || '').toLowerCase() === areaLower);
    }

    return meals;
  }

  /**
   * Get full details for a single meal by ID
   * @param {string} id
   * @returns {Promise<Meal|null>}
   */
  async getMealById(id) {
    const key = String(id).trim();
    if (!key) return null;

    if (this.mealCache.has(key)) {
      const cached = this.mealCache.get(key);
      if (cached.ingredients.length > 0 && cached.instructions.length > 0) {
        return cached;
      }
    }

    const data = await this.#request(`/meals/${encodeURIComponent(key)}`);
    const raw = data?.result;
    if (!raw) return null;

    const meal = new Meal(raw);
    this.mealCache.set(meal.id, meal);
    return meal;
  }

  /**
   * Get all meal categories
   * @returns {Promise<Array<{id: string, name: string, thumbnail: string, description?: string}>>}
   */
  async getMealCategories() {
    const data = await this.#request('/meals/categories');
    return Array.isArray(data?.results) ? data.results : [];
  }

  /**
   * Get cuisine areas from API, prioritizing areas with active recipes
   * @returns {Promise<string[]>}
   */
  async getMealAreas() {
    const data = await this.#request('/meals/areas');
    const apiAreas = Array.isArray(data?.results)
      ? [...new Set(data.results.map((a) => a?.name).filter(Boolean))]
      : [];

    // Prioritize featured areas confirmed to return recipes, then append others
    const apiSet = new Set(apiAreas);
    const prioritized = ApiService.FEATURED_AREAS.filter((a) => apiSet.has(a));
    const remaining = apiAreas.filter((a) => !prioritized.includes(a));
    return [...prioritized, ...remaining];
  }

  #hydrateMeals(rawMeals) {
    return rawMeals.map((raw) => {
      const meal = new Meal(raw);
      if (meal.id) {
        this.mealCache.set(meal.id, meal);
      }
      return meal;
    });
  }

  // ==================== NUTRITION ENDPOINT ====================

  /**
   * Analyze meal nutrition via POST /nutrition/analyze if a USDA API key is configured,
   * automatically falling back to deterministic ingredient estimation on missing key or error.
   * @param {Meal} meal
   * @returns {Promise<Object>}
   */
  async getMealNutrition(meal) {
    if (!meal) return null;

    if (this.nutritionCache.has(meal.id)) {
      const cached = this.nutritionCache.get(meal.id);
      meal.nutrition = cached;
      return cached;
    }

    const apiKey = this.getUsdaApiKey();
    if (apiKey && meal.ingredientStrings.length > 0) {
      try {
        const res = await this.#request(
          '/nutrition/analyze',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-api-key': apiKey,
            },
            body: JSON.stringify({
              recipeName: meal.name,
              ingredients: meal.ingredientStrings,
            }),
          },
          { useCache: false, timeoutMs: 12000 }
        );

        if (res?.success && res?.data?.perServing) {
          meal.setUsdaNutrition(res.data);
          this.nutritionCache.set(meal.id, meal.nutrition);
          return meal.nutrition;
        }
      } catch (err) {
        console.warn('USDA /nutrition/analyze unavailable, falling back to estimator:', err.message);
      }
    }

    const estimated = NutritionEstimator.estimateForMeal(meal);
    meal.nutrition = estimated;
    this.nutritionCache.set(meal.id, estimated);
    return estimated;
  }

  // ==================== PRODUCTS ENDPOINTS ====================

  /**
   * Search packaged products by name
   * @param {string} query
   * @param {number} limit
   * @returns {Promise<{ products: Product[], total: number }>}
   */
  async searchProducts(query, limit = 24) {
    const q = String(query || '').trim();
    if (!q) return { products: [], total: 0 };

    const data = await this.#request(`/products/search?q=${encodeURIComponent(q)}&page=1&limit=${limit}`);
    const results = Array.isArray(data?.results) ? data.results : [];
    const products = results.map((p) => new Product(p));
    const total = data?.pagination?.total ?? data?.count ?? products.length;
    return { products, total };
  }

  /**
   * Lookup a single packaged product by barcode (EAN/UPC)
   * @param {string} barcode
   * @returns {Promise<Product|null>}
   */
  async getProductByBarcode(barcode) {
    const code = String(barcode || '').replace(/\s+/g, '').trim();
    if (!code) return null;

    try {
      const data = await this.#request(`/products/barcode/${encodeURIComponent(code)}`);
      if (!data?.result) return null;
      return new Product(data.result);
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  }

  /**
   * Get product categories
   * @returns {Promise<Array<{id: string, name: string}>>}
   */
  async getProductCategories(limit = 12) {
    try {
      const data = await this.#request(`/products/categories?page=1&limit=${limit}`);
      return Array.isArray(data?.results) ? data.results : [];
    } catch {
      return [];
    }
  }

  /**
   * Get products by category with automatic fallback to product search
   * if OpenFoodFacts category proxy returns a gateway error (e.g., 502).
   * @param {string} categoryId
   * @param {string} displayName
   * @param {number} limit
   * @returns {Promise<{ products: Product[], total: number }>}
   */
  async getProductsByCategory(categoryId, displayName = '', limit = 24) {
    try {
      const data = await this.#request(
        `/products/category/${encodeURIComponent(categoryId)}?page=1&limit=${limit}`
      );
      const results = Array.isArray(data?.results) ? data.results : [];
      if (results.length > 0) {
        const products = results.map((p) => new Product(p));
        return { products, total: data?.pagination?.total ?? products.length };
      }
    } catch (err) {
      console.warn(`Product category "${categoryId}" fallback to search:`, err.message);
    }

    return this.searchProducts(displayName || categoryId, limit);
  }
}
