const API_URL = 'https://recipe-backend-vp76.onrender.com';

let allRecipes = [];
let currentUser = null;

// Verificar autenticación al cargar
window.addEventListener('DOMContentLoaded', () => {
    checkAuth();
});

// Verificar si el usuario está autenticado
function checkAuth() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (!token || !user) {
        window.location.href = 'login.html';
        return;
    }
    
    currentUser = JSON.parse(user);
    document.getElementById('userName').textContent = `Hola, ${currentUser.name}`;
    
    loadAllRecipes();
}

// Cerrar sesión
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
}

// Obtener token de autorización
function getAuthHeader() {
    const token = localStorage.getItem('token');
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    };
}

// Cargar todas las recetas
async function loadAllRecipes() {
    try {
        showLoading();
        const response = await fetch(`${API_URL}/recipes`, {
            headers: getAuthHeader()
        });
        
        if (response.status === 401) {
            logout();
            return;
        }
        
        if (!response.ok) {
            throw new Error('Error al cargar recetas');
        }
        
        allRecipes = await response.json();
        displayRecipes(allRecipes);
        
        document.getElementById('searchInput').value = '';
    } catch (error) {
        console.error('Error:', error);
        showError('No se pudieron cargar las recetas. Verifica tu conexión.');
    }
}

// Obtener receta aleatoria
async function getRandomRecipe() {
    try {
        const response = await fetch(`${API_URL}/recipes/random`, {
            headers: getAuthHeader()
        });
        
        if (response.status === 401) {
            logout();
            return;
        }
        
        if (!response.ok) {
            const data = await response.json();
            alert(data.error || 'No se pudo obtener una receta aleatoria');
            return;
        }
        
        const recipe = await response.json();
        showRecipeDetail(recipe);
    } catch (error) {
        console.error('Error:', error);
        alert('Error al obtener receta aleatoria');
    }
}

// Buscar recetas por ingredientes
async function searchRecipes() {
    const searchInput = document.getElementById('searchInput');
    const ingredients = searchInput.value.trim();
    
    if (!ingredients) {
        alert('Por favor ingresa al menos un ingrediente');
        return;
    }
    
    try {
        showLoading();
        const response = await fetch(
            `${API_URL}/recipes/search?ingredients=${encodeURIComponent(ingredients)}`,
            { headers: getAuthHeader() }
        );
        
        if (response.status === 401) {
            logout();
            return;
        }
        
        if (!response.ok) {
            throw new Error('Error en la búsqueda');
        }
        
        const recipes = await response.json();
        displayRecipes(recipes);
        
        if (recipes.length === 0) {
            showEmptyState('No se encontraron recetas con esos ingredientes');
        }
    } catch (error) {
        console.error('Error:', error);
        showError('Error al buscar recetas');
    }
}

// Manejar Enter en búsqueda
function handleSearchEnter(event) {
    if (event.key === 'Enter') {
        searchRecipes();
    }
}

// Agregar nueva receta
async function addRecipe(event) {
    event.preventDefault();
    
    const name = document.getElementById('recipeName').value;
    const ingredientsStr = document.getElementById('recipeIngredients').value;
    const steps = document.getElementById('recipeSteps').value;
    const prepTime = document.getElementById('recipePrepTime').value;
    const difficulty = document.getElementById('recipeDifficulty').value;
    const imageUrl = document.getElementById('recipeImage').value;
    
    const ingredients = ingredientsStr.split(',').map(ing => ing.trim());
    
    const newRecipe = {
        name,
        ingredients,
        steps,
        prepTime,
        difficulty,
        imageUrl: imageUrl || 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=400'
    };
    
    try {
        const response = await fetch(`${API_URL}/recipes`, {
            method: 'POST',
            headers: getAuthHeader(),
            body: JSON.stringify(newRecipe)
        });
        
        if (response.status === 401) {
            logout();
            return;
        }
        
        if (!response.ok) {
            throw new Error('Error al crear receta');
        }
        
        closeAddModal();
        loadAllRecipes();
        
        alert('Receta creada exitosamente');
    } catch (error) {
        console.error('Error:', error);
        alert('Error al crear la receta');
    }
}

// Actualizar receta
async function updateRecipe(id, updates) {
    try {
        const response = await fetch(`${API_URL}/recipes/${id}`, {
            method: 'PUT',
            headers: getAuthHeader(),
            body: JSON.stringify(updates)
        });
        
        if (response.status === 401) {
            logout();
            return;
        }
        
        if (!response.ok) {
            throw new Error('Error al actualizar receta');
        }
        
        loadAllRecipes();
    } catch (error) {
        console.error('Error:', error);
        alert('Error al actualizar la receta');
    }
}

// Eliminar receta
async function deleteRecipe(id) {
    if (!confirm('¿Estás segura de eliminar esta receta?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/recipes/${id}`, {
            method: 'DELETE',
            headers: getAuthHeader()
        });
        
        if (response.status === 401) {
            logout();
            return;
        }
        
        if (!response.ok) {
            throw new Error('Error al eliminar receta');
        }
        
        loadAllRecipes();
        alert('Receta eliminada exitosamente');
    } catch (error) {
        console.error('Error:', error);
        alert('Error al eliminar la receta');
    }
}

