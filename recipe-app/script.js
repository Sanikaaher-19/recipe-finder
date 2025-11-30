// Recipe Finder Bachelor Edition - JavaScript Logic

// TheMealDB API base URL
const API_BASE = 'https://www.themealdb.com/api/json/v1/1';

// Global variables
let userIngredients = [];
let currentMode = null;
let trendingRecipes = JSON.parse(localStorage.getItem('trendingRecipes')) || {};
let userFavorites = JSON.parse(localStorage.getItem('userFavorites')) || [];
let shoppingList = [];
let selectedIngredients = new Set();
let selectedCuisine = '';
let exactMatch = false;

// Ingredient categories
const ingredientCategories = {
    vegetables: ['Onion', 'Garlic', 'Tomato', 'Potato', 'Carrot', 'Spinach', 'Broccoli', 'Cauliflower', 'Capsicum', 'Cucumber'],
    pulses: ['Lentils', 'Chickpeas', 'Kidney Beans', 'Black Beans', 'Peas', 'Mung Beans'],
    spices: ['Cumin', 'Coriander', 'Turmeric', 'Chili Powder', 'Garam Masala', 'Cardamom', 'Cinnamon', 'Cloves'],
    dairy: ['Milk', 'Cheese', 'Yogurt', 'Butter', 'Cream', 'Paneer'],
    grains: ['Rice', 'Wheat Flour', 'Bread', 'Pasta', 'Oats', 'Quinoa']
};

// DOM elements
const ingredientInput = document.getElementById('ingredient-input');
const searchBtn = document.getElementById('search-btn');
const suggestionsDiv = document.getElementById('suggestions');
const recipesContainer = document.getElementById('recipes-container');
const vegToggle = document.getElementById('veg-toggle');

const generatePlanBtn = document.getElementById('generate-plan-btn');
const mealPlanDiv = document.getElementById('meal-plan');
const trendingRecipesDiv = document.getElementById('trending-recipes');
const shoppingListUl = document.querySelector('.shopping-list');
const loginBtn = document.getElementById('login-btn');
const logoutBtn = document.getElementById('logout-btn');
const userInfoDiv = document.getElementById('user-info');
const recipeCountDiv = document.getElementById('recipe-count');

// Modal elements
const shoppingListModal = document.getElementById('shopping-list-modal');
const mealPlannerModal = document.getElementById('meal-planner-modal');
const shoppingListNav = document.getElementById('shopping-list-nav');
const mealPlannerNav = document.getElementById('meal-planner-nav');
const closeShoppingList = document.getElementById('close-shopping-list');
const closeMealPlanner = document.getElementById('close-meal-planner');
const clearShoppingListBtn = document.getElementById('clear-shopping-list');

// Navbar mode buttons
const navModeBtns = document.querySelectorAll('.mode-btn-nav');

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadTrendingRecipes();
    populateIngredientCategories();
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    searchBtn.addEventListener('click', searchRecipes);
    ingredientInput.addEventListener('input', handleIngredientInput);
    ingredientInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') searchRecipes();
    });
    vegToggle.addEventListener('change', filterRecipes);
    generatePlanBtn.addEventListener('click', generateMealPlan);
    loginBtn.addEventListener('click', login);
    logoutBtn.addEventListener('click', logout);

    // New event listeners
    document.getElementById('sidebar-toggle').addEventListener('click', toggleSidebar);
    document.getElementById('cuisine-select').addEventListener('change', handleCuisineChange);
    document.getElementById('exact-match-toggle').addEventListener('change', handleExactMatchChange);

    // Navbar event listeners
    shoppingListNav.addEventListener('click', () => shoppingListModal.style.display = 'block');
    mealPlannerNav.addEventListener('click', () => mealPlannerModal.style.display = 'block');
    closeShoppingList.addEventListener('click', () => shoppingListModal.style.display = 'none');
    closeMealPlanner.addEventListener('click', () => mealPlannerModal.style.display = 'none');
    clearShoppingListBtn.addEventListener('click', clearShoppingList);

    // Navbar mode buttons
    navModeBtns.forEach(btn => btn.addEventListener('click', handleNavModeClick));

    // Close modals when clicking outside
    shoppingListModal.addEventListener('click', () => shoppingListModal.style.display = 'none');
    shoppingListModal.querySelector('.modal-content').addEventListener('click', (e) => e.stopPropagation());

    mealPlannerModal.addEventListener('click', () => mealPlannerModal.style.display = 'none');
    mealPlannerModal.querySelector('.modal-content').addEventListener('click', (e) => e.stopPropagation());
}

