/**
 * Product Model
 * Normalizes packaged food product payloads from NutriPlan's OpenFoodFacts proxy.
 */
export class Product {
  static NUTRI_SCORE_META = {
    a: { label: 'A', bg: 'bg-green-500', softBg: 'bg-green-100', text: 'text-green-700', desc: 'Excellent nutritional quality' },
    b: { label: 'B', bg: 'bg-lime-500', softBg: 'bg-lime-100', text: 'text-lime-700', desc: 'Good nutritional quality' },
    c: { label: 'C', bg: 'bg-yellow-500', softBg: 'bg-yellow-100', text: 'text-yellow-700', desc: 'Average nutritional quality' },
    d: { label: 'D', bg: 'bg-orange-500', softBg: 'bg-orange-100', text: 'text-orange-700', desc: 'Lower nutritional quality' },
    e: { label: 'E', bg: 'bg-red-500', softBg: 'bg-red-100', text: 'text-red-700', desc: 'Consume sparingly' },
  };

  static NOVA_META = {
    1: { bg: 'bg-green-500', label: 'Unprocessed or minimally processed' },
    2: { bg: 'bg-lime-500', label: 'Processed culinary ingredients' },
    3: { bg: 'bg-amber-500', label: 'Processed foods' },
    4: { bg: 'bg-red-500', label: 'Ultra-processed food & drink' },
  };

  /**
   * @param {Object} data - Raw product object from NutriPlan API
   */
  constructor(data = {}) {
    this.barcode = String(data.barcode ?? data.code ?? '').trim();
    this.name = String(data.name ?? data.product_name ?? 'Unknown Product').trim();
    this.brand = this.#cleanBrand(data.brand ?? data.brands ?? 'Packaged Product');
    this.image = data.image ?? data.image_url ?? '';
    this.quantity = data.quantity ?? '100g';
    this.nutritionGrade = this.#cleanGrade(data.nutritionGrade ?? data.nutrition_grades);
    this.novaGroup = this.#cleanNova(data.novaGroup ?? data.nova_group);

    const n = data.nutrients || {};
    this.nutrients = {
      calories: this.#round(n.calories, 0),
      protein: this.#round(n.protein, 1),
      carbs: this.#round(n.carbs, 1),
      fat: this.#round(n.fat, 1),
      sugar: this.#round(n.sugar, 1),
      fiber: this.#round(n.fiber, 1),
      sodium: this.#round(n.sodium, 2),
    };
  }

  #cleanBrand(raw) {
    if (!raw || typeof raw !== 'string') return 'Packaged Product';
    const cleaned = raw
      .split(',')
      .map((part) => part.replace(/^[a-z]{2}:/i, '').trim())
      .filter(Boolean);
    const unique = [...new Set(cleaned)];
    return unique.slice(0, 2).join(', ') || 'Packaged Product';
  }

  #cleanGrade(raw) {
    if (!raw || typeof raw !== 'string') return '';
    const g = raw.trim().toLowerCase();
    return ['a', 'b', 'c', 'd', 'e'].includes(g) ? g : '';
  }

  #cleanNova(raw) {
    const n = Number(raw);
    return [1, 2, 3, 4].includes(n) ? n : null;
  }

  #round(val, decimals = 1) {
    const num = Number(val);
    if (!Number.isFinite(num) || num < 0) return 0;
    const factor = 10 ** decimals;
    return Math.round(num * factor) / factor;
  }

  get nutriScoreMeta() {
    return Product.NUTRI_SCORE_META[this.nutritionGrade] || null;
  }

  get novaMeta() {
    return Product.NOVA_META[this.novaGroup] || null;
  }

  /**
   * Convert this product (for N x 100g servings) into a standardized Food Log entry
   * @param {number} portions - Number of 100g servings (default 1)
   */
  toLogEntry(portions = 1) {
    const mult = Math.max(0.25, Number(portions) || 1);
    const grams = Math.round(mult * 100);

    return {
      id: `product-${this.barcode || 'item'}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      refId: this.barcode,
      type: 'product',
      name: this.name,
      subtitle: `${this.brand} • ${grams}g${this.barcode ? ' (#' + this.barcode + ')' : ''}`,
      image: this.image,
      servings: mult,
      calories: Math.round(this.nutrients.calories * mult),
      protein: this.#round(this.nutrients.protein * mult, 1),
      carbs: this.#round(this.nutrients.carbs * mult, 1),
      fat: this.#round(this.nutrients.fat * mult, 1),
      fiber: this.#round(this.nutrients.fiber * mult, 1),
      sugar: this.#round(this.nutrients.sugar * mult, 1),
      loggedAt: new Date().toISOString(),
    };
  }
}
