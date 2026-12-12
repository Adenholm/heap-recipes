import React, { useState } from 'react';
import '@/components/recipeCard/RecipeCard.css';
import { Link } from 'react-router-dom';
import ramenIcon from '@/assets/images/ramen-black.svg'; //placeholder and fallback image

interface RecipeCardProps {
    recipe: Recipe;
    isFavorite?: boolean;
    onToggleFavorite?: () => void;
}

const RecipeCard: React.FC<RecipeCardProps> = ({ recipe, isFavorite = false, onToggleFavorite }) => {
    const [imgSrc, setImgSrc] = useState(recipe.imageUrl || ramenIcon);

    return (
        <article className='recipe-card'>
            {onToggleFavorite && (
                <button
                    type="button"
                    className={`favorite-button${isFavorite ? ' selected' : ''}`}
                    aria-label={`${isFavorite ? 'Remove' : 'Add'} ${recipe.title} ${isFavorite ? 'from' : 'to'} favorites`}
                    aria-pressed={isFavorite}
                    onClick={() => onToggleFavorite()}
                >
                    {isFavorite ? '♥' : '♡'}
                </button>
            )}
            <Link to={"/recipe/" + recipe.id} className="recipe-card-link">
                <img
                    src={imgSrc}
                    alt={recipe.title}
                    onError={() => setImgSrc(ramenIcon)}
                />
                <h2>{recipe.title}</h2>
                <p>Cooking time: {recipe.prepTime}</p>
            </Link>
        </article>
    );
};

export default RecipeCard;
