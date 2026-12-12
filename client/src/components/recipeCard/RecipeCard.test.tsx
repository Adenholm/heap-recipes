import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import ramenIcon from '@/assets/images/ramen-black.svg';
import RecipeCard from '@/components/recipeCard/RecipeCard';

const recipe: Recipe = {
    id: 42,
    title: 'Creamy Ramen',
    description: 'A quick ramen recipe',
    imageUrl: '/ramen.jpg',
    prepTime: 20,
    servings: 2,
    tags: [],
};

describe('RecipeCard', () => {
    it('renders recipe details and links to the recipe page', () => {
        render(
            <BrowserRouter>
                <RecipeCard recipe={recipe} />
            </BrowserRouter>,
        );

        expect(screen.getByRole('link')).toHaveAttribute('href', '/recipe/42');
        expect(screen.getByRole('heading', { name: 'Creamy Ramen' })).toBeVisible();
        expect(screen.getByText('Cooking time: 20')).toBeVisible();
        expect(screen.getByRole('img', { name: 'Creamy Ramen' })).toHaveAttribute(
            'src',
            '/ramen.jpg',
        );
    });

    it('uses the fallback image when the recipe image fails to load', () => {
        render(
            <BrowserRouter>
                <RecipeCard recipe={{ ...recipe, imageUrl: '/missing.jpg' }} />
            </BrowserRouter>,
        );

        const image = screen.getByRole('img', { name: 'Creamy Ramen' });
        fireEvent.error(image);

        expect(image).toHaveAttribute('src', ramenIcon);
    });

    it('renders a favorite toggle when the caller provides one', async () => {
        const onToggleFavorite = vi.fn();
        const user = userEvent.setup();
        render(
            <BrowserRouter>
                <RecipeCard recipe={recipe} isFavorite onToggleFavorite={onToggleFavorite} />
            </BrowserRouter>,
        );

        const button = screen.getByRole('button', { name: 'Remove Creamy Ramen from favorites' });
        expect(button).toHaveAttribute('aria-pressed', 'true');
        await user.click(button);
        expect(onToggleFavorite).toHaveBeenCalledOnce();
    });
});