// Mostrar recetas en el grid
function displayRecipes(recipes) {
    const container = document.getElementById('recipesContainer');
    
    if (recipes.length === 0) {
        showEmptyState('No hay recetas disponibles. ¡Agrega tu primera receta!');
        return;
    }
    
    const html = `
        <div class="recipes-grid">
            ${recipes.map(recipe => `
                <div class="recipe-card" onclick='showRecipeDetail(${JSON.stringify(recipe).replace(/'/g, "&#39;")})'>
                    <img src="${recipe.imageUrl}" alt="${recipe.name}" class="recipe-image" 
                         onerror="this.src='https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=400'">
                    <div class="recipe-content">
                        <h3 class="recipe-title">${recipe.name}</h3>
                        <div class="recipe-meta">
                            <span class="meta-tag time">
                                <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <circle cx="12" cy="12" r="10"/>
                                    <polyline points="12 6 12 12 16 14"/>
                                </svg>
                                ${recipe.prepTime}
                            </span>
                            <span class="meta-tag difficulty">
                                <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <line x1="12" y1="20" x2="12" y2="10"/>
                                    <line x1="18" y1="20" x2="18" y2="4"/>
                                    <line x1="6" y1="20" x2="6" y2="16"/>
                                </svg>
                                ${recipe.difficulty}
                            </span>
                            ${recipe.isFavorite ? `<span class="meta-tag favorite">
                                <svg class="meta-icon" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2">
                                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                                </svg>
                                Favorita
                            </span>` : ''}
                            ${recipe.madeIt ? `<span class="meta-tag made">
                                <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polyline points="20 6 9 17 4 12"/>
                                </svg>
                                Ya la hice
                            </span>` : ''}
                        </div>
                        <div class="recipe-ingredients">
                            ${recipe.ingredients.slice(0, 4).map(ing => 
                                `<span class="ingredient-tag">${ing}</span>`
                            ).join('')}
                            ${recipe.ingredients.length > 4 ? 
                                `<span class="ingredient-tag">+${recipe.ingredients.length - 4} más</span>` : ''}
                        </div>
                        <div class="recipe-actions">
                            <button class="action-btn favorite-btn ${recipe.isFavorite ? 'active' : ''}" 
                                    onclick="event.stopPropagation(); updateRecipe('${recipe._id}', {isFavorite: ${!recipe.isFavorite}})">
                                <svg class="action-icon" viewBox="0 0 24 24" fill="${recipe.isFavorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                                </svg>
                                Favorita
                            </button>
                            <button class="action-btn made-btn ${recipe.madeIt ? 'active' : ''}" 
                                    onclick="event.stopPropagation(); updateRecipe('${recipe._id}', {madeIt: ${!recipe.madeIt}})">
                                <svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polyline points="20 6 9 17 4 12"/>
                                </svg>
                                La hice
                            </button>
                            <button class="action-btn delete-btn" 
                                    onclick="event.stopPropagation(); deleteRecipe('${recipe._id}')">
                                <svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polyline points="3 6 5 6 21 6"/>
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    
    container.innerHTML = html;
}

// Mostrar detalle de receta
function showRecipeDetail(recipe) {
    document.getElementById('detailTitle').textContent = recipe.name;
    document.getElementById('detailImage').src = recipe.imageUrl;
    
    document.getElementById('detailMeta').innerHTML = `
        <span class="meta-tag time">
            <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
            </svg>
            ${recipe.prepTime}
        </span>
        <span class="meta-tag difficulty">
            <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="20" x2="12" y2="10"/>
                <line x1="18" y1="20" x2="18" y2="4"/>
                <line x1="6" y1="20" x2="6" y2="16"/>
            </svg>
            ${recipe.difficulty}
        </span>
        ${recipe.isFavorite ? '<span class="meta-tag favorite">Favorita</span>' : ''}
        ${recipe.madeIt ? '<span class="meta-tag made">Ya la hice</span>' : ''}
    `;
    
    document.getElementById('detailIngredients').innerHTML = recipe.ingredients
        .map(ing => `<span class="ingredient-tag">${ing}</span>`)
        .join('');
    
    document.getElementById('detailSteps').textContent = recipe.steps;
    
    document.getElementById('detailModal').classList.add('active');
}

// Funciones para modales
function openAddModal() {
    document.getElementById('addModal').classList.add('active');
    document.getElementById('addRecipeForm').reset();
}

function closeAddModal() {
    document.getElementById('addModal').classList.remove('active');
}

function closeDetailModal() {
    document.getElementById('detailModal').classList.remove('active');
}

window.onclick = function(event) {
    const addModal = document.getElementById('addModal');
    const detailModal = document.getElementById('detailModal');
    
    if (event.target === addModal) {
        closeAddModal();
    }
    if (event.target === detailModal) {
        closeDetailModal();
    }
}

// Funciones de utilidad para UI
function showLoading() {
    document.getElementById('recipesContainer').innerHTML = 
        '<div class="loading">Cargando recetas...</div>';
}

function showError(message) {
    document.getElementById('recipesContainer').innerHTML = 
        `<div class="empty-state">
            <h3>Error</h3>
            <p>${message}</p>
        </div>`;
}

function showEmptyState(message) {
    document.getElementById('recipesContainer').innerHTML = 
        `<div class="empty-state">
            <h3>No hay recetas</h3>
            <p>${message}</p>
        </div>`;
}
