import { NutritionEstimator } from '../services/NutritionEstimator.js';

/**
 * Meal Model
 * Normalizes meal/recipe payloads from the NutriPlan API and provides
 * convenient helpers for rendering and logging.
 */
export class Meal {
  /**
   * @param {Object} data - Raw meal object from NutriPlan API
   */
  constructor(data = {}) {
    this.id = String(data.id ?? data.idMeal ?? '');
    this.name = data.name ?? data.strMeal ?? 'Untitled Meal';
    this.category = data.category ?? data.strCategory ?? 'General';
    this.area = data.area ?? data.strArea ?? 'International';
    this.thumbnail = data.thumbnail ?? data.strMealThumb ?? '';
    this.youtube = data.youtube ?? data.strYoutube ?? '';
    this.source = data.source ?? data.strSource ?? '';
    this.tags = Array.isArray(data.tags)
      ? data.tags.filter(Boolean)
      : typeof data.strTags === 'string' && data.strTags.trim()
        ? data.strTags.split(',').map((t) => t.trim()).filter(Boolean)
        : [];
    this.instructions = this.#normalizeInstructions(data.instructions ?? data.strInstructions);
    this.ingredients = this.#normalizeIngredients(data);
    this.nutrition = data.nutrition || null;
  }

  #normalizeInstructions(raw) {
    if (Array.isArray(raw)) {
      return raw
        .map((step) => String(step).replace(/^\s*(?:step\s*\d+[:.\-]?|\d+[.)])\s*/i, '').trim())
        .filter((step) => step.length > 0);
    }
    if (typeof raw === 'string' && raw.trim()) {
      return raw
        .split(/\r?\n+/)
        .map((step) => step.replace(/^\s*(?:step\s*\d+[:.\-]?|\d+[.)])\s*/i, '').trim())
        .filter((step) => step.length > 0);
    }
    return [];
  }

  #normalizeIngredients(data) {
    if (Array.isArray(data.ingredients)) {
      return data.ingredients
        .filter((item) => item && item.ingredient && String(item.ingredient).trim())
        .map((item) => ({
          ingredient: String(item.ingredient).trim(),
          measure: String(item.measure ?? '').trim(),
        }));
    }

    // Fallback for raw TheMealDB shape (strIngredient1..20)
    const list = [];
    for (let i = 1; i <= 20; i++) {
      const ing = data[`strIngredient${i}`];
      const meas = data[`strMeasure${i}`];
      if (ing && String(ing).trim()) {
        list.push({
          ingredient: String(ing).trim(),
          measure: String(meas ?? '').trim(),
        });
      }
    }
    return list;
  }

  /**
   * Short description preview for recipe cards
   */
  get shortDescription() {
    if (this.instructions.length > 0) {
      return this.instructions[0];
    }
    if (this.ingredients.length > 0) {
      const preview = this.ingredients.slice(0, 4).map((i) => i.ingredient).join(', ');
      return `Made with ${preview}${this.ingredients.length > 4 ? ' and more' : ''}.`;
    }
    return 'Delicious and nutritious recipe to try!';
  }

  /**
   * Estimated preparation time in minutes based on step & ingredient count
   */
  get estimatedPrepMinutes() {
    const base = 15 + this.instructions.length * 4 + Math.min(this.ingredients.length, 12);
    return Math.min(90, Math.max(20, Math.round(base / 5) * 5));
  }

  /**
   * Extract YouTube video ID from standard watch/short/embed URLs
   */
  get youtubeVideoId() {
    if (!this.youtube || typeof this.youtube !== 'string') return null;
    const patterns = [
      /[?&]v=([a-zA-Z0-9_-]{11})/,
      /youtu\.be\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    ];
    for (const regex of patterns) {
      const match = this.youtube.match(regex);
      if (match) return match[1];
    }
    return null;
  }

  /**
   * Safe embed URL for YouTube iframe
   */
  get youtubeEmbedUrl() {
    const videoId = this.youtubeVideoId;
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  }

  /**
   * Format ingredients as strings for POST /api/nutrition/analyze
   */
  get ingredientStrings() {
    return this.ingredients.map((item) =>
      `${item.measure ? item.measure + ' ' : ''}${item.ingredient}`.trim()
    );
  }

  /**
   * Ensure nutrition object is populated (using existing USDA result or deterministic estimate)
   */
  getNutrition() {
    if (!this.nutrition) {
      this.nutrition = NutritionEstimator.estimateForMeal(this);
    }
    return this.nutrition;
  }

  /**
   * Set nutrition from USDA /nutrition/analyze API response
   * @param {Object} apiData
   */
  setUsdaNutrition(apiData) {
    if (!apiData || !apiData.perServing) return;
    const baseEstimate = NutritionEstimator.estimateForMeal(this);
    this.nutrition = {
      source: 'usda',
      recipeName: apiData.recipeName || this.name,
      servings: apiData.servings || 4,
      totalWeight: apiData.totalWeight || baseEstimate.totalWeight,
      totals: apiData.totals || baseEstimate.totals,
      perServing: apiData.perServing,
      vitamins: baseEstimate.vitamins,
      analyzedIngredients: apiData.ingredients || [],
    };
  }

  /**
   * Convert this meal (for N servings) into a standardized Food Log entry
   * @param {number} servingsCount
   */
  toLogEntry(servingsCount = 1) {
    const nutrition = this.getNutrition();
    const ps = nutrition.perServing;
    const multiplier = Math.max(0.5, Number(servingsCount) || 1);

    return {
      id: `meal-${this.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      refId: this.id,
      type: 'meal',
      name: this.name,
      subtitle: `${this.category}${this.area ? ' • ' + this.area : ''} (${multiplier} ${multiplier === 1 ? 'serving' : 'servings'})`,
      image: this.thumbnail,
      servings: multiplier,
      calories: Math.round((ps.calories || 0) * multiplier),
      protein: Math.round((ps.protein || 0) * multiplier * 10) / 10,
      carbs: Math.round((ps.carbs || 0) * multiplier * 10) / 10,
      fat: Math.round((ps.fat || 0) * multiplier * 10) / 10,
      fiber: Math.round((ps.fiber || 0) * multiplier * 10) / 10,
      sugar: Math.round((ps.sugar || 0) * multiplier * 10) / 10,
      loggedAt: new Date().toISOString(),
    };
  }
}
