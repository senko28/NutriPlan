import { ApiService } from './services/ApiService.js';
import { FoodLogManager } from './state/FoodLogManager.js';
import { Router } from './router/Router.js';
import { UIController } from './ui/UIController.js';

/**
 * App
 * Main application coordinator wiring ApiService, FoodLogManager, Router, and UIController.
 */
export class App {
  constructor() {
    this.api = new ApiService();
    this.foodLog = new FoodLogManager();
    this.ui = new UIController();
    this.router = new Router((route) => this.#handleRouteChange(route));

    this.state = {
      homeLoaded: false,
      scannerLoaded: false,
      activeCategory: '',
      activeArea: '',
      searchQuery: '',
      currentMealId: null,
      lastMealRequestId: 0,
      lastHomeRequestId: 0,
      lastProductRequestId: 0,
    };
  }

  /**
   * Bootstrap the NutriPlan application
   */
  async init() {
    this.ui.showAppLoading();

    this.ui.bindEvents({
      onNavigate: (path) => this.router.navigate(path),
      onMealSearch: (query) => this.#handleMealSearch(query),
      onCategoryFilter: (category) => this.#handleCategoryFilter(category),
      onAreaFilter: (area) => this.#handleAreaFilter(area),
      onResetMealFilters: () => this.#resetHomeFilters(),
      onRetryMeals: () => this.#reloadCurrentHomeFilter(),
      onSelectMeal: (mealId) => this.router.navigate(`/meal/${encodeURIComponent(mealId)}`),
      onLogMeal: (meal, servings) => this.#handleLogMeal(meal, servings),
      onConfigureUsdaKey: () => this.#handleConfigureUsdaKey(),
      onProductSearch: (query) => this.#handleProductSearch(query),
      onBarcodeLookup: (code) => this.#handleBarcodeLookup(code),
      onProductCategory: (catId, catName) => this.#handleProductCategory(catId, catName),
      onLogProduct: (product, portions) => this.#handleLogProduct(product, portions),
      onRemoveLogItem: (entryId) => this.#handleRemoveLogItem(entryId),
      onClearFoodLog: () => this.#handleClearFoodLog(),
      onAddCustomEntry: (entry) => this.#handleAddCustomEntry(entry),
    });

    // Reactively update Food Log UI & badge whenever localStorage state changes
    this.foodLog.subscribe((summary) => {
      this.ui.updateFoodLogNavBadge(summary.entries.length);
      if (this.router.currentRoute?.name === 'foodlog') {
        this.ui.renderFoodLog(
          summary,
          this.foodLog.getWeeklyOverview(),
          this.foodLog.getFormattedToday()
        );
      }
    });

    // Initialize sidebar Food Log badge from persisted localStorage
    this.ui.updateFoodLogNavBadge(this.foodLog.getEntries().length);

    // Start client-side router (handles initial URL & Back/Forward navigation)
    this.router.start();

    // Hide loading overlay smoothly once initial view begins/completes
    setTimeout(() => this.ui.hideAppLoading(), 250);
  }

  // ==================== ROUTING ====================

  async #handleRouteChange(route) {
    this.ui.showView(route.name);

    switch (route.name) {
      case 'home':
        await this.#enterHomePage();
        break;
      case 'meal':
        await this.#enterMealDetailsPage(route.params.id);
        break;
      case 'scanner':
        await this.#enterScannerPage();
        break;
      case 'foodlog':
        this.#enterFoodLogPage();
        break;
      default:
        this.router.navigate('/home', { replace: true });
    }
  }

  // ==================== HOME PAGE (/home) ====================

  async #enterHomePage() {
    if (this.state.homeLoaded) return;
    this.state.homeLoaded = true;

    this.ui.showMealsLoading();

