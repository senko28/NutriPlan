/**
 * UI Components
 * Pure HTML template builders with XSS escaping for all NutriPlan views.
 */

const CATEGORY_STYLES = {
  Beef: { icon: 'fa-drumstick-bite', card: 'from-rose-50 to-orange-50 border-rose-200', badge: 'from-rose-400 to-red-500' },
  Chicken: { icon: 'fa-drumstick-bite', card: 'from-amber-50 to-orange-50 border-amber-200', badge: 'from-amber-400 to-orange-500' },
  Dessert: { icon: 'fa-ice-cream', card: 'from-pink-50 to-rose-50 border-pink-200', badge: 'from-pink-400 to-rose-500' },
  Lamb: { icon: 'fa-bacon', card: 'from-red-50 to-orange-50 border-red-200', badge: 'from-red-400 to-orange-500' },
  Miscellaneous: { icon: 'fa-utensils', card: 'from-slate-50 to-gray-50 border-gray-200', badge: 'from-slate-400 to-gray-500' },
  Pasta: { icon: 'fa-bowl-food', card: 'from-yellow-50 to-amber-50 border-yellow-200', badge: 'from-yellow-400 to-amber-500' },
  Pork: { icon: 'fa-bacon', card: 'from-rose-50 to-pink-50 border-rose-200', badge: 'from-rose-400 to-pink-500' },
  Seafood: { icon: 'fa-fish', card: 'from-teal-50 to-blue-50 border-teal-200', badge: 'from-sky-400 to-blue-500' },
  Side: { icon: 'fa-plate-wheat', card: 'from-lime-50 to-emerald-50 border-lime-200', badge: 'from-lime-400 to-emerald-500' },
  Starter: { icon: 'fa-bowl-rice', card: 'from-teal-50 to-emerald-50 border-teal-200', badge: 'from-teal-400 to-emerald-500' },
  Vegan: { icon: 'fa-seedling', card: 'from-emerald-50 to-green-50 border-emerald-200', badge: 'from-emerald-400 to-green-500' },
  Vegetarian: { icon: 'fa-leaf', card: 'from-green-50 to-teal-50 border-green-200', badge: 'from-green-400 to-teal-500' },
  Breakfast: { icon: 'fa-mug-hot', card: 'from-orange-50 to-yellow-50 border-orange-200', badge: 'from-orange-400 to-amber-500' },
  Goat: { icon: 'fa-drumstick-bite', card: 'from-pink-50 to-rose-50 border-pink-200', badge: 'from-rose-400 to-red-500' },
};

