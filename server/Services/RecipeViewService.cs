using HeapRecipeApi.Data;
using Microsoft.EntityFrameworkCore;

namespace HeapRecipeApi.Services;

public interface IRecipeViewService
{
    Task<bool> RecordAsync(int recipeId, CancellationToken cancellationToken);
}

public sealed class RecipeViewService(ApplicationDbContext db) : IRecipeViewService
{
    public async Task<bool> RecordAsync(int recipeId, CancellationToken cancellationToken)
    {
        var viewedAt = DateTimeOffset.UtcNow;
        var inserted = await db.Database.ExecuteSqlInterpolatedAsync(
            $"""
            INSERT INTO "RecipeViews" ("RecipeId", "ViewedAt")
            SELECT "Id", {viewedAt} FROM "Recipes" WHERE "Id" = {recipeId}
            """, cancellationToken);
        return inserted == 1;
    }
}
