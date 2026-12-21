import {
  escapeHtml,
  renderAreaPills,
  renderCategoryCard,
  renderEmptyFoodLog,
  renderEmptyState,
  renderErrorState,
  renderLoadingSpinner,
  renderLoggedItemRow,
  renderMealCard,
  renderNutritionFacts,
  renderProductCard,
  renderProductCategories,
  renderSkeletonCards,
} from './components.js';

/**
 * UIController
 * Decoupled DOM controller responsible for rendering views, binding UI events,
 * handling responsive sidebar navigation, and presenting notifications/modals.
 */
export class UIController {
  constructor() {
    this.handlers = {};
    this.viewMode = 'grid'; // 'grid' | 'list'
    this.showAllCategories = false;
    this.allCategories = [];
    this.allAreas = [];
    this.currentMeals = [];
    this.currentMeal = null;
    this.currentServingsToLog = 1;
    this.currentProducts = [];
    this.activeNutriGrade = '';
    this.activeCategory = '';
    this.activeArea = '';
    this.searchDebounceTimer = null;

    this.#cacheDom();
  }

  #cacheDom() {
    // Global layout
    this.loadingOverlay = document.getElementById('app-loading-overlay');
    this.sidebar = document.getElementById('sidebar');
    this.sidebarOverlay = document.getElementById('sidebar-overlay');
    this.headerMenuBtn = document.getElementById('header-menu-btn');
    this.sidebarCloseBtn = document.getElementById('sidebar-close-btn');
    this.navLinks = Array.from(document.querySelectorAll('.nav-link'));
    this.foodLogNavBadge = document.getElementById('foodlog-nav-badge');
    this.headerTitle = document.getElementById('header-title');
    this.headerSubtitle = document.getElementById('header-subtitle');

    // Sections
    this.sections = {
      searchFilters: document.getElementById('search-filters-section'),
      mealCategories: document.getElementById('meal-categories-section'),
      allRecipes: document.getElementById('all-recipes-section'),
      mealDetails: document.getElementById('meal-details'),
      products: document.getElementById('products-section'),
      foodlog: document.getElementById('foodlog-section'),
    };

    // Home page elements
    this.searchInput = document.getElementById('search-input');
    this.areasFilterBar = document.getElementById('areas-filter-bar');
    this.categoriesGrid = document.getElementById('categories-grid');
    this.viewAllCategoriesBtn = document.getElementById('view-all-categories-btn');
    this.recipesHeading = document.getElementById('recipes-heading');
    this.recipesCount = document.getElementById('recipes-count');
    this.recipesGrid = document.getElementById('recipes-grid');
    this.gridViewBtn = document.getElementById('grid-view-btn');
    this.listViewBtn = document.getElementById('list-view-btn');

    // Meal details elements
    this.backToMealsBtn = document.getElementById('back-to-meals-btn');
    this.mealDetailImage = document.getElementById('meal-detail-image');
    this.mealDetailBadges = document.getElementById('meal-detail-badges');
    this.mealDetailTitle = document.getElementById('meal-detail-title');
    this.heroPrepTime = document.getElementById('hero-prep-time');
    this.heroServings = document.getElementById('hero-servings');
    this.heroCalories = document.getElementById('hero-calories');
    this.logMealBtn = document.getElementById('log-meal-btn');
    this.servingDecreaseBtn = document.getElementById('serving-decrease-btn');
    this.servingIncreaseBtn = document.getElementById('serving-increase-btn');
    this.servingCountValue = document.getElementById('serving-count-value');
    this.ingredientsCount = document.getElementById('ingredients-count');
    this.ingredientsList = document.getElementById('meal-ingredients-list');
    this.instructionsList = document.getElementById('meal-instructions-list');
    this.videoContainer = document.getElementById('meal-video-container');
    this.nutritionContainer = document.getElementById('nutrition-facts-container');

    // Product scanner elements
    this.productSearchInput = document.getElementById('product-search-input');
    this.searchProductBtn = document.getElementById('search-product-btn');
    this.barcodeInput = document.getElementById('barcode-input');
    this.lookupBarcodeBtn = document.getElementById('lookup-barcode-btn');
    this.nutriScoreButtons = Array.from(document.querySelectorAll('.nutri-score-filter'));
    this.productCategoriesContainer = document.getElementById('product-categories');
    this.productsCount = document.getElementById('products-count');
    this.productsGrid = document.getElementById('products-grid');
    this.productQuickChips = document.getElementById('product-quick-chips');

