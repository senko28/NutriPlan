/**
 * NutritionEstimator
 * Deterministic, ingredient-aware nutrition estimator used as a seamless
 * fallback when a USDA API key is not configured or the upstream analyze
 * endpoint is unavailable.
 */
export class NutritionEstimator {
  static INGREDIENT_PROFILES = [
    // Proteins & Meats
    { keywords: ['chicken', 'turkey', 'poultry', 'duck'], cal: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0, sugar: 0, satFat: 1.0, chol: 85, sodium: 74, grams: 140 },
    { keywords: ['beef', 'steak', 'mince', 'brisket', 'veal', 'oxtail', 'sirloin'], cal: 250, protein: 26, carbs: 0, fat: 15, fiber: 0, sugar: 0, satFat: 6.0, chol: 90, sodium: 72, grams: 150 },
    { keywords: ['lamb', 'mutton', 'goat'], cal: 282, protein: 25, carbs: 0, fat: 20, fiber: 0, sugar: 0, satFat: 8.5, chol: 97, sodium: 72, grams: 150 },
    { keywords: ['pork', 'bacon', 'ham', 'sausage', 'chorizo', 'pancetta', 'prosciutto'], cal: 271, protein: 24, carbs: 1, fat: 19, fiber: 0, sugar: 0.5, satFat: 6.8, chol: 82, sodium: 420, grams: 120 },
    { keywords: ['salmon', 'mackerel', 'sardine', 'trout', 'herring'], cal: 208, protein: 20, carbs: 0, fat: 13, fiber: 0, sugar: 0, satFat: 3.1, chol: 55, sodium: 59, grams: 150 },
    { keywords: ['tuna', 'cod', 'haddock', 'fish', 'shrimp', 'prawn', 'squid', 'calamari', 'crab', 'lobster', 'mussel', 'clam', 'anchov'], cal: 115, protein: 23, carbs: 1, fat: 1.8, fiber: 0, sugar: 0, satFat: 0.4, chol: 110, sodium: 180, grams: 140 },
    { keywords: ['egg'], cal: 155, protein: 13, carbs: 1.1, fat: 11, fiber: 0, sugar: 1.1, satFat: 3.3, chol: 373, sodium: 124, grams: 55 },
    { keywords: ['tofu', 'tempeh', 'seitan'], cal: 110, protein: 12, carbs: 3, fat: 6, fiber: 1.5, sugar: 0.5, satFat: 0.9, chol: 0, sodium: 12, grams: 120 },

    // Dairy
    { keywords: ['cheese', 'cheddar', 'parmesan', 'mozzarella', 'feta', 'ricotta', 'halloumi', 'paneer', 'gouda', 'gruyere'], cal: 350, protein: 22, carbs: 2.5, fat: 28, fiber: 0, sugar: 1, satFat: 17, chol: 95, sodium: 620, grams: 60 },
    { keywords: ['butter', 'ghee', 'margarine'], cal: 717, protein: 0.9, carbs: 0.1, fat: 81, fiber: 0, sugar: 0.1, satFat: 51, chol: 215, sodium: 11, grams: 25 },
    { keywords: ['cream', 'mascarpone', 'creme'], cal: 340, protein: 2.1, carbs: 2.8, fat: 36, fiber: 0, sugar: 2.8, satFat: 23, chol: 114, sodium: 38, grams: 80 },
    { keywords: ['milk', 'yogurt', 'yoghurt', 'buttermilk', 'kefir'], cal: 61, protein: 3.4, carbs: 4.8, fat: 3.3, fiber: 0, sugar: 4.8, satFat: 1.9, chol: 10, sodium: 44, grams: 180 },
    { keywords: ['coconut milk', 'coconut cream'], cal: 197, protein: 2.0, carbs: 3.3, fat: 21, fiber: 0, sugar: 2.0, satFat: 18.5, chol: 0, sodium: 15, grams: 160 },

    // Oils & Fats
    { keywords: ['oil', 'lard', 'shortening', 'tahini', 'mayonnaise', 'mayo'], cal: 820, protein: 0.5, carbs: 0.5, fat: 92, fiber: 0, sugar: 0, satFat: 13, chol: 0, sodium: 15, grams: 22 },
    { keywords: ['avocado', 'olive'], cal: 160, protein: 2, carbs: 8.5, fat: 15, fiber: 6.7, sugar: 0.7, satFat: 2.1, chol: 0, sodium: 7, grams: 90 },
    { keywords: ['nut', 'almond', 'walnut', 'cashew', 'peanut', 'pecan', 'pistachio', 'sesame', 'seed'], cal: 580, protein: 19, carbs: 20, fat: 50, fiber: 8, sugar: 4, satFat: 6.5, chol: 0, sodium: 12, grams: 35 },

    // Grains, Pasta, Bread & Starches
    { keywords: ['pasta', 'spaghetti', 'penne', 'macaroni', 'fettuccine', 'linguine', 'lasagne', 'noodle', 'tagliatelle', 'ravioli', 'gnocchi'], cal: 350, protein: 12.5, carbs: 72, fat: 1.8, fiber: 3.2, sugar: 2.5, satFat: 0.3, chol: 0, sodium: 6, grams: 180 },
    { keywords: ['rice', 'risotto', 'couscous', 'quinoa', 'bulgur', 'barley', 'polenta', 'oats', 'oatmeal'], cal: 355, protein: 7.5, carbs: 77, fat: 1.2, fiber: 2.2, sugar: 0.4, satFat: 0.3, chol: 0, sodium: 5, grams: 160 },
    { keywords: ['flour', 'cornstarch', 'cornflour', 'semolina', 'breadcrumbs', 'panko'], cal: 364, protein: 10, carbs: 76, fat: 1, fiber: 2.7, sugar: 0.3, satFat: 0.2, chol: 0, sodium: 2, grams: 100 },
    { keywords: ['bread', 'bun', 'roll', 'tortilla', 'pita', 'naan', 'baguette', 'pastry', 'filo', 'dough', 'crust', 'biscuit'], cal: 275, protein: 8.5, carbs: 50, fat: 4.5, fiber: 2.8, sugar: 4.5, satFat: 1.2, chol: 5, sodium: 450, grams: 110 },
    { keywords: ['potato', 'yam', 'sweet potato', 'cassava', 'plantain'], cal: 86, protein: 2, carbs: 20, fat: 0.1, fiber: 2.4, sugar: 1.5, satFat: 0, chol: 0, sodium: 6, grams: 220 },

    // Legumes
    { keywords: ['bean', 'lentil', 'chickpea', 'pea', 'fava', 'edamame', 'hummus'], cal: 127, protein: 8.5, carbs: 22, fat: 0.6, fiber: 6.5, sugar: 1.5, satFat: 0.1, chol: 0, sodium: 18, grams: 150 },

    // Sugars, Desserts & Chocolate
    { keywords: ['sugar', 'honey', 'syrup', 'molasses', 'caramel', 'jam', 'marmalade', 'treacle'], cal: 360, protein: 0.2, carbs: 92, fat: 0, fiber: 0, sugar: 88, satFat: 0, chol: 0, sodium: 4, grams: 35 },
    { keywords: ['chocolate', 'cocoa', 'nutella'], cal: 535, protein: 6.5, carbs: 58, fat: 31, fiber: 5.5, sugar: 48, satFat: 18, chol: 12, sodium: 25, grams: 75 },

    // Vegetables & Fruits
    { keywords: ['tomato', 'passata', 'marinara'], cal: 24, protein: 1.1, carbs: 4.8, fat: 0.2, fiber: 1.4, sugar: 3.1, satFat: 0, chol: 0, sodium: 12, grams: 160 },
    { keywords: ['onion', 'shallot', 'leek', 'scallion', 'garlic', 'ginger'], cal: 42, protein: 1.2, carbs: 9.5, fat: 0.1, fiber: 1.7, sugar: 4.2, satFat: 0, chol: 0, sodium: 4, grams: 80 },
    { keywords: ['carrot', 'pepper', 'broccoli', 'spinach', 'kale', 'cabbage', 'lettuce', 'zucchini', 'courgette', 'aubergine', 'eggplant', 'mushroom', 'celery', 'cucumber', 'corn', 'cauliflower', 'fennel', 'vegetable', 'veg', 'squash', 'pumpkin'], cal: 32, protein: 1.8, carbs: 6.2, fat: 0.3, fiber: 2.5, sugar: 2.8, satFat: 0, chol: 0, sodium: 18, grams: 120 },
    { keywords: ['apple', 'banana', 'berry', 'strawberry', 'blueberry', 'orange', 'lemon', 'lime', 'mango', 'pineapple', 'peach', 'pear', 'plum', 'cherry', 'raisin', 'date', 'fig', 'apricot', 'fruit'], cal: 65, protein: 0.8, carbs: 16, fat: 0.2, fiber: 2.5, sugar: 12, satFat: 0, chol: 0, sodium: 2, grams: 95 },

    // Sauces, Condiments, Broths & Spices
    { keywords: ['soy sauce', 'fish sauce', 'worcestershire', 'teriyaki', 'oyster sauce', 'hoisin', 'miso'], cal: 65, protein: 6, carbs: 8, fat: 0.2, fiber: 0.5, sugar: 4, satFat: 0, chol: 0, sodium: 4200, grams: 25 },
    { keywords: ['stock', 'broth', 'bouillon', 'wine', 'beer', 'vinegar', 'ketchup', 'mustard', 'sauce', 'paste', 'pesto', 'salsa'], cal: 45, protein: 1.5, carbs: 5, fat: 1.5, fiber: 0.5, sugar: 2.5, satFat: 0.2, chol: 0, sodium: 320, grams: 90 },
    { keywords: ['salt', 'pepper', 'cumin', 'coriander', 'turmeric', 'paprika', 'cinnamon', 'nutmeg', 'clove', 'cardamom', 'bay', 'thyme', 'rosemary', 'oregano', 'basil', 'parsley', 'cilantro', 'mint', 'chilli', 'chili', 'curry', 'spice', 'herb', 'saffron', 'vanilla', 'baking', 'yeast', 'garam'], cal: 250, protein: 8, carbs: 45, fat: 6, fiber: 15, sugar: 2, satFat: 1, chol: 0, sodium: 120, grams: 5 },
    { keywords: ['water', 'ice'], cal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, satFat: 0, chol: 0, sodium: 0, grams: 100 },
  ];

