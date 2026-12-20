import { StrictMode, createContext } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import RecipePage from '@/pages/recipepage/Recipepage';

const { getRecipeById, post } = vi.hoisted(() => ({
    getRecipeById: vi.fn(),
    post: vi.fn(),
}));

vi.mock('@/context/recipes', () => ({
    useRecipes: () => ({ getRecipeById }),
}));

vi.mock('@/context/auth', () => ({
    AuthContext: createContext({ isAuthenticated: false }),
}));

vi.mock('@/service/apiClient', () => ({
    default: { post },
}));

const recipe = (id: number): Recipe => ({
    id,
    title: `Recipe ${id}`,
    description: '',
    imageUrl: '',
    prepTime: 20,
    servings: 2,
    tags: [],
});

function renderPage() {
    return render(
        <StrictMode>
            <MemoryRouter initialEntries={['/recipe/1']}>
                <Link to="/recipe/1">First recipe</Link>
                <Link to="/recipe/2">Other recipe</Link>
                <Routes>
                    <Route path="/recipe/:id" element={<RecipePage />} />
                </Routes>
            </MemoryRouter>
        </StrictMode>,
    );
}

describe('recipe view tracking', () => {
    beforeEach(() => {
        getRecipeById.mockReset();
        post.mockReset();
        post.mockResolvedValue({});
    });

    it('records each displayed recipe once, including navigation in StrictMode', async () => {
        getRecipeById.mockImplementation(async (id: number) => recipe(id));
        const user = userEvent.setup();
        renderPage();

        expect(await screen.findByRole('heading', { name: 'Recipe 1' })).toBeVisible();
        await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
        expect(post).toHaveBeenCalledWith('/recipes/1/views');

        await user.click(screen.getByRole('link', { name: 'Other recipe' }));
        expect(await screen.findByRole('heading', { name: 'Recipe 2' })).toBeVisible();
        await waitFor(() => expect(post).toHaveBeenCalledTimes(2));
        expect(post).toHaveBeenLastCalledWith('/recipes/2/views');

        await user.click(screen.getByRole('link', { name: 'First recipe' }));
        expect(await screen.findByRole('heading', { name: 'Recipe 1' })).toBeVisible();
        await waitFor(() => expect(post).toHaveBeenCalledTimes(3));
        expect(post).toHaveBeenLastCalledWith('/recipes/1/views');
    });

    it('does not record a recipe that finishes loading after navigating away', async () => {
        let resolveFirst!: (value: Recipe) => void;
        const firstRecipe = new Promise<Recipe>((resolve) => { resolveFirst = resolve; });
        getRecipeById.mockImplementation((id: number) =>
            id === 1 ? firstRecipe : Promise.resolve(recipe(id)),
        );
        const user = userEvent.setup();
        renderPage();

        await user.click(screen.getByRole('link', { name: 'Other recipe' }));
        expect(await screen.findByRole('heading', { name: 'Recipe 2' })).toBeVisible();
        await act(async () => { resolveFirst(recipe(1)); });
        await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
        expect(post).toHaveBeenCalledWith('/recipes/2/views');
    });

    it('does not record a recipe that fails to load', async () => {
        getRecipeById.mockRejectedValue(new Error('not found'));
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        renderPage();

        await waitFor(() => expect(log).toHaveBeenCalled());
        expect(post).not.toHaveBeenCalled();
        log.mockRestore();
    });

    it('keeps the recipe visible if view tracking fails', async () => {
        getRecipeById.mockResolvedValue(recipe(1));
        post.mockRejectedValue(new Error('network error'));
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        renderPage();

        expect(await screen.findByRole('heading', { name: 'Recipe 1' })).toBeVisible();
        await waitFor(() => expect(log).toHaveBeenCalledWith(
            'Error recording recipe view:', expect.any(Error),
        ));
        log.mockRestore();
    });
});
