# NutriPlan

A Food, Nutrition & Fitness Planner web application for browsing recipes, inspecting meal nutrition, scanning packaged food products, and tracking daily calorie and macro intake.

## Features

- **Home (`/home`)**
  - Displays 25 recipes fetched from the NutriPlan API.
  - Search by recipe name and filter by **Category** (Pasta, Beef, Vegan, etc.) or **Area/Cuisine** (Egyptian, Italian, etc.).
  - Grid and list view toggle.
- **Meal Details (`/meal/:id`)**
  - Full recipe details including image, category, cuisine, ingredients checklist, step-by-step instructions, and embedded YouTube tutorial.
  - Nutritional breakdown (Calories, Protein, Carbs, Fat, Fiber, Sugar, Saturated Fat, Cholesterol, Sodium) with optional USDA API key support.
  - **Log This Meal** button with serving selector and instant toast feedback.
- **Product Scanner (`/scanner`)**
  - Search packaged products by **product name** (e.g., Pepsi, Nutella) or **barcode** (e.g., `3017620422003`).
  - Filter by Nutri-Score (A–E) or product category.
  - View nutrition facts and log products directly to the Food Log.
- **Food Log (`/foodlog`)**
  - Persisted in `localStorage`.
  - Tracks daily **Calories, Protein, Carbs, and Fat** against daily targets with progress bars and highlights when the daily calorie limit is exceeded.
  - Remove individual items, clear the log, add custom entries, and view a 7-day calorie chart.

## Project Structure

```text
NutriPlan/
├── index.html
├── package.json
├── server.js
└── src/
    ├── css/
    │   ├── index.css
    │   └── style.css
    ├── images/
    │   └── favicon.png
    └── js/
        ├── main.js
        ├── App.js
        ├── models/
        │   ├── Meal.js
        │   └── Product.js
        ├── router/
        │   └── Router.js
        ├── services/
        │   ├── ApiService.js
        │   └── NutritionEstimator.js
        ├── state/
        │   └── FoodLogManager.js
        └── ui/
            ├── UIController.js
            └── components.js
```

## Running Locally

```bash
npm start
```

Then open [http://127.0.0.1:5500/home](http://127.0.0.1:5500/home) in your browser.