    // Food log elements
    this.foodLogDate = document.getElementById('foodlog-date');
    this.calorieLimitAlert = document.getElementById('calorie-limit-alert');
    this.calCard = document.getElementById('cal-card');
    this.calText = document.getElementById('cal-text');
    this.calBar = document.getElementById('cal-bar');
    this.proText = document.getElementById('pro-text');
    this.proBar = document.getElementById('pro-bar');
    this.carbText = document.getElementById('carb-text');
    this.carbBar = document.getElementById('carb-bar');
    this.fatText = document.getElementById('fat-text');
    this.fatBar = document.getElementById('fat-bar');
    this.loggedItemsHeading = document.getElementById('logged-items-heading');
    this.clearFoodLogBtn = document.getElementById('clear-foodlog');
    this.loggedItemsList = document.getElementById('logged-items-list');
    this.weeklyChartEl = document.getElementById('weekly-chart');
    this.quickLogBtns = Array.from(document.querySelectorAll('.quick-log-btn'));
  }

  /**
   * Bind all DOM event listeners and connect them to App callbacks
   * @param {Object} handlers
   */
  bindEvents(handlers) {
    this.handlers = handlers;

    // Responsive sidebar drawer
    const openSidebar = () => {
      this.sidebar?.classList.add('open');
      this.sidebarOverlay?.classList.add('active');
    };
    const closeSidebar = () => {
      this.sidebar?.classList.remove('open');
      this.sidebarOverlay?.classList.remove('active');
    };
    this.headerMenuBtn?.addEventListener('click', openSidebar);
    this.sidebarCloseBtn?.addEventListener('click', closeSidebar);
    this.sidebarOverlay?.addEventListener('click', closeSidebar);

    // Sidebar navigation links
    this.navLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const route = link.dataset.route || '/home';
        closeSidebar();
        this.handlers.onNavigate?.(route);
      });
    });

    // Home: Debounced meal search
    this.searchInput?.addEventListener('input', () => {
      clearTimeout(this.searchDebounceTimer);
      this.searchDebounceTimer = setTimeout(() => {
        this.handlers.onMealSearch?.(this.searchInput.value.trim());
      }, 350);
    });

    // Home: Area filter pills (event delegation)
    this.areasFilterBar?.addEventListener('click', (e) => {
      const btn = e.target.closest('.area-filter-btn');
      if (!btn) return;
      const area = btn.dataset.area || '';
      this.handlers.onAreaFilter?.(area);
    });

    // Home: Category cards (event delegation)
    this.categoriesGrid?.addEventListener('click', (e) => {
      const card = e.target.closest('.category-card');
      if (!card) return;
      const category = card.dataset.category || '';
      this.handlers.onCategoryFilter?.(category);
    });
    this.categoriesGrid?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const card = e.target.closest('.category-card');
        if (!card) return;
        e.preventDefault();
        this.handlers.onCategoryFilter?.(card.dataset.category || '');
      }
    });

    // Home: View All categories toggle
    this.viewAllCategoriesBtn?.addEventListener('click', () => {
      this.showAllCategories = !this.showAllCategories;
      this.renderCategories(this.allCategories, this.activeCategory);
    });

    // Home: Grid / List view toggle
    this.gridViewBtn?.addEventListener('click', () => this.setViewMode('grid'));
    this.listViewBtn?.addEventListener('click', () => this.setViewMode('list'));

    // Home: Click meal card -> Meal Details
    this.recipesGrid?.addEventListener('click', (e) => {
      const resetBtn = e.target.closest('#reset-meal-filters-btn');
      if (resetBtn) {
        this.handlers.onResetMealFilters?.();
        return;
      }
      const retryBtn = e.target.closest('#retry-meals-btn');
      if (retryBtn) {
        this.handlers.onRetryMeals?.();
        return;
      }
      const card = e.target.closest('.recipe-card');
      if (!card) return;
      const mealId = card.dataset.mealId;
      if (mealId) {
        this.handlers.onSelectMeal?.(mealId);
      }
    });
    this.recipesGrid?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const card = e.target.closest('.recipe-card');
        if (!card) return;
        e.preventDefault();
        const mealId = card.dataset.mealId;
        if (mealId) this.handlers.onSelectMeal?.(mealId);
      }
    });

    // Meal Details: Back button
    this.backToMealsBtn?.addEventListener('click', () => {
      this.handlers.onNavigate?.('/home');
    });

    // Meal Details: Serving adjuster
    this.servingDecreaseBtn?.addEventListener('click', () => {
      this.currentServingsToLog = Math.max(0.5, Math.round((this.currentServingsToLog - 0.5) * 10) / 10);
      this.#updateServingSelectorUI();
    });
    this.servingIncreaseBtn?.addEventListener('click', () => {
      this.currentServingsToLog = Math.min(10, Math.round((this.currentServingsToLog + 0.5) * 10) / 10);
      this.#updateServingSelectorUI();
    });

    // Meal Details: Log This Meal
    this.logMealBtn?.addEventListener('click', () => {
      if (!this.currentMeal) return;
      this.handlers.onLogMeal?.(this.currentMeal, this.currentServingsToLog);
    });

    // Meal Details: Ingredient checkbox toggle
    this.ingredientsList?.addEventListener('change', (e) => {
      const checkbox = e.target.closest('.ingredient-checkbox');
      if (!checkbox) return;
      const labelSpan = checkbox.closest('.ingredient-row')?.querySelector('.ingredient-text');
      if (labelSpan) {
        labelSpan.classList.toggle('ingredient-checked', checkbox.checked);
      }
    });

    // Meal Details: Optional USDA API key configuration
    this.nutritionContainer?.addEventListener('click', (e) => {
      const btn = e.target.closest('#configure-usda-btn');
      if (btn) {
        this.handlers.onConfigureUsdaKey?.();
      }
    });

    // Product Scanner: Search by name
    const triggerProductSearch = () => {
      const q = this.productSearchInput?.value.trim() || '';
      if (!q) {
        this.showToast('Please enter a product name to search', 'info');
        this.productSearchInput?.focus();
        return;
      }
      this.handlers.onProductSearch?.(q);
    };
    this.searchProductBtn?.addEventListener('click', triggerProductSearch);
    this.productSearchInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') triggerProductSearch();
    });

    // Product Scanner: Lookup by barcode
    const triggerBarcodeLookup = () => {
      const code = this.barcodeInput?.value.trim() || '';
      if (!code) {
        this.showToast('Please enter a barcode number', 'info');
        this.barcodeInput?.focus();
        return;
      }
      this.handlers.onBarcodeLookup?.(code);
    };
    this.lookupBarcodeBtn?.addEventListener('click', triggerBarcodeLookup);
    this.barcodeInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') triggerBarcodeLookup();
    });

    // Product Scanner: Quick search chips
    this.productQuickChips?.addEventListener('click', (e) => {
      const chip = e.target.closest('.quick-chip');
      if (!chip) return;
      if (chip.dataset.barcode) {
        if (this.barcodeInput) this.barcodeInput.value = chip.dataset.barcode;
        this.handlers.onBarcodeLookup?.(chip.dataset.barcode);
      } else if (chip.dataset.query) {
        if (this.productSearchInput) this.productSearchInput.value = chip.dataset.query;
        this.handlers.onProductSearch?.(chip.dataset.query);
      }
    });

    // Product Scanner: Nutri-Score filter buttons
    this.nutriScoreButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeNutriGrade = (btn.dataset.grade || '').toLowerCase();
        this.#updateNutriScoreButtons();
        this.renderProducts(this.currentProducts);
      });
    });

    // Product Scanner: Category buttons
    if (this.productCategoriesContainer) {
      this.productCategoriesContainer.innerHTML = renderProductCategories();
      this.productCategoriesContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('.product-category-btn');
        if (!btn) return;
        this.handlers.onProductCategory?.(btn.dataset.categoryId, btn.dataset.categoryName);
      });
    }

    // Product Scanner: Log Product button & Product details modal
    this.productsGrid?.addEventListener('click', (e) => {
      const logBtn = e.target.closest('.log-product-btn');
      if (logBtn) {
        e.stopPropagation();
        const barcode = logBtn.dataset.barcode;
        const product = this.currentProducts.find((p) => p.barcode === barcode);
        if (product) {
          this.handlers.onLogProduct?.(product, 1);
        }
        return;
      }

      const openTarget = e.target.closest('.product-card-open');
      if (openTarget) {
        const card = openTarget.closest('.product-card');
        const barcode = card?.dataset.barcode;
        const product = this.currentProducts.find((p) => p.barcode === barcode);
        if (product) {
          this.openProductModal(product);
        }
      }
    });

    // Food Log: Remove single item
    this.loggedItemsList?.addEventListener('click', (e) => {
      const removeBtn = e.target.closest('.remove-log-item-btn');
      if (!removeBtn) return;
      const entryId = removeBtn.dataset.entryId;
      if (entryId) {
        this.handlers.onRemoveLogItem?.(entryId);
      }
    });

    // Food Log: Clear all items
    this.clearFoodLogBtn?.addEventListener('click', () => {
      this.handlers.onClearFoodLog?.();
    });

    // Food Log: Quick actions
    this.quickLogBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'meals') {
          this.handlers.onNavigate?.('/home');
        } else if (action === 'scanner') {
          this.handlers.onNavigate?.('/scanner');
        } else if (action === 'custom') {
          this.openCustomEntryModal();
        }
      });
    });
  }

  // ==================== LOADING & NAVIGATION ====================

  showAppLoading() {
    this.loadingOverlay?.classList.remove('loading');
  }

  hideAppLoading() {
    this.loadingOverlay?.classList.add('loading');
  }

  /**
   * Toggle visible page sections, update page header, and highlight sidebar link
   * @param {'home'|'meal'|'scanner'|'foodlog'} routeName
   */
  showView(routeName) {
    const isHome = routeName === 'home';
    const isMeal = routeName === 'meal';
    const isScanner = routeName === 'scanner';
    const isFoodLog = routeName === 'foodlog';

    const setVis = (el, visible) => {
      if (el) el.style.display = visible ? '' : 'none';
    };

    setVis(this.sections.searchFilters, isHome);
    setVis(this.sections.mealCategories, isHome);
    setVis(this.sections.allRecipes, isHome);
    setVis(this.sections.mealDetails, isMeal);
    setVis(this.sections.products, isScanner);
    setVis(this.sections.foodlog, isFoodLog);

    const headerCopy = {
      home: {
        title: 'Meals & Recipes',
        subtitle: 'Discover delicious and nutritious recipes tailored for you',
      },
      meal: {
        title: 'Recipe Details',
        subtitle: 'Full ingredients, step-by-step instructions, and nutrition facts',
      },
      scanner: {
        title: 'Product Scanner',
        subtitle: 'Search packaged foods by name or barcode to inspect nutrition',
      },
      foodlog: {
        title: 'Food Log',
        subtitle: 'Track and monitor your daily calories and macronutrient goals',
      },
    }[routeName] || { title: 'NutriPlan', subtitle: '' };

    if (this.headerTitle) this.headerTitle.textContent = headerCopy.title;
    if (this.headerSubtitle) this.headerSubtitle.textContent = headerCopy.subtitle;

    // Highlight active sidebar nav item
    const activeRoute = isMeal ? '/home' : `/${routeName}`;
    this.navLinks.forEach((link) => {
      const isActive = link.dataset.route === activeRoute;
      link.classList.toggle('bg-emerald-50', isActive);
      link.classList.toggle('text-emerald-700', isActive);
      link.classList.toggle('text-gray-600', !isActive);
      link.classList.toggle('hover:bg-gray-50', !isActive);
      const label = link.querySelector('.nav-label');
      if (label) {
        label.classList.toggle('font-semibold', isActive);
        label.classList.toggle('font-medium', !isActive);
      }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  updateFoodLogNavBadge(count) {
    if (!this.foodLogNavBadge) return;
    if (count > 0) {
      this.foodLogNavBadge.textContent = String(count);
      this.foodLogNavBadge.style.display = 'inline-flex';
    } else {
      this.foodLogNavBadge.style.display = 'none';
    }
  }

  // ==================== HOME PAGE RENDERING ====================

  renderAreas(areas, activeArea = '') {
    this.allAreas = areas;
    this.activeArea = activeArea;
    if (!this.areasFilterBar) return;
    // Display top 18 active cuisines cleanly in the horizontal pill bar
    const visibleAreas = areas.slice(0, 18);
    if (activeArea && !visibleAreas.includes(activeArea)) {
      visibleAreas.unshift(activeArea);
    }
    this.areasFilterBar.innerHTML = renderAreaPills(visibleAreas, activeArea);
  }

  renderCategories(categories, activeCategory = '') {
    this.allCategories = categories;
    this.activeCategory = activeCategory;
    if (!this.categoriesGrid) return;

    const displayed = this.showAllCategories ? categories : categories.slice(0, 12);
    this.categoriesGrid.innerHTML = displayed
      .map((cat) => renderCategoryCard(cat, cat.name.toLowerCase() === activeCategory.toLowerCase()))
      .join('');

    if (this.viewAllCategoriesBtn) {
      if (categories.length <= 12) {
        this.viewAllCategoriesBtn.style.display = 'none';
      } else {
        this.viewAllCategoriesBtn.style.display = '';
        this.viewAllCategoriesBtn.innerHTML = this.showAllCategories
          ? 'Show Less <i class="fa-solid fa-chevron-up text-xs"></i>'
          : `View All (${categories.length}) <i class="fa-solid fa-chevron-right text-xs"></i>`;
      }
    }
  }

  setViewMode(mode) {
    this.viewMode = mode === 'list' ? 'list' : 'grid';
    if (this.gridViewBtn && this.listViewBtn) {
      const isGrid = this.viewMode === 'grid';
      this.gridViewBtn.className = isGrid
        ? 'px-3 py-1.5 bg-white rounded-md shadow-sm cursor-pointer'
        : 'px-3 py-1.5 cursor-pointer';
      this.listViewBtn.className = !isGrid
        ? 'px-3 py-1.5 bg-white rounded-md shadow-sm cursor-pointer'
        : 'px-3 py-1.5 cursor-pointer';
      this.gridViewBtn.querySelector('i')?.classList.toggle('text-gray-700', isGrid);
      this.gridViewBtn.querySelector('i')?.classList.toggle('text-gray-500', !isGrid);
      this.listViewBtn.querySelector('i')?.classList.toggle('text-gray-700', !isGrid);
      this.listViewBtn.querySelector('i')?.classList.toggle('text-gray-500', isGrid);
    }
    if (this.currentMeals.length > 0) {
      this.renderMeals(this.currentMeals, { keepHeading: true });
    }
  }

  showMealsLoading() {
    if (!this.recipesGrid) return;
    this.recipesGrid.className = 'grid grid-cols-4 gap-5';
    this.recipesGrid.innerHTML = renderSkeletonCards(8);
    if (this.recipesCount) {
      this.recipesCount.textContent = 'Loading recipes...';
    }
  }

  showMealsError(message) {
    if (!this.recipesGrid) return;
    this.recipesGrid.className = 'grid grid-cols-1 gap-5';
    this.recipesGrid.innerHTML = renderErrorState(message, 'retry-meals-btn');
    if (this.recipesCount) {
      this.recipesCount.textContent = 'Failed to load recipes';
    }
  }

  renderMeals(meals, { heading = 'All Recipes', subtitle = '', keepHeading = false } = {}) {
    this.currentMeals = meals;
    if (!this.recipesGrid) return;

    if (!keepHeading && this.recipesHeading) {
      this.recipesHeading.textContent = heading;
    }

    if (this.recipesCount) {
      const countText = `Showing ${meals.length} ${meals.length === 1 ? 'recipe' : 'recipes'}`;
      this.recipesCount.textContent = subtitle ? `${countText} • ${subtitle}` : countText;
    }

    if (!meals.length) {
      this.recipesGrid.className = 'grid grid-cols-1 gap-5';
      this.recipesGrid.innerHTML = renderEmptyState({
        icon: 'fa-utensils',
        title: 'No recipes found',
        subtitle: 'Try another search term, category, or cuisine filter.',
        actionLabel: 'Show All Recipes',
        actionId: 'reset-meal-filters-btn',
      });
      return;
    }

    this.recipesGrid.className =
      this.viewMode === 'list' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'grid grid-cols-4 gap-5';

    this.recipesGrid.innerHTML = meals.map((meal) => renderMealCard(meal, this.viewMode)).join('');
  }

  clearSearchInput() {
    if (this.searchInput) this.searchInput.value = '';
  }

  // ==================== MEAL DETAILS RENDERING ====================

  showMealDetailsLoading() {
    if (this.mealDetailTitle) this.mealDetailTitle.textContent = 'Loading recipe...';
    if (this.ingredientsList) this.ingredientsList.innerHTML = renderLoadingSpinner('Loading ingredients...');
    if (this.instructionsList) this.instructionsList.innerHTML = renderLoadingSpinner('Loading instructions...');
    if (this.nutritionContainer) this.nutritionContainer.innerHTML = renderLoadingSpinner('Analyzing nutrition...');
  }

  renderMealDetails(meal, nutrition, hasUsdaKey = false) {
    this.currentMeal = meal;
    this.currentServingsToLog = 1;
    this.#updateServingSelectorUI();

    const nut = nutrition || meal.getNutrition();
    const ps = nut.perServing;

    // Hero section
    if (this.mealDetailImage) {
      this.mealDetailImage.src = meal.thumbnail || '';
      this.mealDetailImage.alt = meal.name;
    }
    if (this.mealDetailTitle) {
      this.mealDetailTitle.textContent = meal.name;
    }
    if (this.mealDetailBadges) {
      const badges = [
        `<span class="px-3 py-1 bg-emerald-500 text-white text-sm font-semibold rounded-full">${escapeHtml(meal.category)}</span>`,
      ];
      if (meal.area) {
        badges.push(
          `<span class="px-3 py-1 bg-blue-500 text-white text-sm font-semibold rounded-full">${escapeHtml(meal.area)}</span>`
        );
      }
      meal.tags.slice(0, 3).forEach((tag) => {
        badges.push(
          `<span class="px-3 py-1 bg-purple-500 text-white text-sm font-semibold rounded-full">${escapeHtml(tag)}</span>`
        );
      });
      this.mealDetailBadges.innerHTML = badges.join('');
    }
    if (this.heroPrepTime) {
      this.heroPrepTime.textContent = `${meal.estimatedPrepMinutes} min`;
    }
    if (this.heroServings) {
      this.heroServings.textContent = `${nut.servings} servings`;
    }
    if (this.heroCalories) {
      this.heroCalories.textContent = `${ps.calories} cal/serving`;
    }
    if (this.logMealBtn) {
      this.logMealBtn.dataset.mealId = meal.id;
    }

    // Ingredients
    if (this.ingredientsCount) {
      this.ingredientsCount.textContent = `${meal.ingredients.length} ${meal.ingredients.length === 1 ? 'item' : 'items'}`;
    }
    if (this.ingredientsList) {
      if (meal.ingredients.length === 0) {
        this.ingredientsList.innerHTML = `<p class="text-sm text-gray-500 col-span-full">No ingredients listed for this recipe.</p>`;
      } else {
        this.ingredientsList.innerHTML = meal.ingredients
          .map(
            (item) => `
            <label class="ingredient-row flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-emerald-50 transition-colors cursor-pointer">
              <input type="checkbox" class="ingredient-checkbox w-5 h-5 text-emerald-600 rounded border-gray-300 cursor-pointer" />
              <span class="ingredient-text text-gray-700 text-sm">
                ${item.measure ? `<span class="font-medium text-gray-900">${escapeHtml(item.measure)}</span> ` : ''}${escapeHtml(item.ingredient)}
              </span>
            </label>
          `
          )
          .join('');
      }
    }

    // Instructions
    if (this.instructionsList) {
      if (meal.instructions.length === 0) {
        this.instructionsList.innerHTML = `<p class="text-sm text-gray-500">No preparation steps available.</p>`;
      } else {
        this.instructionsList.innerHTML = meal.instructions
          .map(
            (step, idx) => `
            <div class="flex gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors">
              <div class="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
                ${idx + 1}
              </div>
              <p class="text-gray-700 leading-relaxed pt-1.5 text-sm md:text-base">${escapeHtml(step)}</p>
            </div>
          `
          )
          .join('');
      }
    }

    // Video section
    if (this.videoContainer) {
      const embedUrl = meal.youtubeEmbedUrl;
      if (embedUrl) {
        this.videoContainer.innerHTML = `
          <div class="relative aspect-video rounded-xl overflow-hidden bg-gray-100">
            <iframe
              src="${escapeHtml(embedUrl)}"
              title="${escapeHtml(meal.name)} Video Tutorial"
              class="absolute inset-0 w-full h-full"
              frameborder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen
            ></iframe>
          </div>
          <div class="mt-3 flex justify-end">
            <a
              href="${escapeHtml(meal.youtube)}"
              target="_blank"
              rel="noopener noreferrer"
              class="text-xs font-medium text-red-600 hover:underline flex items-center gap-1.5"
            >
              <i class="fa-brands fa-youtube"></i>
              Open video on YouTube
            </a>
          </div>
        `;
      } else {
        this.videoContainer.innerHTML = `
          <div class="flex flex-col items-center justify-center py-10 px-4 bg-gray-50 rounded-xl text-center">
            <i class="fa-solid fa-video-slash text-3xl text-gray-300 mb-2"></i>
            <p class="text-sm font-medium text-gray-600">No video tutorial available for this recipe</p>
            ${
              meal.source
                ? `<a href="${escapeHtml(meal.source)}" target="_blank" rel="noopener noreferrer" class="mt-2 text-xs font-semibold text-emerald-600 hover:underline">View Original Recipe Source <i class="fa-solid fa-arrow-up-right-from-square ml-1"></i></a>`
                : ''
            }
          </div>
        `;
      }
    }

    // Nutrition facts
    if (this.nutritionContainer) {
      this.nutritionContainer.innerHTML = renderNutritionFacts(nut, hasUsdaKey);
    }
  }

  #updateServingSelectorUI() {
    if (this.servingCountValue) {
      this.servingCountValue.textContent = String(this.currentServingsToLog);
    }
  }

  // ==================== PRODUCT SCANNER RENDERING ====================

  showProductsLoading(message = 'Searching packaged products...') {
    if (!this.productsGrid) return;
    this.productsGrid.innerHTML = renderLoadingSpinner(message);
    if (this.productsCount) {
      this.productsCount.textContent = message;
    }
  }

  showProductsError(message) {
    if (!this.productsGrid) return;
    this.productsGrid.innerHTML = renderErrorState(message, 'retry-products-btn');
    if (this.productsCount) {
      this.productsCount.textContent = 'Search error';
    }
  }

  resetNutriScoreFilter() {
    this.activeNutriGrade = '';
    this.#updateNutriScoreButtons();
  }

  #updateNutriScoreButtons() {
    this.nutriScoreButtons.forEach((btn) => {
      const grade = (btn.dataset.grade || '').toLowerCase();
      const isActive = grade === this.activeNutriGrade;
      btn.classList.toggle('nutri-filter-active', isActive);
    });
  }

  renderProducts(products, { label = '' } = {}) {
    this.currentProducts = products;
    if (!this.productsGrid) return;

    const filtered = this.activeNutriGrade
      ? products.filter((p) => p.nutritionGrade === this.activeNutriGrade)
      : products;

    if (this.productsCount) {
      if (label && !this.activeNutriGrade) {
        this.productsCount.textContent = label;
      } else if (this.activeNutriGrade) {
        this.productsCount.textContent = `Showing ${filtered.length} of ${products.length} products (Nutri-Score ${this.activeNutriGrade.toUpperCase()})`;
      } else {
        this.productsCount.textContent = `Showing ${filtered.length} ${filtered.length === 1 ? 'product' : 'products'}`;
      }
    }

    if (!filtered.length) {
      this.productsGrid.innerHTML = renderEmptyState({
        icon: 'fa-barcode',
        title: products.length > 0 ? `No Nutri-Score ${this.activeNutriGrade.toUpperCase()} products in results` : 'No products found',
        subtitle:
          products.length > 0
            ? 'Select "All" Nutri-Score to view all matched products.'
            : 'Try searching by product name (e.g., Nutella, Pepsi) or entering a valid EAN/UPC barcode (e.g., 3017620422003).',
      });
      return;
    }

    this.productsGrid.innerHTML = filtered.map((p) => renderProductCard(p)).join('');
  }

  openProductModal(product) {
    const grade = product.nutriScoreMeta;
    const html = `
      <div class="text-left">
        <div class="flex items-center gap-4 mb-4">
          ${
            product.image
              ? `<img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" class="w-20 h-20 object-contain rounded-xl bg-gray-50 p-1 border border-gray-200" />`
              : ''
          }
          <div class="min-w-0">
            <p class="text-xs font-semibold text-emerald-600">${escapeHtml(product.brand)}</p>
            <h4 class="text-base font-bold text-gray-900">${escapeHtml(product.name)}</h4>
            <p class="text-xs text-gray-500 mt-1">Barcode: ${escapeHtml(product.barcode || 'N/A')}</p>
            ${
              grade
                ? `<span class="inline-block mt-1 px-2 py-0.5 rounded text-xs font-bold text-white ${grade.bg}">Nutri-Score ${grade.label}</span>`
                : ''
            }
          </div>
        </div>

        <div class="bg-gray-50 rounded-xl p-4 mb-4">
          <p class="text-xs font-semibold text-gray-500 uppercase mb-3">Nutrition Facts (per 100g)</p>
          <div class="grid grid-cols-2 gap-2 text-sm">
            <div class="flex justify-between p-2 bg-white rounded-lg"><span>Calories</span><strong>${product.nutrients.calories} kcal</strong></div>
            <div class="flex justify-between p-2 bg-white rounded-lg"><span>Protein</span><strong>${product.nutrients.protein}g</strong></div>
            <div class="flex justify-between p-2 bg-white rounded-lg"><span>Carbs</span><strong>${product.nutrients.carbs}g</strong></div>
            <div class="flex justify-between p-2 bg-white rounded-lg"><span>Fat</span><strong>${product.nutrients.fat}g</strong></div>
            <div class="flex justify-between p-2 bg-white rounded-lg"><span>Sugar</span><strong>${product.nutrients.sugar}g</strong></div>
            <div class="flex justify-between p-2 bg-white rounded-lg"><span>Fiber</span><strong>${product.nutrients.fiber}g</strong></div>
          </div>
        </div>

        <div class="flex items-center justify-between gap-3">
          <label for="swal-product-portions" class="text-sm font-medium text-gray-700">Portion (× 100g):</label>
          <input id="swal-product-portions" type="number" min="0.25" max="10" step="0.25" value="1" class="w-24 px-3 py-1.5 border border-gray-300 rounded-lg text-sm text-center" />
        </div>
      </div>
    `;

    if (window.Swal) {
      window.Swal.fire({
        html,
        showCancelButton: true,
        confirmButtonText: '<i class="fa-solid fa-plus-circle mr-1"></i> Log Product',
        confirmButtonColor: '#059669',
        cancelButtonText: 'Close',
        preConfirm: () => {
          const val = parseFloat(document.getElementById('swal-product-portions')?.value);
          return Number.isFinite(val) && val > 0 ? val : 1;
        },
      }).then((result) => {
        if (result.isConfirmed) {
          this.handlers.onLogProduct?.(product, result.value);
        }
      });
    } else {
      this.handlers.onLogProduct?.(product, 1);
    }
  }

  // ==================== FOOD LOG RENDERING ====================

  renderFoodLog(summary, weeklyDays, formattedDate) {
    if (this.foodLogDate) {
      this.foodLogDate.textContent = formattedDate;
    }

    const { entries, totals, targets, percentages, exceeded, overCalories } = summary;
    this.updateFoodLogNavBadge(entries.length);

    // Highlight calorie limit exceeded alert
    if (this.calorieLimitAlert) {
      if (exceeded.calories) {
        this.calorieLimitAlert.style.display = 'flex';
        this.calorieLimitAlert.innerHTML = `
          <i class="fa-solid fa-triangle-exclamation text-red-600 text-lg shrink-0"></i>
          <div class="text-sm">
            <strong class="text-red-700">Daily Calorie Limit Exceeded!</strong>
            <span class="text-red-600"> You are <strong>+${overCalories} kcal</strong> over your ${targets.calories} kcal daily target.</span>
          </div>
        `;
      } else {
        this.calorieLimitAlert.style.display = 'none';
      }
    }

    // Calories progress card
    if (this.calCard) {
      this.calCard.classList.toggle('calorie-exceeded-card', exceeded.calories);
    }
    if (this.calText) {
      this.calText.textContent = `${totals.calories} / ${targets.calories} kcal (${percentages.calories}%)`;
      this.calText.classList.toggle('text-red-600', exceeded.calories);
      this.calText.classList.toggle('font-bold', exceeded.calories);
    }
    if (this.calBar) {
      this.calBar.style.width = `${Math.min(100, percentages.calories)}%`;
      this.calBar.classList.toggle('calorie-exceeded-bar', exceeded.calories);
    }

    // Protein progress
    if (this.proText) {
      this.proText.textContent = `${totals.protein} / ${targets.protein} g (${percentages.protein}%)`;
    }
    if (this.proBar) {
      this.proBar.style.width = `${Math.min(100, percentages.protein)}%`;
    }

    // Carbs progress
    if (this.carbText) {
      this.carbText.textContent = `${totals.carbs} / ${targets.carbs} g (${percentages.carbs}%)`;
    }
    if (this.carbBar) {
      this.carbBar.style.width = `${Math.min(100, percentages.carbs)}%`;
    }

    // Fat progress
    if (this.fatText) {
      this.fatText.textContent = `${totals.fat} / ${targets.fat} g (${percentages.fat}%)`;
    }
    if (this.fatBar) {
      this.fatBar.style.width = `${Math.min(100, percentages.fat)}%`;
    }

    // Logged items list
    if (this.loggedItemsHeading) {
      this.loggedItemsHeading.textContent = `Logged Items (${entries.length})`;
    }
    if (this.clearFoodLogBtn) {
      this.clearFoodLogBtn.style.display = entries.length > 0 ? '' : 'none';
    }
    if (this.loggedItemsList) {
      this.loggedItemsList.innerHTML =
        entries.length > 0 ? entries.map((item) => renderLoggedItemRow(item)).join('') : renderEmptyFoodLog();
    }

    // Weekly Plotly Chart
    this.renderWeeklyChart(weeklyDays, targets.calories);
  }

  renderWeeklyChart(weeklyDays, calorieTarget = 2000) {
    if (!this.weeklyChartEl) return;

    if (typeof window.Plotly === 'undefined') {
      return;
    }

    const labels = weeklyDays.map((d) => d.label);
    const calories = weeklyDays.map((d) => d.calories);
    const barColors = calories.map((c) => (c > calorieTarget ? '#ef4444' : '#10b981'));

    this.weeklyChartEl.innerHTML = '';

    const data = [
      {
        type: 'bar',
        name: 'Calories (kcal)',
        x: labels,
        y: calories,
        marker: {
          color: barColors,
          borderRadius: 6,
        },
        hovertemplate: '<b>%{x}</b><br>%{y} kcal<extra></extra>',
      },
      {
        type: 'scatter',
        mode: 'lines',
        name: `Daily Target (${calorieTarget} kcal)`,
        x: labels,
        y: labels.map(() => calorieTarget),
        line: {
          color: '#6366f1',
          width: 2,
          dash: 'dash',
        },
        hoverinfo: 'skip',
      },
    ];

    const layout = {
      margin: { t: 24, r: 20, b: 36, l: 48 },
      paper_bgcolor: 'transparent',
      plot_bgcolor: 'transparent',
      font: { family: 'Inter, sans-serif', size: 12, color: '#4b5563' },
      showlegend: true,
      legend: { orientation: 'h', y: 1.14, x: 0 },
      yaxis: {
        title: 'kcal',
        rangemode: 'tozero',
        gridcolor: '#e5e7eb',
      },
      xaxis: {
        gridcolor: 'transparent',
      },
    };

    try {
      window.Plotly.newPlot(this.weeklyChartEl, data, layout, {
        responsive: true,
        displayModeBar: false,
      });
    } catch (err) {
      console.warn('Plotly chart render skipped:', err.message);
    }
  }

  // ==================== MODALS & TOASTS ====================

  openCustomEntryModal() {
    if (!window.Swal) return;

    window.Swal.fire({
      title: 'Add Custom Food Entry',
      html: `
        <div class="text-left space-y-3">
          <div>
            <label class="block text-xs font-semibold text-gray-600 mb-1">Food Name *</label>
            <input id="custom-name" type="text" placeholder="e.g., Greek Yogurt Bowl" class="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-gray-600 mb-1">Calories (kcal) *</label>
              <input id="custom-cal" type="number" min="0" placeholder="320" class="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-gray-600 mb-1">Protein (g)</label>
              <input id="custom-pro" type="number" min="0" step="0.1" placeholder="18" class="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-gray-600 mb-1">Carbs (g)</label>
              <input id="custom-carb" type="number" min="0" step="0.1" placeholder="35" class="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-gray-600 mb-1">Fat (g)</label>
              <input id="custom-fat" type="number" min="0" step="0.1" placeholder="9" class="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Add to Food Log',
      confirmButtonColor: '#059669',
      preConfirm: () => {
        const name = document.getElementById('custom-name')?.value.trim();
        const calories = Number(document.getElementById('custom-cal')?.value);
        const protein = Number(document.getElementById('custom-pro')?.value) || 0;
        const carbs = Number(document.getElementById('custom-carb')?.value) || 0;
        const fat = Number(document.getElementById('custom-fat')?.value) || 0;

        if (!name) {
          window.Swal.showValidationMessage('Please enter a food name');
          return false;
        }
        if (!Number.isFinite(calories) || calories < 0) {
          window.Swal.showValidationMessage('Please enter a valid calorie amount');
          return false;
        }

        return {
          type: 'custom',
          name,
          subtitle: 'Custom entry',
          calories,
          protein,
          carbs,
          fat,
        };
      },
    }).then((result) => {
      if (result.isConfirmed && result.value) {
        this.handlers.onAddCustomEntry?.(result.value);
      }
    });
  }

  async confirmAction({ title, text, confirmText = 'Confirm' }) {
    if (!window.Swal) {
      return window.confirm(`${title}\n${text}`);
    }
    const res = await window.Swal.fire({
      title,
      text,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      confirmButtonText: confirmText,
    });
    return res.isConfirmed;
  }

  async promptUsdaApiKey(currentKey = '') {
    if (!window.Swal) return null;
    const res = await window.Swal.fire({
      title: 'USDA Nutrition API Key',
      html: `
        <p class="text-sm text-gray-600 mb-3">
          Optionally enter your free <a href="https://fdc.nal.usda.gov/api-key-signup.html" target="_blank" rel="noopener noreferrer" class="text-emerald-600 underline">USDA FoodData Central API key</a>
          to analyze recipes live via <code>/api/nutrition/analyze</code>. Leave empty to use built-in ingredient estimation.
        </p>
      `,
      input: 'text',
      inputValue: currentKey,
      inputPlaceholder: 'Enter USDA API key (optional)',
      showCancelButton: true,
      confirmButtonText: 'Save Key',
      confirmButtonColor: '#059669',
    });
    return res.isConfirmed ? res.value : null;
  }

  showToast(message, icon = 'success') {
    if (window.Swal) {
      window.Swal.fire({
        toast: true,
        position: 'top-end',
        icon,
        title: message,
        showConfirmButton: false,
        timer: 2600,
        timerProgressBar: true,
      });
      return;
    }

    // Fallback DOM toast
    const toast = document.createElement('div');
    toast.className = 'toast-notification fixed bottom-5 right-5 z-50 bg-gray-900 text-white text-sm px-4 py-3 rounded-xl shadow-lg';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }
}