// Populate ingredient categories
function populateIngredientCategories() {
    Object.keys(ingredientCategories).forEach(category => {
        const container = document.getElementById(category);
        if (container) {
            ingredientCategories[category].forEach(ingredient => {
                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.id = `${category}-${ingredient.toLowerCase().replace(' ', '-')}`;
                checkbox.value = ingredient;
                checkbox.addEventListener('change', handleIngredientSelection);

                const label = document.createElement('label');
                label.htmlFor = checkbox.id;
                label.textContent = ingredient;

                const div = document.createElement('div');
                div.className = 'category-item';
                div.appendChild(checkbox);
                div.appendChild(label);

                container.appendChild(div);
            });
        }
    });
}

// Handle ingredient selection from categories
function handleIngredientSelection(e) {
    const ingredient = e.target.value;
    if (e.target.checked) {
        selectedIngredients.add(ingredient);
    } else {
        selectedIngredients.delete(ingredient);
    }
    updateIngredientInput();
    // Real-time recipe updates
    if (selectedIngredients.size > 0) {
        searchRecipes();
    }
}

// Update ingredient input field
function updateIngredientInput() {
    const allIngredients = [...userIngredients, ...Array.from(selectedIngredients)];
    ingredientInput.value = allIngredients.join(', ');
}

// Toggle sidebar visibility
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const toggleBtn = document.getElementById('sidebar-toggle');
    sidebar.classList.toggle('collapsed');
    toggleBtn.textContent = sidebar.classList.contains('collapsed') ? '☰ Show Filters' : '☰ Filters';
}

// Handle cuisine selection
function handleCuisineChange(e) {
    selectedCuisine = e.target.value;
    filterRecipes();
}

// Handle exact match toggle
function handleExactMatchChange(e) {
    exactMatch = e.target.checked;
    filterRecipes();
}

