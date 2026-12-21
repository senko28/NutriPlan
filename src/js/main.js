import { App } from './App.js';

/**
 * NutriPlan - Main Entry Point
 * Initializes the modular OOP application once the DOM is ready.
 */
document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  window.__nutriPlanApp = app;
  app.init();
});
