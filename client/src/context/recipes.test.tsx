import { act, fireEvent, render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Mainpage from '../pages/mainpage/Mainpage';
import api from '../service/apiClient';
import { RecipesProvider } from './recipes';
import { AuthContext } from './auth';

vi.mock('../service/apiClient', () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

const recipe: Recipe = {
  id: 1, title: 'Ramen', description: '', imageUrl: '', prepTime: 20,
  servings: 2, tags: [{ id: 1, name: 'Quick' }],
};
const otherRecipe: Recipe = { ...recipe, id: 2, title: 'Pie', tags: [] };

const renderPage = (authenticated = false) => render(
  <AuthContext.Provider value={authenticated ? {
    token: 'token',
    user: { id: 1, username: 'test', role: 'User' },
    isLoading: false,
    isAuthenticated: true,
    onLogin: vi.fn(),
    onLogout: vi.fn(),
    onRegister: vi.fn(),
    onUpdateAccount: vi.fn(),
  } : null!}>
    <BrowserRouter>
      <RecipesProvider><Mainpage /></RecipesProvider>
    </BrowserRouter>
  </AuthContext.Provider>,
);

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(api.get).mockReset();
  vi.mocked(api.post).mockReset();
  vi.mocked(api.delete).mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('recipe loading and recovery', () => {
  it('shows loading until recipes finish even if tags finish first', async () => {
    let finishRecipes!: (result: { data: Recipe[] }) => void;
    vi.mocked(api.get).mockImplementation((path) => path === '/tags'
      ? Promise.resolve({ data: [] })
      : new Promise(resolve => { finishRecipes = resolve; }));

    renderPage();
    expect(screen.getByText('Loading recipes...')).toBeVisible();
    await act(async () => {});
    expect(screen.getByText('Loading recipes...')).toBeVisible();
    expect(screen.queryByText('No recipes found.')).not.toBeInTheDocument();

    await act(async () => finishRecipes({ data: [recipe] }));
    expect(screen.getByRole('heading', { name: 'Ramen' })).toBeVisible();
  });

  it('reports failures and retries both resources until the backend returns', async () => {
    let recipeAttempts = 0;
    let tagAttempts = 0;
    vi.mocked(api.get).mockImplementation((path) => {
      if (path === '/recipes') {
        recipeAttempts++;
        return recipeAttempts < 3
          ? Promise.reject(new Error('Network error'))
          : Promise.resolve({ data: [recipe, otherRecipe] });
      }
      tagAttempts++;
      return tagAttempts < 2
        ? Promise.reject(new Error('Network error'))
        : Promise.resolve({ data: [{ id: 1, name: 'Quick' }] });
    });

    renderPage();
    fireEvent.change(screen.getByPlaceholderText('Search recipes...'), { target: { value: 'ram' } });
    await act(async () => {});
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load recipes");
    expect(screen.getByRole('alert')).toHaveTextContent("We'll keep trying automatically.");
    expect(screen.getByRole('alert')).toHaveTextContent('Details: Network error');
    expect(screen.queryByText('No recipes found.')).not.toBeInTheDocument();

    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load recipes");
    expect(screen.getByRole('button', { name: 'Quick' })).toBeVisible();
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(screen.getByRole('heading', { name: 'Ramen' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Pie' })).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(recipeAttempts).toBe(3);
    expect(tagAttempts).toBe(2);
  });

  it('cancels pending retries when the provider unmounts', async () => {
    vi.mocked(api.get).mockRejectedValue(new Error('Network error'));
    const { unmount } = renderPage();
    await act(async () => {});
    expect(vi.mocked(api.get)).toHaveBeenCalledTimes(2);
    unmount();
    await act(async () => { await vi.advanceTimersByTimeAsync(10000); });
    expect(vi.mocked(api.get)).toHaveBeenCalledTimes(2);
  });

  it('shows a tag warning without hiding recipes when only tags fail', async () => {
    let tagAttempts = 0;
    vi.mocked(api.get).mockImplementation((path) => {
      if (path === '/recipes') return Promise.resolve({ data: [recipe] });
      tagAttempts++;
      return tagAttempts === 1
        ? Promise.reject(new Error('Network error'))
        : Promise.resolve({ data: [] });
    });
    renderPage();
    await act(async () => {});
    expect(screen.getByRole('heading', { name: 'Ramen' })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load tags");
    expect(screen.getByRole('alert')).toHaveTextContent("We'll keep trying automatically.");
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('loads account favorites and persists favorite changes', async () => {
    vi.mocked(api.get).mockImplementation((path) => {
      if (path === '/recipes') return Promise.resolve({ data: [recipe] });
      if (path === '/recipes/favorites') return Promise.resolve({ data: [recipe.id] });
      return Promise.resolve({ data: [] });
    });
    vi.mocked(api.post).mockResolvedValue({ data: {} } as never);
    vi.mocked(api.delete).mockResolvedValue({ data: {} } as never);

    renderPage(true);
    await act(async () => {});

    const removeButton = screen.getByRole('button', { name: 'Remove Ramen from favorites' });
    expect(removeButton).toHaveAttribute('aria-pressed', 'true');
    await act(async () => {
      fireEvent.click(removeButton);
      await Promise.resolve();
    });
    expect(api.delete).toHaveBeenCalledWith('/recipes/favorites/1');
    expect(screen.getByRole('button', { name: 'Add Ramen to favorites' })).toHaveAttribute('aria-pressed', 'false');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add Ramen to favorites' }));
      await Promise.resolve();
    });
    expect(api.post).toHaveBeenCalledWith('/recipes/favorites/1');
    expect(screen.getByRole('button', { name: 'Remove Ramen from favorites' })).toHaveAttribute('aria-pressed', 'true');
  });
});
