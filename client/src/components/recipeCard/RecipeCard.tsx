import React, { useState } from 'react';
import '@/components/recipeCard/RecipeCard.css';
import { Link } from 'react-router-dom';
import ramenIcon from '@/assets/images/ramen-black.svg'; //placeholder and fallback image
import FavoriteButton from '@/components/favoriteButton/FavoriteButton';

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
                <FavoriteButton
                    recipeTitle={recipe.title}
                    isFavorite={isFavorite}
                    onClick={onToggleFavorite}
                    className="recipe-card-favorite"
                />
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
