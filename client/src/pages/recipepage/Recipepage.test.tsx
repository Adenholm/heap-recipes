import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '@/context/auth';
import RecipePage from '@/pages/recipepage/Recipepage';

const getRecipeByIdMock = vi.hoisted(() => vi.fn());

vi.mock('@/context/recipes', () => ({
    useRecipes: () => ({ getRecipeById: getRecipeByIdMock }),
}));

const recipe: Recipe = {
    id: 42,
    title: 'Creamy Ramen',
    description: 'A quick, comforting bowl.',
    imageUrl: '',
    prepTime: 20,
    servings: 2,
    tags: [],
};

function renderRecipePage() {
    window.history.replaceState({}, '', '/recipe/42');
    return render(
        <AuthContext.Provider value={{
            token: null,
            isAuthenticated: false,
            onLogin: vi.fn(),
            onLogout: vi.fn(),
            onRegister: vi.fn(),
            onUpdateAccount: vi.fn(),
        }}>
            <BrowserRouter>
                <Routes>
                    <Route path="/recipe/:id" element={<RecipePage />} />
                </Routes>
            </BrowserRouter>
        </AuthContext.Provider>,
    );
}

describe('RecipePage sharing', () => {
    beforeEach(() => {
        getRecipeByIdMock.mockResolvedValue(recipe);
        delete (navigator as Navigator & { share?: unknown }).share;
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText: vi.fn().mockResolvedValue(undefined) },
        });
    });

    it('shares the current recipe URL using the native share sheet', async () => {
        const share = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'share', { configurable: true, value: share });
        renderRecipePage();

        await screen.findByRole('heading', { name: 'Creamy Ramen' });
        fireEvent.click(screen.getByRole('button', { name: 'Share recipe' }));

        await waitFor(() => {
            expect(share).toHaveBeenCalledWith({
                title: recipe.title,
                text: recipe.description,
                url: 'http://localhost:3000/recipe/42',
            });
        });
    });

    it('copies the recipe URL when native sharing is unavailable', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText },
        });
        renderRecipePage();

        await screen.findByRole('heading', { name: 'Creamy Ramen' });
        fireEvent.click(screen.getByRole('button', { name: 'Share recipe' }));

        await waitFor(() => expect(writeText).toHaveBeenCalledWith('http://localhost:3000/recipe/42'));
        expect(await screen.findByRole('status')).toHaveTextContent('Link copied.');
    });

    it('shows a selectable link when copying fails', async () => {
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText: vi.fn().mockRejectedValue(new Error('Clipboard unavailable')) },
        });
        renderRecipePage();

        await screen.findByRole('heading', { name: 'Creamy Ramen' });
        fireEvent.click(screen.getByRole('button', { name: 'Share recipe' }));

        expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't copy the link");
        expect(screen.getByRole('textbox', { name: 'Recipe link to copy' })).toHaveValue(
            'http://localhost:3000/recipe/42',
        );
    });

    it('does not fall back to copying when sharing is cancelled', async () => {
        Object.defineProperty(navigator, 'share', {
            configurable: true,
            value: vi.fn().mockRejectedValue(new DOMException('Share cancelled', 'AbortError')),
        });
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText },
        });
        renderRecipePage();

        await screen.findByRole('heading', { name: 'Creamy Ramen' });
        fireEvent.click(screen.getByRole('button', { name: 'Share recipe' }));

        await waitFor(() => expect(navigator.share).toHaveBeenCalled());
        expect(writeText).not.toHaveBeenCalled();
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
});