  static UNIT_TO_GRAMS = {
    kg: 1000,
    kilogram: 1000,
    g: 1,
    gm: 1,
    gram: 1,
    grams: 1,
    mg: 0.001,
    lb: 453.6,
    lbs: 453.6,
    pound: 453.6,
    pounds: 453.6,
    oz: 28.35,
    ounce: 28.35,
    ounces: 28.35,
    l: 1000,
    liter: 1000,
    litre: 1000,
    ml: 1,
    cup: 200,
    cups: 200,
    tbsp: 15,
    tbs: 15,
    tablespoon: 15,
    tablespoons: 15,
    tsp: 5,
    teaspoon: 5,
    teaspoons: 5,
    can: 380,
    cans: 380,
    tin: 380,
    bag: 300,
    pack: 250,
    packet: 200,
    clove: 5,
    cloves: 5,
    slice: 30,
    slices: 30,
    pinch: 1,
    dash: 2,
    handful: 40,
    bunch: 60,
    sprig: 3,
    sprigs: 3,
    stick: 113,
    jar: 350,
    bottle: 250,
  };

  /**
   * Parse quantity & approximate gram weight from a measure string
   * @param {string} measure
   * @param {number} defaultGrams
   * @returns {number}
   */
  static parseMeasureToGrams(measure, defaultGrams = 80) {
    if (!measure || typeof measure !== 'string') return defaultGrams;
    const clean = measure
      .toLowerCase()
      .replace(/½/g, '0.5')
      .replace(/¼/g, '0.25')
      .replace(/¾/g, '0.75')
      .replace(/⅓/g, '0.33')
      .replace(/⅔/g, '0.66')
      .trim();

    if (/to taste|garnish|to serve|optional|as needed/.test(clean)) {
      return Math.min(defaultGrams, 10);
    }

    // Extract leading number (including mixed fractions like "1 1/2" or "3/4")
    let qty = 1;
    const mixedMatch = clean.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)/);
    const fracMatch = clean.match(/^(\d+)\s*\/\s*(\d+)/);
    const numMatch = clean.match(/(\d+(?:\.\d+)?)/);

    if (mixedMatch) {
      qty = parseFloat(mixedMatch[1]) + parseFloat(mixedMatch[2]) / parseFloat(mixedMatch[3]);
    } else if (fracMatch) {
      qty = parseFloat(fracMatch[1]) / parseFloat(fracMatch[2]);
    } else if (numMatch) {
      qty = parseFloat(numMatch[1]);
    }

    if (!Number.isFinite(qty) || qty <= 0) qty = 1;

    // Look for known units
    for (const [unit, factor] of Object.entries(this.UNIT_TO_GRAMS)) {
      const regex = new RegExp(`(?:^|\\d|\\s)${unit}(?:\\b|\\.)`, 'i');
      if (regex.test(clean)) {
        return Math.min(Math.max(qty * factor, 2), 2500);
      }
    }

    // Count-based fallback (e.g., "2 chicken breasts" or "4 tomatoes")
    return Math.min(Math.max(qty * defaultGrams, 10), 1500);
  }

  /**
   * Match an ingredient name to a nutrition profile
   * @param {string} ingredientName
   */
  static matchProfile(ingredientName) {
    const lower = (ingredientName || '').toLowerCase();
    for (const profile of this.INGREDIENT_PROFILES) {
      if (profile.keywords.some((kw) => lower.includes(kw))) {
        return profile;
      }
    }
    // Generic whole-food fallback
    return { cal: 110, protein: 4, carbs: 15, fat: 3.5, fiber: 2, sugar: 2, satFat: 0.8, chol: 10, sodium: 45, grams: 75 };
  }

  /**
   * Estimate full nutrition analysis matching NutriPlan's /nutrition/analyze shape
   * @param {Object} meal - Meal instance or raw meal object
   * @returns {Object}
   */
  static estimateForMeal(meal) {
    const ingredients = Array.isArray(meal?.ingredients) ? meal.ingredients : [];
    const totals = {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      saturatedFat: 0,
      cholesterol: 0,
      sodium: 0,
    };

    let totalWeight = 0;

    for (const item of ingredients) {
      const name = typeof item === 'string' ? item : item?.ingredient || '';
      const measure = typeof item === 'string' ? item : item?.measure || '';
      if (!name.trim()) continue;

      const profile = this.matchProfile(name);
      const grams = this.parseMeasureToGrams(measure, profile.grams);
      const scale = grams / 100;

      totalWeight += grams;
      totals.calories += profile.cal * scale;
      totals.protein += profile.protein * scale;
      totals.carbs += profile.carbs * scale;
      totals.fat += profile.fat * scale;
      totals.fiber += profile.fiber * scale;
      totals.sugar += profile.sugar * scale;
      totals.saturatedFat += profile.satFat * scale;
      totals.cholesterol += profile.chol * scale;
      totals.sodium += profile.sodium * scale;
    }

    // Ensure reasonable baseline if ingredients were sparse
    if (totals.calories < 120) {
      const categoryBaselines = {
        Dessert: { calories: 1480, protein: 24, carbs: 210, fat: 62, fiber: 8, sugar: 130, saturatedFat: 28, cholesterol: 180, sodium: 640 },
        Beef: { calories: 1960, protein: 132, carbs: 96, fat: 112, fiber: 12, sugar: 16, saturatedFat: 42, cholesterol: 340, sodium: 1850 },
        Chicken: { calories: 1740, protein: 148, carbs: 112, fat: 72, fiber: 14, sugar: 18, saturatedFat: 20, cholesterol: 320, sodium: 1720 },
        Pasta: { calories: 1880, protein: 68, carbs: 264, fat: 58, fiber: 16, sugar: 20, saturatedFat: 20, cholesterol: 120, sodium: 1640 },
        Seafood: { calories: 1520, protein: 124, carbs: 84, fat: 68, fiber: 10, sugar: 12, saturatedFat: 16, cholesterol: 360, sodium: 1900 },
        Vegan: { calories: 1360, protein: 52, carbs: 196, fat: 40, fiber: 36, sugar: 24, saturatedFat: 7, cholesterol: 0, sodium: 1280 },
        Vegetarian: { calories: 1480, protein: 60, carbs: 188, fat: 52, fiber: 28, sugar: 24, saturatedFat: 18, cholesterol: 95, sodium: 1420 },
      };
      const base = categoryBaselines[meal?.category] || {
        calories: 1680,
        protein: 96,
        carbs: 156,
        fat: 68,
        fiber: 16,
        sugar: 20,
        saturatedFat: 20,
        cholesterol: 180,
        sodium: 1560,
      };
      Object.assign(totals, base);
      totalWeight = 950;
    }

    // Clamp extreme outlier totals from ambiguous measures like "10" without units
    const maxTotalCal = 4200;
    if (totals.calories > maxTotalCal) {
      const ratio = maxTotalCal / totals.calories;
      for (const k of Object.keys(totals)) {
        totals[k] *= ratio;
      }
      totalWeight *= ratio;
    }

    // Calculate realistic servings (~400-500 kcal per serving, clamped 2..6)
    const servings = Math.min(6, Math.max(2, Math.round(totals.calories / 450) || 4));

    const roundObj = (obj, divisor = 1) => ({
      calories: Math.round(obj.calories / divisor),
      protein: Math.round(obj.protein / divisor),
      carbs: Math.round(obj.carbs / divisor),
      fat: Math.round(obj.fat / divisor),
      fiber: Math.round(obj.fiber / divisor),
      sugar: Math.round(obj.sugar / divisor),
      saturatedFat: Math.round(obj.saturatedFat / divisor),
      cholesterol: Math.round(obj.cholesterol / divisor),
      sodium: Math.round(obj.sodium / divisor),
    });

    const roundedTotals = roundObj(totals, 1);
    const perServing = roundObj(totals, servings);

    // Deterministic vitamins & minerals %DV estimate based on ingredients & category
    const ingText = ingredients.map((i) => (typeof i === 'string' ? i : i.ingredient || '')).join(' ').toLowerCase();
    const vitamins = {
      vitaminA: Math.min(85, 8 + (/carrot|spinach|tomato|pepper|butter|egg|sweet potato|kale/.test(ingText) ? 24 : 6) + (ingredients.length % 12)),
      vitaminC: Math.min(95, 6 + (/tomato|lemon|lime|pepper|broccoli|spinach|orange|parsley|chili|chilli/.test(ingText) ? 28 : 5) + (ingredients.length % 10)),
      calcium: Math.min(65, 4 + (/cheese|milk|yogurt|cream|spinach|tofu|sesame/.test(ingText) ? 22 : 4) + (ingredients.length % 8)),
      iron: Math.min(70, 6 + (/beef|lamb|chicken|spinach|lentil|bean|tofu|egg|fish/.test(ingText) ? 18 : 6) + (ingredients.length % 7)),
    };

    return {
      source: 'estimated',
      recipeName: meal?.name || 'Recipe',
      servings,
      totalWeight: Math.round(totalWeight),
      totals: roundedTotals,
      perServing,
      vitamins,
    };
  }
}