const PRODUCT_CATEGORY_STYLES = [
  { key: 'snacks', label: 'Snacks', icon: 'fa-cookie', cls: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' },
  { key: 'beverages', label: 'Beverages', icon: 'fa-glass-water', cls: 'bg-blue-100 text-blue-700 hover:bg-blue-200' },
  { key: 'breakfasts', label: 'Breakfast', icon: 'fa-bread-slice', cls: 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' },
  { key: 'desserts', label: 'Desserts', icon: 'fa-ice-cream', cls: 'bg-purple-100 text-purple-700 hover:bg-purple-200' },
  { key: 'dairies', label: 'Dairy', icon: 'fa-cheese', cls: 'bg-rose-100 text-rose-700 hover:bg-rose-200' },
  { key: 'chocolates', label: 'Chocolates', icon: 'fa-candy-cane', cls: 'bg-orange-100 text-orange-700 hover:bg-orange-200' },
];

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderLoadingSpinner(message = 'Loading...') {
  return `
    <div class="col-span-full flex flex-col items-center justify-center py-12 text-center">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mb-3"></div>
      <p class="text-sm text-gray-500">${escapeHtml(message)}</p>
    </div>
  `;
}

export function renderSkeletonCards(count = 8) {
  return Array.from({ length: count })
    .map(
      () => `
      <div class="bg-white rounded-xl overflow-hidden shadow-sm">
        <div class="h-48 skeleton-shimmer"></div>
        <div class="p-4 space-y-3">
          <div class="h-4 rounded skeleton-shimmer" style="width: 75%"></div>
          <div class="h-3 rounded skeleton-shimmer" style="width: 100%"></div>
          <div class="h-3 rounded skeleton-shimmer" style="width: 60%"></div>
        </div>
      </div>
    `
    )
    .join('');
}

export function renderEmptyState({
  icon = 'fa-search',
  title = 'No results found',
  subtitle = 'Try searching for something else',
  actionLabel = '',
  actionId = '',
} = {}) {
  return `
    <div class="col-span-full empty-state flex flex-col items-center justify-center py-12 text-center">
      <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <i class="fa-solid ${escapeHtml(icon)} text-gray-400 text-2xl"></i>
      </div>
      <p class="text-gray-700 font-semibold text-lg">${escapeHtml(title)}</p>
      <p class="text-gray-400 text-sm mt-1 max-w-md">${escapeHtml(subtitle)}</p>
      ${
        actionLabel
          ? `<button id="${escapeHtml(actionId)}" class="mt-4 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-all cursor-pointer">${escapeHtml(actionLabel)}</button>`
          : ''
      }
    </div>
  `;
}

export function renderErrorState(message, retryId = 'retry-action-btn') {
  return `
    <div class="col-span-full empty-state flex flex-col items-center justify-center py-12 text-center">
      <div class="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
        <i class="fa-solid fa-triangle-exclamation text-red-500 text-2xl"></i>
      </div>
      <p class="text-gray-900 font-semibold text-lg">Something went wrong</p>
      <p class="text-gray-500 text-sm mt-1 max-w-md">${escapeHtml(message || 'Unable to load data right now.')}</p>
      <button id="${escapeHtml(retryId)}" class="mt-4 px-5 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium transition-all cursor-pointer">
        <i class="fa-solid fa-rotate-right mr-1.5"></i>Try Again
      </button>
    </div>
  `;
}

export function renderAreaPills(areas, activeArea = '') {
  const allBtn = `
    <button
      type="button"
      class="area-filter-btn px-4 py-2 rounded-full font-medium text-sm whitespace-nowrap transition-all cursor-pointer ${
        !activeArea ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
      }"
      data-area=""
    >
      All Recipes
    </button>
  `;

  const areaBtns = areas
    .map((area) => {
      const isActive = activeArea.toLowerCase() === area.toLowerCase();
      return `
        <button
          type="button"
          class="area-filter-btn px-4 py-2 rounded-full font-medium text-sm whitespace-nowrap transition-all cursor-pointer ${
            isActive ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }"
          data-area="${escapeHtml(area)}"
        >
          ${escapeHtml(area)}
        </button>
      `;
    })
    .join('');

  return allBtn + areaBtns;
}

export function renderCategoryCard(category, isActive = false) {
  const name = category.name || '';
  const style = CATEGORY_STYLES[name] || {
    icon: 'fa-utensils',
    card: 'from-emerald-50 to-teal-50 border-emerald-200',
    badge: 'from-emerald-400 to-green-500',
  };

  return `
    <div
      class="category-card ${isActive ? 'is-active' : ''} bg-gradient-to-br ${style.card} rounded-xl p-3 border hover:shadow-md cursor-pointer transition-all group overflow-hidden"
      data-category="${escapeHtml(name)}"
      role="button"
      tabindex="0"
    >
      <div class="flex items-center gap-2.5">
        <div class="text-white w-9 h-9 bg-gradient-to-br ${style.badge} rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm shrink-0">
          <i class="fa-solid ${style.icon}"></i>
        </div>
        <div class="min-w-0">
          <h3 class="text-sm font-bold text-gray-900 truncate">${escapeHtml(name)}</h3>
        </div>
      </div>
    </div>
  `;
}

export function renderMealCard(meal, viewMode = 'grid') {
  const areaLabel = meal.area || 'International';
  const categoryLabel = meal.category || 'Recipe';

  if (viewMode === 'list') {
    return `
      <div
        class="recipe-card recipe-card-list bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group flex"
        data-meal-id="${escapeHtml(meal.id)}"
        role="button"
        tabindex="0"
      >
        <div class="recipe-list-thumb relative overflow-hidden shrink-0">
          <img
            class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            src="${escapeHtml(meal.thumbnail)}"
            alt="${escapeHtml(meal.name)}"
            loading="lazy"
          />
        </div>
        <div class="p-4 flex-1 flex flex-col justify-between min-w-0">
          <div>
            <div class="flex items-center gap-2 mb-1.5 flex-wrap">
              <span class="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full">
                ${escapeHtml(categoryLabel)}
              </span>
              <span class="px-2.5 py-0.5 bg-blue-50 text-blue-600 text-xs font-semibold rounded-full">
                ${escapeHtml(areaLabel)}
              </span>
            </div>
            <h3 class="text-base font-bold text-gray-900 mb-1 group-hover:text-emerald-600 transition-colors line-clamp-1">
              ${escapeHtml(meal.name)}
            </h3>
            <p class="text-xs text-gray-600 line-clamp-2">${escapeHtml(meal.shortDescription)}</p>
          </div>
          <div class="flex items-center justify-between text-xs mt-3 pt-2 border-t border-gray-100">
            <span class="text-gray-500">
              <i class="fa-solid fa-clock text-emerald-600 mr-1"></i>
              ${meal.estimatedPrepMinutes} min
            </span>
            <span class="font-semibold text-emerald-600">
              View Recipe <i class="fa-solid fa-arrow-right ml-1"></i>
            </span>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div
      class="recipe-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group"
      data-meal-id="${escapeHtml(meal.id)}"
      role="button"
      tabindex="0"
    >
      <div class="relative h-48 overflow-hidden bg-gray-100">
        <img
          class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          src="${escapeHtml(meal.thumbnail)}"
          alt="${escapeHtml(meal.name)}"
          loading="lazy"
        />
        <div class="absolute bottom-3 left-3 flex gap-2 flex-wrap">
          <span class="px-2 py-1 bg-white/90 backdrop-blur-sm text-xs font-semibold rounded-full text-gray-700">
            ${escapeHtml(categoryLabel)}
          </span>
          <span class="px-2 py-1 bg-emerald-500 text-xs font-semibold rounded-full text-white">
            ${escapeHtml(areaLabel)}
          </span>
        </div>
      </div>
      <div class="p-4">
        <h3 class="text-base font-bold text-gray-900 mb-1 group-hover:text-emerald-600 transition-colors line-clamp-1">
          ${escapeHtml(meal.name)}
        </h3>
        <p class="text-xs text-gray-600 mb-3 line-clamp-2">
          ${escapeHtml(meal.shortDescription)}
        </p>
        <div class="flex items-center justify-between text-xs">
          <span class="font-semibold text-gray-900">
            <i class="fa-solid fa-utensils text-emerald-600 mr-1"></i>
            ${escapeHtml(categoryLabel)}
          </span>
          <span class="font-semibold text-gray-500">
            <i class="fa-solid fa-globe text-blue-500 mr-1"></i>
            ${escapeHtml(areaLabel)}
          </span>
        </div>
      </div>
    </div>
  `;
}

export function renderNutritionFacts(nutrition, hasUsdaKey = false) {
  const ps = nutrition?.perServing || { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, saturatedFat: 0, cholesterol: 0, sodium: 0 };
  const totals = nutrition?.totals || ps;
  const vitamins = nutrition?.vitamins || { vitaminA: 12, vitaminC: 18, calcium: 6, iron: 10 };
  const isUsda = nutrition?.source === 'usda';

  const dvPct = (val, ref) => Math.min(100, Math.round(((Number(val) || 0) / ref) * 100));

  return `
    <div class="flex items-center justify-between mb-4">
      <p class="text-sm text-gray-500">Per serving (${nutrition?.servings || 4} servings)</p>
      <button
        type="button"
        id="configure-usda-btn"
        class="usda-badge ${isUsda ? 'usda-verified' : ''}"
        title="${isUsda ? 'Calculated via USDA Nutrition API' : 'Click to optionally add your USDA API key for live USDA analysis'}"
      >
        <i class="fa-solid ${isUsda ? 'fa-circle-check' : 'fa-wand-magic-sparkles'}"></i>
        <span>${isUsda ? 'USDA Verified' : hasUsdaKey ? 'Estimated (Fallback)' : 'Estimated'}</span>
      </button>
    </div>

    <div class="text-center py-4 mb-4 bg-linear-to-br from-emerald-50 to-teal-50 rounded-xl">
      <p class="text-sm text-gray-600">Calories per serving</p>
      <p class="text-4xl font-bold text-emerald-600">${ps.calories}</p>
      <p class="text-xs text-gray-500 mt-1">Total recipe: ${totals.calories} kcal</p>
    </div>

    <div class="space-y-4">
      <div>
        <div class="flex items-center justify-between mb-1">
          <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded-full bg-emerald-500"></div>
            <span class="text-gray-700 text-sm">Protein</span>
          </div>
          <span class="font-bold text-gray-900 text-sm">${ps.protein}g</span>
        </div>
        <div class="w-full bg-gray-100 rounded-full h-2">
          <div class="bg-emerald-500 h-2 rounded-full progress-animate" style="width: ${dvPct(ps.protein, 50)}%"></div>
        </div>
      </div>

      <div>
        <div class="flex items-center justify-between mb-1">
          <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded-full bg-blue-500"></div>
            <span class="text-gray-700 text-sm">Carbs</span>
          </div>
          <span class="font-bold text-gray-900 text-sm">${ps.carbs}g</span>
        </div>
        <div class="w-full bg-gray-100 rounded-full h-2">
          <div class="bg-blue-500 h-2 rounded-full progress-animate" style="width: ${dvPct(ps.carbs, 250)}%"></div>
        </div>
      </div>

      <div>
        <div class="flex items-center justify-between mb-1">
          <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded-full bg-purple-500"></div>
            <span class="text-gray-700 text-sm">Fat</span>
          </div>
          <span class="font-bold text-gray-900 text-sm">${ps.fat}g</span>
        </div>
        <div class="w-full bg-gray-100 rounded-full h-2">
          <div class="bg-purple-500 h-2 rounded-full progress-animate" style="width: ${dvPct(ps.fat, 65)}%"></div>
        </div>
      </div>

      <div>
        <div class="flex items-center justify-between mb-1">
          <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded-full bg-orange-500"></div>
            <span class="text-gray-700 text-sm">Fiber</span>
          </div>
          <span class="font-bold text-gray-900 text-sm">${ps.fiber}g</span>
        </div>
        <div class="w-full bg-gray-100 rounded-full h-2">
          <div class="bg-orange-500 h-2 rounded-full progress-animate" style="width: ${dvPct(ps.fiber, 28)}%"></div>
        </div>
      </div>

      <div>
        <div class="flex items-center justify-between mb-1">
          <div class="flex items-center gap-2">
            <div class="w-3 h-3 rounded-full bg-pink-500"></div>
            <span class="text-gray-700 text-sm">Sugar</span>
          </div>
          <span class="font-bold text-gray-900 text-sm">${ps.sugar}g</span>
        </div>
        <div class="w-full bg-gray-100 rounded-full h-2">
          <div class="bg-pink-500 h-2 rounded-full progress-animate" style="width: ${dvPct(ps.sugar, 50)}%"></div>
        </div>
      </div>
    </div>

    <div class="mt-6 pt-5 border-t border-gray-100">
      <h3 class="text-sm font-semibold text-gray-900 mb-3">Additional Nutrients</h3>
      <div class="grid grid-cols-3 gap-2 text-center mb-4">
        <div class="bg-gray-50 rounded-lg p-2">
          <p class="text-xs font-bold text-gray-900">${ps.saturatedFat}g</p>
          <p class="text-[10px] text-gray-500">Sat. Fat</p>
        </div>
        <div class="bg-gray-50 rounded-lg p-2">
          <p class="text-xs font-bold text-gray-900">${ps.cholesterol}mg</p>
          <p class="text-[10px] text-gray-500">Cholesterol</p>
        </div>
        <div class="bg-gray-50 rounded-lg p-2">
          <p class="text-xs font-bold text-gray-900">${ps.sodium}mg</p>
          <p class="text-[10px] text-gray-500">Sodium</p>
        </div>
      </div>

      <h3 class="text-sm font-semibold text-gray-900 mb-3">Vitamins &amp; Minerals (% Daily Value)</h3>
      <div class="grid grid-cols-2 gap-3 text-sm">
        <div class="flex justify-between">
          <span class="text-gray-600">Vitamin A</span>
          <span class="font-medium">${vitamins.vitaminA}%</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Vitamin C</span>
          <span class="font-medium">${vitamins.vitaminC}%</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Calcium</span>
          <span class="font-medium">${vitamins.calcium}%</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Iron</span>
          <span class="font-medium">${vitamins.iron}%</span>
        </div>
      </div>
    </div>
  `;
}

export function renderProductCategories() {
  return PRODUCT_CATEGORY_STYLES.map(
    (cat) => `
      <button
        type="button"
        class="product-category-btn px-4 py-2 ${cat.cls} rounded-lg text-sm font-medium whitespace-nowrap transition-all cursor-pointer"
        data-category-id="${escapeHtml(cat.key)}"
        data-category-name="${escapeHtml(cat.label)}"
      >
        <i class="fa-solid ${cat.icon} mr-1.5"></i>${escapeHtml(cat.label)}
      </button>
    `
  ).join('');
}

export function renderProductCard(product) {
  const grade = product.nutriScoreMeta;
  const nova = product.novaMeta;
  const fallbackImg =
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160" viewBox="0 0 240 160"><rect width="240" height="160" fill="#f3f4f6"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#9ca3af" font-family="Inter,sans-serif" font-size="14">No Image</text></svg>`
    );

  return `
    <div
      class="product-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all flex flex-col group"
      data-barcode="${escapeHtml(product.barcode)}"
    >
      <div class="product-card-open relative h-40 bg-gray-100 flex items-center justify-center overflow-hidden cursor-pointer p-2">
        <img
          class="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
          src="${escapeHtml(product.image || fallbackImg)}"
          alt="${escapeHtml(product.name)}"
          loading="lazy"
          onerror="this.onerror=null;this.src='${fallbackImg}';"
        />

        ${
          grade
            ? `<div class="absolute top-2 left-2 ${grade.bg} text-white text-xs font-bold px-2 py-1 rounded uppercase">
                Nutri-Score ${grade.label}
              </div>`
            : `<div class="absolute top-2 left-2 bg-gray-400 text-white text-xs font-bold px-2 py-1 rounded uppercase">
                N/A
              </div>`
        }

        ${
          nova
            ? `<div class="absolute top-2 right-2 ${nova.bg} text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center" title="NOVA ${product.novaGroup}: ${escapeHtml(nova.label)}">
                ${product.novaGroup}
              </div>`
            : ''
        }
      </div>

      <div class="p-4 flex-1 flex flex-col">
        <div class="product-card-open cursor-pointer flex-1">
          <p class="text-xs text-emerald-600 font-semibold mb-1 truncate">
            ${escapeHtml(product.brand)}
          </p>
          <h3 class="font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-emerald-600 transition-colors">
            ${escapeHtml(product.name)}
          </h3>

          <div class="flex items-center gap-3 text-xs text-gray-500 mb-3 flex-wrap">
            <span><i class="fa-solid fa-fire text-orange-500 mr-1"></i>${product.nutrients.calories} kcal/100g</span>
            ${
              product.barcode
                ? `<span class="truncate"><i class="fa-solid fa-barcode mr-1"></i>${escapeHtml(product.barcode)}</span>`
                : ''
            }
          </div>

          <!-- Mini Nutrition -->
          <div class="grid grid-cols-4 gap-1 text-center mb-4">
            <div class="bg-emerald-50 rounded p-1.5">
              <p class="text-xs font-bold text-emerald-700">${product.nutrients.protein}g</p>
              <p class="text-[10px] text-gray-500">Protein</p>
            </div>
            <div class="bg-blue-50 rounded p-1.5">
              <p class="text-xs font-bold text-blue-700">${product.nutrients.carbs}g</p>
              <p class="text-[10px] text-gray-500">Carbs</p>
            </div>
            <div class="bg-purple-50 rounded p-1.5">
              <p class="text-xs font-bold text-purple-700">${product.nutrients.fat}g</p>
              <p class="text-[10px] text-gray-500">Fat</p>
            </div>
            <div class="bg-orange-50 rounded p-1.5">
              <p class="text-xs font-bold text-orange-700">${product.nutrients.sugar}g</p>
              <p class="text-[10px] text-gray-500">Sugar</p>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="log-product-btn w-full py-2.5 px-4 bg-emerald-600 text-white rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer"
          data-barcode="${escapeHtml(product.barcode)}"
        >
          <i class="fa-solid fa-plus-circle"></i>
          <span>Log Product</span>
        </button>
      </div>
    </div>
  `;
}

export function renderLoggedItemRow(item) {
  const typeMeta = {
    meal: { label: 'Meal', icon: 'fa-utensils', badgeCls: 'badge-meal' },
    product: { label: 'Product', icon: 'fa-barcode', badgeCls: 'badge-product' },
    custom: { label: 'Custom', icon: 'fa-pencil', badgeCls: 'badge-custom' },
  }[item.type] || { label: 'Food', icon: 'fa-utensils', badgeCls: 'badge-meal' };

  const timeStr = item.loggedAt
    ? new Date(item.loggedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : '';

  return `
    <div class="logged-item-row flex items-center justify-between gap-4 p-3.5 bg-gray-50 rounded-xl border border-gray-200 transition-all" data-entry-id="${escapeHtml(item.id)}">
      <div class="flex items-center gap-3.5 min-w-0 flex-1">
        ${
          item.image
            ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="w-12 h-12 rounded-lg object-cover shrink-0 bg-white border border-gray-200" />`
            : `<div class="w-12 h-12 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <i class="fa-solid ${typeMeta.icon} text-lg"></i>
              </div>`
        }
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h5 class="font-semibold text-gray-900 text-sm truncate">${escapeHtml(item.name)}</h5>
            <span class="log-type-badge ${typeMeta.badgeCls}">${typeMeta.label}</span>
            ${timeStr ? `<span class="text-xs text-gray-400">${escapeHtml(timeStr)}</span>` : ''}
          </div>
          ${item.subtitle ? `<p class="text-xs text-gray-500 truncate mt-0.5">${escapeHtml(item.subtitle)}</p>` : ''}
          <div class="flex items-center gap-3 text-xs text-gray-600 mt-1 flex-wrap">
            <span class="font-semibold text-emerald-700">${item.calories} kcal</span>
            <span>P: <strong>${item.protein}g</strong></span>
            <span>C: <strong>${item.carbs}g</strong></span>
            <span>F: <strong>${item.fat}g</strong></span>
          </div>
        </div>
      </div>

      <button
        type="button"
        class="remove-log-item-btn text-red-500 hover:text-red-700 p-2 rounded-lg transition-colors cursor-pointer shrink-0"
        data-entry-id="${escapeHtml(item.id)}"
        title="Remove item"
        aria-label="Remove ${escapeHtml(item.name)}"
      >
        <i class="fa-solid fa-trash-can"></i>
      </button>
    </div>
  `;
}

export function renderEmptyFoodLog() {
  return `
    <div class="text-center py-8 text-gray-500">
      <i class="fa-solid fa-utensils text-4xl mb-3 text-gray-300"></i>
      <p class="font-medium">No meals logged today</p>
      <p class="text-sm">Add meals from the Meals page or scan products</p>
    </div>
  `;
}
