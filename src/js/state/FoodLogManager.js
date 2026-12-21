/**
 * FoodLogManager
 * Manages daily nutrition intake entirely in localStorage (no backend required).
 * Supports Meals, Scanned Products, and Custom Entries with live totals,
 * daily target tracking, calorie-limit alerts, and 7-day history.
 */
export class FoodLogManager {
  static STORAGE_KEY = 'nutriplan_foodlog_v1';
  static TARGETS_KEY = 'nutriplan_targets_v1';

  static DEFAULT_TARGETS = {
    calories: 2000,
    protein: 50,
    carbs: 250,
    fat: 65,
  };

  constructor() {
    this.listeners = new Set();
    this.logsByDate = this.#loadLogs();
    this.targets = this.#loadTargets();
  }

  /**
   * Format a Date as local YYYY-MM-DD key
   * @param {Date} date
   */
  getDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  getTodayKey() {
    return this.getDateKey(new Date());
  }

  /**
   * Human-readable formatted date for today (e.g., "Monday, Dec 21")
   */
  getFormattedToday() {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  }

  #loadLogs() {
    try {
      const raw = localStorage.getItem(FoodLogManager.STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  #saveLogs() {
    try {
      localStorage.setItem(FoodLogManager.STORAGE_KEY, JSON.stringify(this.logsByDate));
    } catch (err) {
      console.error('Failed to persist food log to localStorage:', err);
    }
  }

  #loadTargets() {
    try {
      const raw = localStorage.getItem(FoodLogManager.TARGETS_KEY);
      if (!raw) return { ...FoodLogManager.DEFAULT_TARGETS };
      const parsed = JSON.parse(raw);
      return {
        calories: Number(parsed?.calories) || FoodLogManager.DEFAULT_TARGETS.calories,
        protein: Number(parsed?.protein) || FoodLogManager.DEFAULT_TARGETS.protein,
        carbs: Number(parsed?.carbs) || FoodLogManager.DEFAULT_TARGETS.carbs,
        fat: Number(parsed?.fat) || FoodLogManager.DEFAULT_TARGETS.fat,
      };
    } catch {
      return { ...FoodLogManager.DEFAULT_TARGETS };
    }
  }

  /**
   * Subscribe to state changes
   * @param {(summary: Object) => void} callback
   * @returns {() => void} unsubscribe
   */
  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  #notify() {
    const summary = this.getDailySummary();
    for (const cb of this.listeners) {
      try {
        cb(summary);
      } catch (err) {
        console.error('FoodLogManager listener error:', err);
      }
    }
  }

  /**
   * Get all logged items for a given date key (defaults to today)
   */
  getEntries(dateKey = this.getTodayKey()) {
    const list = this.logsByDate[dateKey];
    return Array.isArray(list) ? [...list] : [];
  }

  /**
   * Add a meal, product, or custom entry to today's log
   * @param {Object} entry
   */
  addEntry(entry) {
    const today = this.getTodayKey();
    if (!Array.isArray(this.logsByDate[today])) {
      this.logsByDate[today] = [];
    }

    const normalized = {
      id: entry.id || `entry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      refId: entry.refId || '',
      type: entry.type || 'custom', // 'meal' | 'product' | 'custom'
      name: String(entry.name || 'Food Item').trim(),
      subtitle: String(entry.subtitle || '').trim(),
      image: entry.image || '',
      servings: Number(entry.servings) || 1,
      calories: Math.max(0, Math.round(Number(entry.calories) || 0)),
      protein: Math.max(0, Math.round((Number(entry.protein) || 0) * 10) / 10),
      carbs: Math.max(0, Math.round((Number(entry.carbs) || 0) * 10) / 10),
      fat: Math.max(0, Math.round((Number(entry.fat) || 0) * 10) / 10),
      fiber: Math.max(0, Math.round((Number(entry.fiber) || 0) * 10) / 10),
      sugar: Math.max(0, Math.round((Number(entry.sugar) || 0) * 10) / 10),
      loggedAt: entry.loggedAt || new Date().toISOString(),
    };

    // Prepend newest item first
    this.logsByDate[today].unshift(normalized);
    this.#saveLogs();
    this.#notify();
    return normalized;
  }

  /**
   * Remove a single item by ID from today's log
   * @param {string} entryId
   * @returns {boolean}
   */
  removeEntry(entryId) {
    const today = this.getTodayKey();
    const current = this.logsByDate[today];
    if (!Array.isArray(current)) return false;

    const next = current.filter((item) => item.id !== entryId);
    if (next.length === current.length) return false;

    this.logsByDate[today] = next;
    this.#saveLogs();
    this.#notify();
    return true;
  }

  /**
   * Clear all items logged today
   */
  clearToday() {
    const today = this.getTodayKey();
    this.logsByDate[today] = [];
    this.#saveLogs();
    this.#notify();
  }

  /**
   * Calculate macro totals for a list of entries
   */
  calculateTotals(entries) {
    const totals = entries.reduce(
      (acc, item) => {
        acc.calories += Number(item.calories) || 0;
        acc.protein += Number(item.protein) || 0;
        acc.carbs += Number(item.carbs) || 0;
        acc.fat += Number(item.fat) || 0;
        acc.fiber += Number(item.fiber) || 0;
        acc.sugar += Number(item.sugar) || 0;
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0 }
    );

    return {
      calories: Math.round(totals.calories),
      protein: Math.round(totals.protein * 10) / 10,
      carbs: Math.round(totals.carbs * 10) / 10,
      fat: Math.round(totals.fat * 10) / 10,
      fiber: Math.round(totals.fiber * 10) / 10,
      sugar: Math.round(totals.sugar * 10) / 10,
    };
  }

  /**
   * Complete daily intake summary vs targets
   */
  getDailySummary(dateKey = this.getTodayKey()) {
    const entries = this.getEntries(dateKey);
    const totals = this.calculateTotals(entries);
    const targets = { ...this.targets };

    const pct = (val, target) => (target > 0 ? Math.round((val / target) * 100) : 0);

    const percentages = {
      calories: pct(totals.calories, targets.calories),
      protein: pct(totals.protein, targets.protein),
      carbs: pct(totals.carbs, targets.carbs),
      fat: pct(totals.fat, targets.fat),
    };

    const exceeded = {
      calories: totals.calories > targets.calories,
      protein: totals.protein > targets.protein,
      carbs: totals.carbs > targets.carbs,
      fat: totals.fat > targets.fat,
    };

    return {
      dateKey,
      entries,
      totals,
      targets,
      percentages,
      exceeded,
      remainingCalories: Math.max(0, targets.calories - totals.calories),
      overCalories: Math.max(0, totals.calories - targets.calories),
    };
  }

  /**
   * Build last 7 days dataset for the Weekly Overview Plotly chart
   */
  getWeeklyOverview() {
    const days = [];
    const now = new Date();

    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      const key = this.getDateKey(d);
      const entries = this.getEntries(key);
      const totals = this.calculateTotals(entries);
      const label =
        offset === 0
          ? 'Today'
          : d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });

      days.push({
        dateKey: key,
        label,
        calories: totals.calories,
        protein: totals.protein,
        carbs: totals.carbs,
        fat: totals.fat,
        itemCount: entries.length,
      });
    }

    return days;
  }
}