    try {
      const [categories, areas, meals] = await Promise.all([
        this.api.getMealCategories(),
        this.api.getMealAreas(),
        this.api.getInitialMeals(25),
      ]);

      this.ui.renderCategories(categories, this.state.activeCategory);
      this.ui.renderAreas(areas, this.state.activeArea);
      this.ui.renderMeals(meals, { heading: 'All Recipes' });
    } catch (err) {
      this.state.homeLoaded = false;
      console.error('Failed to initialize Home page:', err);
      this.ui.showMealsError(err.message);
    } finally {
      this.ui.hideAppLoading();
    }
  }

  async #handleMealSearch(query) {
    this.state.searchQuery = query;
    this.state.activeCategory = '';
    this.state.activeArea = '';
    this.ui.renderCategories(this.ui.allCategories, '');
    this.ui.renderAreas(this.ui.allAreas, '');

    if (!query) {
      await this.#loadInitialMeals();
      return;
    }

    const reqId = ++this.state.lastHomeRequestId;
    this.ui.showMealsLoading();

    try {
      const meals = await this.api.searchMeals(query, 25);
      if (reqId !== this.state.lastHomeRequestId) return;
      this.ui.renderMeals(meals, {
        heading: `Search: "${query}"`,
        subtitle: 'Filtered by search',
      });
    } catch (err) {
      if (reqId !== this.state.lastHomeRequestId) return;
      this.ui.showMealsError(err.message);
    }
  }

  async #handleCategoryFilter(category) {
    const isSame = this.state.activeCategory.toLowerCase() === category.toLowerCase();
    this.state.activeCategory = isSame ? '' : category;
    this.state.activeArea = '';
    this.state.searchQuery = '';
    this.ui.clearSearchInput();
    this.ui.renderCategories(this.ui.allCategories, this.state.activeCategory);
    this.ui.renderAreas(this.ui.allAreas, '');

    if (!this.state.activeCategory) {
      await this.#loadInitialMeals();
      return;
    }

    const reqId = ++this.state.lastHomeRequestId;
    this.ui.showMealsLoading();

    try {
      const meals = await this.api.filterMeals({
        category: this.state.activeCategory,
        limit: 25,
      });
      if (reqId !== this.state.lastHomeRequestId) return;
      this.ui.renderMeals(meals, {
        heading: `${this.state.activeCategory} Recipes`,
        subtitle: `Category: ${this.state.activeCategory}`,
      });
    } catch (err) {
      if (reqId !== this.state.lastHomeRequestId) return;
      this.ui.showMealsError(err.message);
    }
  }

  async #handleAreaFilter(area) {
    const nextArea = area && this.state.activeArea.toLowerCase() === area.toLowerCase() ? '' : area;
    this.state.activeArea = nextArea;
    this.state.activeCategory = '';
    this.state.searchQuery = '';
    this.ui.clearSearchInput();
    this.ui.renderAreas(this.ui.allAreas, this.state.activeArea);
    this.ui.renderCategories(this.ui.allCategories, '');

    if (!this.state.activeArea) {
      await this.#loadInitialMeals();
      return;
    }

    const reqId = ++this.state.lastHomeRequestId;
    this.ui.showMealsLoading();

    try {
      const meals = await this.api.filterMeals({
        area: this.state.activeArea,
        limit: 25,
      });
      if (reqId !== this.state.lastHomeRequestId) return;
      this.ui.renderMeals(meals, {
        heading: `${this.state.activeArea} Cuisine`,
        subtitle: `Area: ${this.state.activeArea}`,
      });
    } catch (err) {
      if (reqId !== this.state.lastHomeRequestId) return;
      this.ui.showMealsError(err.message);
    }
  }

  async #resetHomeFilters() {
    this.state.activeCategory = '';
    this.state.activeArea = '';
    this.state.searchQuery = '';
    this.ui.clearSearchInput();
    this.ui.renderCategories(this.ui.allCategories, '');
    this.ui.renderAreas(this.ui.allAreas, '');
    await this.#loadInitialMeals();
  }

  async #reloadCurrentHomeFilter() {
    if (!this.ui.allCategories.length || !this.ui.allAreas.length) {
      this.state.homeLoaded = false;
      await this.#enterHomePage();
      return;
    }
    if (this.state.searchQuery) {
      await this.#handleMealSearch(this.state.searchQuery);
    } else if (this.state.activeCategory) {
      const cat = this.state.activeCategory;
      this.state.activeCategory = '';
      await this.#handleCategoryFilter(cat);
    } else if (this.state.activeArea) {
      const area = this.state.activeArea;
      this.state.activeArea = '';
      await this.#handleAreaFilter(area);
    } else {
      await this.#loadInitialMeals();
    }
  }

  async #loadInitialMeals() {
    const reqId = ++this.state.lastHomeRequestId;
    this.ui.showMealsLoading();
    try {
      const meals = await this.api.getInitialMeals(25);
      if (reqId !== this.state.lastHomeRequestId) return;
      this.ui.renderMeals(meals, { heading: 'All Recipes' });
    } catch (err) {
      if (reqId !== this.state.lastHomeRequestId) return;
      this.ui.showMealsError(err.message);
    }
  }

  // ==================== MEAL DETAILS PAGE (/meal/:id) ====================

  async #enterMealDetailsPage(mealId) {
    if (!mealId) {
      this.router.navigate('/home', { replace: true });
      return;
    }

    this.state.currentMealId = mealId;
    const reqId = ++this.state.lastMealRequestId;
    this.ui.showMealDetailsLoading();

    try {
      const meal = await this.api.getMealById(mealId);
      if (reqId !== this.state.lastMealRequestId) return;

      if (!meal) {
        this.ui.showToast('Meal not found. Redirecting to Home.', 'error');
        this.router.navigate('/home', { replace: true });
        return;
      }

      const nutrition = await this.api.getMealNutrition(meal);
      if (reqId !== this.state.lastMealRequestId) return;

      this.ui.renderMealDetails(meal, nutrition, Boolean(this.api.getUsdaApiKey()));
    } catch (err) {
      if (reqId !== this.state.lastMealRequestId) return;
      console.error('Failed to load meal details:', err);
      this.ui.showToast(err.message || 'Unable to load meal details', 'error');
      this.router.navigate('/home');
    } finally {
      this.ui.hideAppLoading();
    }
  }

  #handleLogMeal(meal, servings = 1) {
    const entry = meal.toLogEntry(servings);
    this.foodLog.addEntry(entry);

    const summary = this.foodLog.getDailySummary();
    if (summary.exceeded.calories) {
      this.ui.showToast(
        `Logged "${meal.name}" (+${entry.calories} kcal) — Daily calorie target exceeded!`,
        'warning'
      );
    } else {
      this.ui.showToast(`Logged "${meal.name}" (+${entry.calories} kcal) to Food Log!`, 'success');
    }
  }

  async #handleConfigureUsdaKey() {
    const newKey = await this.ui.promptUsdaApiKey(this.api.getUsdaApiKey());
    if (newKey === null) return;

    this.api.setUsdaApiKey(newKey);
    this.ui.showToast(
      newKey.trim() ? 'USDA API key saved. Re-analyzing recipe...' : 'USDA API key cleared.',
      'info'
    );

    if (this.state.currentMealId) {
      await this.#enterMealDetailsPage(this.state.currentMealId);
    }
  }

  // ==================== PRODUCT SCANNER PAGE (/scanner) ====================

  async #enterScannerPage() {
    this.ui.hideAppLoading();
    if (this.state.scannerLoaded) return;
    this.state.scannerLoaded = true;

    // Preload popular packaged products so the scanner page is immediately interactive
    await this.#handleProductSearch('nutella', { silentEmpty: true });
  }

  async #handleProductSearch(query, { silentEmpty = false } = {}) {
    const reqId = ++this.state.lastProductRequestId;
    this.ui.resetNutriScoreFilter();
    this.ui.showProductsLoading(`Searching for "${query}"...`);

    try {
      const { products, total } = await this.api.searchProducts(query, 24);
      if (reqId !== this.state.lastProductRequestId) return;

      this.ui.renderProducts(products, {
        label: `Found ${products.length} products${total > products.length ? ` (of ${total.toLocaleString()})` : ''} for "${query}"`,
      });
    } catch (err) {
      if (reqId !== this.state.lastProductRequestId) return;
      if (!silentEmpty) {
        this.ui.showProductsError(err.message);
      }
    }
  }

  async #handleBarcodeLookup(code) {
    const reqId = ++this.state.lastProductRequestId;
    this.ui.resetNutriScoreFilter();
    this.ui.showProductsLoading(`Looking up barcode ${code}...`);

    try {
      const product = await this.api.getProductByBarcode(code);
      if (reqId !== this.state.lastProductRequestId) return;

      if (!product) {
        this.ui.renderProducts([], { label: `No product found for barcode "${code}"` });
        this.ui.showToast(`No product matched barcode ${code}`, 'warning');
        return;
      }

      this.ui.renderProducts([product], {
        label: `Matched barcode ${product.barcode}: ${product.name}`,
      });
      this.ui.showToast(`Found "${product.name}"!`, 'success');
    } catch (err) {
      if (reqId !== this.state.lastProductRequestId) return;
      this.ui.showProductsError(err.message);
    }
  }

  async #handleProductCategory(categoryId, categoryName) {
    const reqId = ++this.state.lastProductRequestId;
    this.ui.resetNutriScoreFilter();
    this.ui.showProductsLoading(`Loading ${categoryName} products...`);

    try {
      const { products } = await this.api.getProductsByCategory(categoryId, categoryName, 24);
      if (reqId !== this.state.lastProductRequestId) return;

      this.ui.renderProducts(products, {
        label: `Showing ${products.length} ${categoryName} products`,
      });
    } catch (err) {
      if (reqId !== this.state.lastProductRequestId) return;
      this.ui.showProductsError(err.message);
    }
  }

  #handleLogProduct(product, portions = 1) {
    const entry = product.toLogEntry(portions);
    this.foodLog.addEntry(entry);

    const summary = this.foodLog.getDailySummary();
    if (summary.exceeded.calories) {
      this.ui.showToast(
        `Logged "${product.name}" (+${entry.calories} kcal) — Daily calorie target exceeded!`,
        'warning'
      );
    } else {
      this.ui.showToast(`Logged "${product.name}" (+${entry.calories} kcal) to Food Log!`, 'success');
    }
  }

  // ==================== FOOD LOG PAGE (/foodlog) ====================

  #enterFoodLogPage() {
    this.ui.hideAppLoading();
    const summary = this.foodLog.getDailySummary();
    const weekly = this.foodLog.getWeeklyOverview();
    this.ui.renderFoodLog(summary, weekly, this.foodLog.getFormattedToday());
  }

  #handleRemoveLogItem(entryId) {
    const removed = this.foodLog.removeEntry(entryId);
    if (removed) {
      this.ui.showToast('Item removed from Food Log', 'info');
    }
  }

  async #handleClearFoodLog() {
    const confirmed = await this.ui.confirmAction({
      title: 'Clear Today’s Food Log?',
      text: 'All meals and products logged today will be permanently removed.',
      confirmText: 'Yes, Clear All',
    });

    if (confirmed) {
      this.foodLog.clearToday();
      this.ui.showToast('Today’s food log cleared', 'info');
    }
  }

  #handleAddCustomEntry(entry) {
    const saved = this.foodLog.addEntry(entry);
    this.ui.showToast(`Logged "${saved.name}" (+${saved.calories} kcal)`, 'success');
  }
}