// Handle ingredient input for suggestions
async function handleIngredientInput() {
    const query = ingredientInput.value.trim().toLowerCase();
    if (query.length < 2) {
        suggestionsDiv.innerHTML = '';
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/list.php?i=list`);
        const data = await response.json();
        const ingredients = data.meals || [];

        const filteredIngredients = ingredients
            .filter(ing => ing.strIngredient.toLowerCase().includes(query))
            .slice(0, 5);

        displaySuggestions(filteredIngredients);
    } catch (error) {
        console.error('Error fetching ingredient suggestions:', error);
    }
}

// Display ingredient suggestions
function displaySuggestions(ingredients) {
    suggestionsDiv.innerHTML = '';
    ingredients.forEach(ing => {
        const div = document.createElement('div');
        div.className = 'suggestion-item';
        div.textContent = ing.strIngredient;
        div.addEventListener('click', () => {
            addIngredient(ing.strIngredient);
            suggestionsDiv.innerHTML = '';
        });
        suggestionsDiv.appendChild(div);
    });
}

// Add ingredient to user's list
function addIngredient(ingredient) {
    if (!userIngredients.includes(ingredient)) {
        userIngredients.push(ingredient);
        ingredientInput.value = userIngredients.join(', ');
    }
}

// Search recipes based on ingredients
async function searchRecipes() {
    const ingredients = ingredientInput.value.trim();
    if (!ingredients && !currentMode) {
        alert('Please enter ingredients or select a mode!');
        return;
    }

    userIngredients = ingredients.split(',').map(i => i.trim()).filter(i => i);

    try {
        let recipes = [];
        if (currentMode) {
            recipes = await getRecipesForMode(currentMode);
        } else {
            // Search by first ingredient, respecting cuisine if selected
            if (selectedCuisine) {
                const response = await fetch(`${API_BASE}/filter.php?c=${selectedCuisine}`);
                const data = await response.json();
                recipes = (data.meals || []).filter(recipe =>
                    recipe.strInstructions && recipe.strInstructions.toLowerCase().includes(userIngredients[0].toLowerCase()) ||
                    (recipe.strIngredient1 && recipe.strIngredient1.toLowerCase().includes(userIngredients[0].toLowerCase())) ||
                    (recipe.strIngredient2 && recipe.strIngredient2.toLowerCase().includes(userIngredients[0].toLowerCase())) ||
                    (recipe.strIngredient3 && recipe.strIngredient3.toLowerCase().includes(userIngredients[0].toLowerCase())) ||
                    (recipe.strIngredient4 && recipe.strIngredient4.toLowerCase().includes(userIngredients[0].toLowerCase())) ||
                    (recipe.strIngredient5 && recipe.strIngredient5.toLowerCase().includes(userIngredients[0].toLowerCase()))
                );
            } else {
                const response = await fetch(`${API_BASE}/filter.php?i=${userIngredients[0]}`);
                const data = await response.json();
                recipes = data.meals || [];
            }
        }

        displayRecipes(recipes);
    } catch (error) {
        console.error('Error searching recipes:', error);
        recipesContainer.innerHTML = '<p>Error loading recipes. Please try again.</p>';
    }
}

// Get recipes for specific modes
async function getRecipesForMode(mode) {
    let recipes = [];

    // Get base recipes based on cuisine or random
    if (selectedCuisine) {
        const response = await fetch(`${API_BASE}/filter.php?c=${selectedCuisine}`);
        const data = await response.json();
        recipes = data.meals || [];
    } else {
        recipes = await getRandomRecipes(15);
    }

    // Apply mode-specific filters
    switch (mode) {
        case 'broke':
            // Simple recipes with few ingredients
            recipes = recipes.filter(r => countIngredients(r) <= 5).slice(0, 15);
            break;
        case 'lazy':
            // Recipes with few steps (mock - could be improved with instruction length)
            recipes = recipes.slice(0, 10);
            break;
        case 'leftover':
            // Random for now, could be improved
            recipes = recipes.slice(0, 10);
            break;
        case 'quick':
            // 2-minute recipes (mock for now)
            recipes = recipes.slice(0, 10);
            break;
        case 'midnight':
            // Late-night snacks
            recipes = recipes.slice(0, 10);
            break;
        case 'cheap':
            // Very cheap recipes
            recipes = recipes.slice(0, 10);
            break;
        case 'gym':
            // High-protein recipes (chicken, eggs, etc.)
            recipes = recipes.filter(r => {
                for (let i = 1; i <= 20; i++) {
                    const ing = r[`strIngredient${i}`];
                    if (ing && (ing.toLowerCase().includes('chicken') || ing.toLowerCase().includes('beef') || ing.toLowerCase().includes('eggs') || ing.toLowerCase().includes('fish') || ing.toLowerCase().includes('turkey') || ing.toLowerCase().includes('lamb'))) {
                        return true;
                    }
                }
                return false;
            }).slice(0, 15);
            break;
    }

    // Apply ingredient filtering if ingredients are specified
    if (userIngredients.length > 0) {
        recipes = recipes.filter(recipe => {
            return userIngredients.some(ingredient =>
                recipe.strInstructions && recipe.strInstructions.toLowerCase().includes(ingredient.toLowerCase()) ||
                Array.from({length: 20}, (_, i) => recipe[`strIngredient${i + 1}`])
                    .some(ing => ing && ing.toLowerCase().includes(ingredient.toLowerCase()))
            );
        });
    }

    return recipes;
}

// Get random recipes
async function getRandomRecipes(count) {
    const promises = [];
    for (let i = 0; i < count; i++) {
        promises.push(fetch(`${API_BASE}/random.php`).then(response => response.json()).then(data => data.meals ? data.meals[0] : null).catch(error => {
            console.error('Error fetching random recipe:', error);
            return null;
        }));
    }
    const results = await Promise.all(promises);
    return results.filter(recipe => recipe !== null);
}

// Count ingredients in a recipe
function countIngredients(recipe) {
    let count = 0;
    for (let i = 1; i <= 20; i++) {
        if (recipe[`strIngredient${i}`]) count++;
    }
    return count;
}

// Display recipes
async function displayRecipes(recipes) {
    recipesContainer.innerHTML = '';

    if (!recipes || recipes.length === 0) {
        recipesContainer.innerHTML = '<p>No recipes found. Try different ingredients!</p>';
        return;
    }

    for (const recipe of recipes) {
        const recipeCard = await createRecipeCard(recipe);
        recipesContainer.appendChild(recipeCard);
    }
}

// Create recipe card
async function createRecipeCard(recipe) {
    const card = document.createElement('div');
    card.className = 'recipe-card';

    // Get full recipe details
    let fullRecipe = recipe;
    if (!recipe.strInstructions) {
        try {
            const response = await fetch(`${API_BASE}/lookup.php?i=${recipe.idMeal}`);
            const data = await response.json();
            fullRecipe = data.meals[0];
        } catch (error) {
            console.error('Error fetching full recipe:', error);
        }
    }

    const isVeg = checkIfVeg(fullRecipe);
    const isFavorite = userFavorites.includes(fullRecipe.idMeal);

    // Apply filters
    if (vegToggle.checked && !isVeg) return document.createElement('div'); // Skip non-veg
    if (selectedCuisine && fullRecipe.strArea !== selectedCuisine) return document.createElement('div'); // Skip non-matching cuisine

    // Exact match filter
    if (exactMatch && selectedIngredients.size > 0) {
        const recipeIngredients = [];
        for (let i = 1; i <= 20; i++) {
            const ingredient = fullRecipe[`strIngredient${i}`];
            if (ingredient) recipeIngredients.push(ingredient.toLowerCase());
        }
        const hasAllIngredients = Array.from(selectedIngredients).every(ing =>
            recipeIngredients.some(recipeIng => recipeIng.includes(ing.toLowerCase()))
        );
        if (!hasAllIngredients) return document.createElement('div'); // Skip if not exact match
    }

    card.innerHTML = `
        <img src="${fullRecipe.strMealThumb}" alt="${fullRecipe.strMeal}">
        <div class="recipe-header">
            <h3>${fullRecipe.strMeal}</h3>
            <div class="favorite-indicator ${isFavorite ? 'favorited' : ''}" onclick="toggleFavorite('${fullRecipe.idMeal}')">♥</div>
        </div>
        <p>${fullRecipe.strCategory} | ${isVeg ? 'Veg' : 'Non-Veg'}</p>
        <div class="ingredient-list">
            <h4>Ingredients:</h4>
            ${generateIngredientList(fullRecipe)}
        </div>
        <button onclick="showRecipeDetails('${fullRecipe.idMeal}')">View Recipe</button>
        <button onclick="embedYouTube('${fullRecipe.strMeal}')">Watch Tutorial</button>
    `;

    // Track trending
    trackRecipeView(fullRecipe.idMeal);

    return card;
}

// Check if recipe is vegetarian
function checkIfVeg(recipe) {
    const nonVegIngredients = ['chicken', 'beef', 'pork', 'fish', 'meat', 'lamb', 'turkey'];
    for (let i = 1; i <= 20; i++) {
        const ingredient = recipe[`strIngredient${i}`];
        if (ingredient && nonVegIngredients.some(nv => ingredient.toLowerCase().includes(nv))) {
            return false;
        }
    }
    return true;
}

// Generate ingredient list with availability
function generateIngredientList(recipe) {
    let html = '';
    for (let i = 1; i <= 20; i++) {
        const ingredient = recipe[`strIngredient${i}`];
        const measure = recipe[`strMeasure${i}`];
        if (ingredient) {
            const available = userIngredients.some(ui => ui.toLowerCase().includes(ingredient.toLowerCase()));
            const dotClass = available ? 'available' : 'missing';
            html += `<div class="ingredient-item"><span class="dot ${dotClass}"></span>${measure} ${ingredient}</div>`;
            if (!available) {
                addToShoppingList(ingredient);
            }
        }
    }
    return html;
}

// Add to shopping list
function addToShoppingList(ingredient) {
    if (!shoppingList.includes(ingredient)) {
        shoppingList.push(ingredient);
        updateShoppingListDisplay();
    }
}

// Update shopping list display
function updateShoppingListDisplay() {
    shoppingListUl.innerHTML = '';
    shoppingList.forEach(item => {
        const li = document.createElement('li');
        li.textContent = item;
        shoppingListUl.appendChild(li);
    });
}

// Clear shopping list
function clearShoppingList() {
    shoppingList = [];
    updateShoppingListDisplay();
    localStorage.removeItem('shoppingList'); // Optional: save to localStorage if needed
}

// Show recipe details
async function showRecipeDetails(id) {
    try {
        const response = await fetch(`${API_BASE}/lookup.php?i=${id}`);
        const data = await response.json();
        const recipe = data.meals[0];

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <span class="close">&times;</span>
                <h2>${recipe.strMeal}</h2>
                <img src="${recipe.strMealThumb}" alt="${recipe.strMeal}">
                <h3>Instructions:</h3>
                <p>${recipe.strInstructions}</p>
                <h3>YouTube Tutorial:</h3>
                <div id="youtube-embed"></div>
            </div>
        `;

        document.body.appendChild(modal);
        modal.style.display = 'block';
        embedYouTube(recipe);

        modal.querySelector('.close').addEventListener('click', () => modal.remove());
    } catch (error) {
        console.error('Error showing recipe details:', error);
    }
}

