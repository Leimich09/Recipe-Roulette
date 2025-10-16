require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const User = require('./models/User');
const Recipe = require('./models/Recipe');
const auth = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Conectar a MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Conectado a MongoDB Atlas'))
  .catch(err => console.error('Error conectando a MongoDB:', err));

// ============ AUTH ENDPOINTS ============

// Register
app.post('/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    // Validaciones
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Todos los campos son requeridos' });
    }
    
    if (password.length < 6) {
      return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
    }
    
    // Verificar si el usuario ya existe
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'El email ya está registrado' });
    }
    
    // Crear usuario
    const user = new User({ name, email, password });
    await user.save();
    
    const recetasIniciales = [
      {
        name: 'Pasta con Ajo y Aceite',
        ingredients: ['pasta', 'ajo', 'aceite de oliva', 'perejil', 'queso parmesano'],
        steps: '1. Cocina la pasta según las instrucciones del paquete.\n2. Mientras tanto, calienta aceite de oliva en una sartén y sofríe el ajo picado.\n3. Escurre la pasta y mézclala con el aceite de ajo.\n4. Agrega perejil fresco y queso parmesano al gusto.\n5. Sirve caliente.',
        prepTime: '20 min',
        difficulty: 'fácil',
        imageUrl: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400',
        userId: user._id
      },
      {
        name: 'Ensalada César',
        ingredients: ['lechuga romana', 'pollo', 'crutones', 'queso parmesano', 'aderezo césar'],
        steps: '1. Lava y corta la lechuga romana.\n2. Cocina el pollo a la plancha y córtalo en tiras.\n3. En un bowl, mezcla la lechuga con el aderezo césar.\n4. Agrega el pollo, crutones y queso parmesano.\n5. Mezcla bien y sirve inmediatamente.',
        prepTime: '25 min',
        difficulty: 'fácil',
        imageUrl: 'https://images.unsplash.com/photo-1546793665-c74683f339c1?w=400',
        userId: user._id
      },
      {
        name: 'Tortilla de Huevo con Vegetales',
        ingredients: ['huevos', 'pimiento', 'cebolla', 'tomate', 'queso', 'sal', 'pimienta'],
        steps: '1. Pica finamente los vegetales (pimiento, cebolla, tomate).\n2. Bate los huevos en un bowl y sazona con sal y pimienta.\n3. Sofríe los vegetales en una sartén con un poco de aceite.\n4. Vierte los huevos batidos sobre los vegetales.\n5. Cocina a fuego medio hasta que cuaje, agrega queso rallado.\n6. Dobla por la mitad y sirve caliente.',
        prepTime: '15 min',
        difficulty: 'fácil',
        imageUrl: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=400',
        userId: user._id
      }
    ];

    // Insertar las recetas iniciales
    await Recipe.insertMany(recetasIniciales);

    // Generar token
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    
    res.status(201).json({
      message: 'Usuario registrado exitosamente',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Error al registrar usuario' });
  }
});

// Login
app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son requeridos' });
    }
    
    // Buscar usuario
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }
    
    // Verificar password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }
    
    // Generar token
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    
    res.json({
      message: 'Login exitoso',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

// ============ RECIPE ENDPOINTS (PROTEGIDOS) ============

// Obtener todas las recetas del usuario
app.get('/recipes', auth, async (req, res) => {
  try {
    const recipes = await Recipe.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(recipes);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener recetas' });
  }
});

// Obtener receta aleatoria del usuario
app.get('/recipes/random', auth, async (req, res) => {
  try {
    const recipes = await Recipe.find({ userId: req.userId });
    
    if (recipes.length === 0) {
      return res.status(404).json({ error: 'No tienes recetas disponibles' });
    }
    
    const randomIndex = Math.floor(Math.random() * recipes.length);
    res.json(recipes[randomIndex]);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener receta aleatoria' });
  }
});

// Buscar recetas por ingredientes
app.get('/recipes/search', auth, async (req, res) => {
  try {
    const ingredientesBuscados = req.query.ingredients.toLowerCase().split(',').map(i => i.trim());
    
    const recipes = await Recipe.find({ userId: req.userId });
    
    const recetasFiltradas = recipes.filter(recipe => {
      return ingredientesBuscados.some(ing => 
        recipe.ingredients.some(recipeIng => 
          recipeIng.toLowerCase().includes(ing)
        )
      );
    });
    
    res.json(recetasFiltradas);
  } catch (error) {
    res.status(400).json({ error: 'Parámetro ingredients requerido' });
  }
});

// Obtener receta específica
app.get('/recipes/:id', auth, async (req, res) => {
  try {
    const recipe = await Recipe.findOne({ _id: req.params.id, userId: req.userId });
    
    if (!recipe) {
      return res.status(404).json({ error: 'Receta no encontrada' });
    }
    
    res.json(recipe);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener la receta' });
  }
});

// Crear nueva receta
app.post('/recipes', auth, async (req, res) => {
  try {
    const { name, ingredients, steps, prepTime, difficulty, imageUrl } = req.body;
    
    if (!name || !ingredients || !steps) {
      return res.status(400).json({ 
        error: 'Los campos name, ingredients y steps son requeridos' 
      });
    }
    
    const recipe = new Recipe({
      name,
      ingredients,
      steps,
      prepTime: prepTime || '30 min',
      difficulty: difficulty || 'media',
      imageUrl: imageUrl || 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=400',
      userId: req.userId
    });
    
    await recipe.save();
    res.status(201).json(recipe);
  } catch (error) {
    res.status(500).json({ error: 'Error al crear la receta' });
  }
});

// Actualizar receta
app.put('/recipes/:id', auth, async (req, res) => {
  try {
    const recipe = await Recipe.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!recipe) {
      return res.status(404).json({ error: 'Receta no encontrada' });
    }
    
    res.json(recipe);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar la receta' });
  }
});

// Eliminar receta
app.delete('/recipes/:id', auth, async (req, res) => {
  try {
    const recipe = await Recipe.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    
    if (!recipe) {
      return res.status(404).json({ error: 'Receta no encontrada' });
    }
    
    res.json({ message: 'Receta eliminada exitosamente', recipe });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar la receta' });
  }
});

// Health check
app.get('/', (req, res) => {
  res.json({
    message: 'Recipe Roulette API',
    version: '2.0.0',
    status: 'running'
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});