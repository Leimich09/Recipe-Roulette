const mongoose = require('mongoose');

const recipeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  ingredients: [{
    type: String,
    required: true
  }],
  steps: {
    type: String,
    required: true
  },
  prepTime: {
    type: String,
    default: '30 min'
  },
  difficulty: {
    type: String,
    enum: ['fácil', 'media', 'difícil'],
    default: 'media'
  },
  imageUrl: {
    type: String,
    default: 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=400'
  },
  isFavorite: {
    type: Boolean,
    default: false
  },
  madeIt: {
    type: Boolean,
    default: false
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Recipe', recipeSchema);