// Embed YouTube tutorial
function embedYouTube(recipe) {
    const embedDiv = document.getElementById('youtube-embed');
    if (embedDiv) {
        const recipeName = typeof recipe === 'string' ? recipe : recipe.strMeal;
        embedDiv.innerHTML = `<a href="https://www.youtube.com/results?search_query=${encodeURIComponent(recipeName + ' recipe')}" target="_blank" style="display: inline-block; padding: 10px 20px; background: #ff0000; color: white; text-decoration: none; border-radius: 5px;">Watch Tutorial on YouTube</a>`;
    }
}

// Add to favorites
function addToFavorites(id) {
    if (!userFavorites.includes(id)) {
        userFavorites.push(id);
        localStorage.setItem('userFavorites', JSON.stringify(userFavorites));
        alert('Added to favorites!');
    }
}

// Toggle favorite status
function toggleFavorite(id) {
    const index = userFavorites.indexOf(id);
    if (index > -1) {
        userFavorites.splice(index, 1);
    } else {
        userFavorites.push(id);
    }
    localStorage.setItem('userFavorites', JSON.stringify(userFavorites));
    // Update the UI
    const indicator = event.target;
    indicator.classList.toggle('favorited');
}

// Track recipe views for trending
function trackRecipeView(id) {
    trendingRecipes[id] = (trendingRecipes[id] || 0) + 1;
    localStorage.setItem('trendingRecipes', JSON.stringify(trendingRecipes));
}

