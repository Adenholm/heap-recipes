
import { useContext, useState } from 'react';
import '@/pages/mainpage/Mainpage.css';

import RecipeCard from '@/components/recipeCard/RecipeCard';
import searchIcon from '@/assets/images/search.svg';
import { useRecipes } from '@/context/recipes';
import { AuthContext } from '@/context/auth';

const LoadError = ({ resource, message, retrying }: { resource: 'recipes' | 'tags'; message: string; retrying: boolean }) => (
    <div className="load-error" role="alert">
        <p className="load-error-title">Couldn't load {resource}</p>
        <p>Check your connection or try again later.{retrying && " We'll keep trying automatically."}</p>
        <p className="load-error-detail">Details: {message}</p>
    </div>
);

const Mainpage = () => {
    const { recipes, tags, loading, error, recipeLoadError, tagsError, favoriteRecipeIds = [], favoriteError, toggleFavorite } = useRecipes();
    const auth = useContext(AuthContext);
    const [search, setSearch] = useState<string>('');
    const [selectedTags, setSelectedTags] = useState<Tag[]>([]);
    const [showFavorites, setShowFavorites] = useState(false);

    const filteredRecipes = recipes.filter(recipe =>
        recipe.title.toLowerCase().includes(search.toLowerCase()) &&
        (!showFavorites || favoriteRecipeIds.includes(recipe.id ?? -1)) &&
        selectedTags.every(tag => recipe.tags.some(recipeTag => recipeTag.id === tag.id))
    );

    const onSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearch(value);
    };

    const onTagSelect = (tag: Tag) => {
        let updatedSelectedTags: Tag[];
        if (selectedTags.some(selectedTag => selectedTag.id === tag.id)) {
            updatedSelectedTags = selectedTags.filter(t => t.id !== tag.id);
        } else {
            updatedSelectedTags = [...selectedTags, tag];
        }
        setSelectedTags(updatedSelectedTags);
    };

    const MainContent = () => {
        if (error) return <LoadError resource="recipes" message={error} retrying={!!recipeLoadError} />;
        else if (loading) return <p className='no-recipes-text'>Loading recipes...</p>;
        else if (recipes.length === 0) return <p className='no-recipes-text'>No recipes found.</p>;
        else if (filteredRecipes.length === 0) return <p className='no-recipes-text'>{showFavorites ? 'No favorite recipes found.' : 'No recipes match your filters.'}</p>;
        else return (            
            <ul className='recipe-list'>
                {filteredRecipes.map((recipe: Recipe) => (
                    <RecipeCard
                        key={recipe.id}
                        recipe={recipe}
                        isFavorite={favoriteRecipeIds.includes(recipe.id ?? -1)}
                        onToggleFavorite={auth?.isAuthenticated && recipe.id != null ? () => { void toggleFavorite(recipe.id); } : undefined}
                    />
                ))}
            </ul>
        )
    }


    return (
        <>
            <div className='search-bar'>
                <input
                    type="text"
                    placeholder="Search recipes..."
                    value={search}
                    onChange={onSearchChange}
                />
                <button>
                    <img src={searchIcon} alt="Search" className="search-icon" />
                </button>
            </div>
            <div className='tag-filters'>
                {auth?.isAuthenticated && (
                    <button
                        className={`tag${showFavorites ? ' selected' : ''}`}
                        aria-pressed={showFavorites}
                        onClick={() => setShowFavorites(!showFavorites)}
                    >
                        Favorites
                    </button>
                )}
                {tags.map(tag => (
                    <button
                        key={tag.id}
                        className={`tag ${selectedTags.some(selectedTag => selectedTag.id === tag.id) ? 'selected' : ''}`}
                        onClick={() => { onTagSelect(tag); }}
                    >
                        {tag.name}
                    </button>
                ))}
            </div>

            {favoriteError && <p className="favorite-error" role="alert">Couldn't load or update favorites: {favoriteError}</p>}
            {tagsError && !recipeLoadError && <LoadError resource="tags" message={tagsError} retrying />}
            <MainContent />
        </>
    );
};

export default Mainpage;