import React from 'react';

interface FavoriteButtonProps {
    recipeTitle: string;
    isFavorite: boolean;
    onClick: () => void;
    className?: string;
}

const FavoriteButton: React.FC<FavoriteButtonProps> = ({ recipeTitle, isFavorite, onClick, className = '' }) => (
    <button
        type="button"
        className={`favorite-toggle${isFavorite ? ' selected' : ''}${className ? ` ${className}` : ''}`}
        aria-label={`${isFavorite ? 'Remove' : 'Add'} ${recipeTitle} ${isFavorite ? 'from' : 'to'} favorites`}
        aria-pressed={isFavorite}
        onClick={onClick}
    >
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
                d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"
                fill={isFavorite ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    </button>
);

export default FavoriteButton;