// Load trending recipes
function loadTrendingRecipes() {
    const sorted = Object.entries(trendingRecipes)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    trendingRecipesDiv.innerHTML = '';
    sorted.forEach(([id, views]) => {
        const div = document.createElement('div');
        div.className = 'trending-item';
        div.textContent = `Recipe ${id}: ${views} views`;
        trendingRecipesDiv.appendChild(div);
    });
}

// Handle mode clicks (removed, as sidebar modes are gone)

// Handle navbar mode clicks
function handleNavModeClick(e) {
    const mode = e.target.dataset.mode;
    currentMode = mode;
    navModeBtns.forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    searchRecipes();
}

// Filter recipes (veg/non-veg)
function filterRecipes() {
    // Re-display current recipes with filter
    const currentRecipes = Array.from(recipesContainer.children).map(card => {
        return { id: card.querySelector('button').onclick.toString().match(/'([^']+)'/)[1] };
    });
    displayRecipes(currentRecipes);
}

// Generate meal plan
async function generateMealPlan() {
    mealPlanDiv.innerHTML = '';
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    for (const day of days) {
        const recipes = await getRandomRecipes(3); // Breakfast, Lunch, Dinner
        const dayDiv = document.createElement('div');
        dayDiv.className = 'day-plan';
        dayDiv.innerHTML = `<h4>${day}</h4>`;
        recipes.forEach(recipe => {
            dayDiv.innerHTML += `<p>${recipe.strMeal}</p>`;
        });
        mealPlanDiv.appendChild(dayDiv);
    }
}

// Firebase Auth (placeholder - user needs to add Firebase config)
function login() {
    // Placeholder for Firebase login
    alert('Firebase login not implemented yet. Please add Firebase config.');
}

function logout() {
    // Placeholder for Firebase logout
    alert('Firebase logout not implemented yet.');
}


