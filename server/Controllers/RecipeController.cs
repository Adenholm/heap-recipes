using HeapRecipeApi.Data;
using HeapRecipeApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using HeapRecipeApi.Services;
using System.Security.Claims;

namespace HeapRecipeApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RecipesController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    private readonly ImageStorage _imageStorage;

    public RecipesController(ApplicationDbContext db, ImageStorage imageStorage)
    {
        _db = db;
        _imageStorage = imageStorage;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<RecipeReadDto>>> GetAll()
    {
        var recipes = await _db.Recipes
            .Include(r => r.Tags)
            .Include(r => r.Ingredients)
            .Include(r => r.IngredientSections)
                .ThenInclude(s => s.Ingredients)
            .Include(r => r.Instructions)
            .Include(r => r.InstructionSections)
                .ThenInclude(s => s.Instructions)
            .ToListAsync();

        return recipes.Select(ToReadDto).ToList();
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RecipeReadDto>> GetById(int id)
    {
        var recipe = await _db.Recipes
            .Include(r => r.Tags)
            .Include(r => r.Ingredients)
            .Include(r => r.IngredientSections)
                .ThenInclude(s => s.Ingredients)
            .Include(r => r.Instructions)
            .Include(r => r.InstructionSections)
                .ThenInclude(s => s.Instructions)
            .FirstOrDefaultAsync(r => r.Id == id);

        return recipe is null ? NotFound() : ToReadDto(recipe);
    }

    [Authorize]
    [HttpGet("favorites")]
    public async Task<ActionResult<IEnumerable<int>>> GetFavorites()
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

        var favoriteIds = await _db.Users
            .Where(user => user.Id == userId)
            .SelectMany(user => user.FavoriteRecipes.Select(recipe => recipe.Id))
            .ToListAsync();

        return favoriteIds;
    }

    [Authorize]
    [HttpPost("favorites/{recipeId:int}")]
    public async Task<IActionResult> AddFavorite(int recipeId)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

        var user = await _db.Users
            .Include(account => account.FavoriteRecipes)
            .FirstOrDefaultAsync(account => account.Id == userId);
        if (user is null)
            return Unauthorized();

        var recipe = await _db.Recipes.FindAsync(recipeId);
        if (recipe is null)
            return NotFound();

        if (user.FavoriteRecipes.All(favorite => favorite.Id != recipeId))
        {
            user.FavoriteRecipes.Add(recipe);
            await _db.SaveChangesAsync();
        }

        return NoContent();
    }

    [Authorize]
    [HttpDelete("favorites/{recipeId:int}")]
    public async Task<IActionResult> RemoveFavorite(int recipeId)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
            return Unauthorized();

        var user = await _db.Users
            .Include(account => account.FavoriteRecipes)
            .FirstOrDefaultAsync(account => account.Id == userId);
        if (user is null)
            return Unauthorized();

        var recipe = user.FavoriteRecipes.FirstOrDefault(favorite => favorite.Id == recipeId);
        if (recipe is not null)
        {
            user.FavoriteRecipes.Remove(recipe);
            await _db.SaveChangesAsync();
        }

        return NoContent();
    }

    [Authorize]
    [HttpPost]
    public async Task<ActionResult<RecipeReadDto>> CreateRecipe([FromBody] CreateRecipeDto dto)
    {
        var recipe = new Recipe
        {
            Title = dto.Title,
            Description = dto.Description,
            ImageUrl = dto.ImageUrl,
            PrepTime = dto.PrepTime,
            Servings = dto.Servings,
        };

        ApplyRecipeDetails(recipe, dto);

        _db.Recipes.Add(recipe);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = recipe.Id }, ToReadDto(recipe));
    }

    [Authorize]
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] CreateRecipeDto dto)
    {
        var recipe = await _db.Recipes
            .Include(r => r.Ingredients)
            .Include(r => r.IngredientSections)
                .ThenInclude(s => s.Ingredients)
            .Include(r => r.Instructions)
            .Include(r => r.InstructionSections)
                .ThenInclude(s => s.Instructions)
            .Include(r => r.Tags)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (recipe == null)
            return NotFound($"Recipe with ID {id} not found.");

        recipe.Title = dto.Title;
        recipe.Description = dto.Description;
        var oldImageUrl = recipe.ImageUrl;
        recipe.ImageUrl = dto.ImageUrl;
        recipe.PrepTime = dto.PrepTime;
        recipe.Servings = dto.Servings;

        ApplyRecipeDetails(recipe, dto);

        await _db.SaveChangesAsync();

        if (!string.Equals(oldImageUrl, recipe.ImageUrl, StringComparison.OrdinalIgnoreCase) &&
            _imageStorage.IsManagedUrl(oldImageUrl) &&
            !await _db.Recipes.AnyAsync(r => r.ImageUrl == oldImageUrl))
        {
            _imageStorage.DeleteByUrl(oldImageUrl);
        }

        return NoContent();
    }


    [Authorize]
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var recipe = await _db.Recipes.FindAsync(id);
        if (recipe is null) return NotFound();

        var imageUrl = recipe.ImageUrl;
        _db.Recipes.Remove(recipe);
        await _db.SaveChangesAsync();

        if (_imageStorage.IsManagedUrl(imageUrl) &&
            !await _db.Recipes.AnyAsync(r => r.ImageUrl == imageUrl))
        {
            _imageStorage.DeleteByUrl(imageUrl);
        }

        return Ok();
    }

    private void ApplyRecipeDetails(Recipe recipe, CreateRecipeDto dto)
    {
        recipe.Ingredients.Clear();
        recipe.IngredientSections.Clear();
        recipe.Instructions.Clear();
        recipe.InstructionSections.Clear();
        recipe.Tags.Clear();

        foreach (var ingredient in BuildIngredients(recipe, null, dto.Ingredients))
        {
            recipe.Ingredients.Add(ingredient);
        }

        foreach (var section in BuildIngredientSections(recipe, dto.IngredientSections))
        {
            recipe.IngredientSections.Add(section);
        }

        foreach (var instruction in BuildInstructions(recipe, null, dto.Instructions))
        {
            recipe.Instructions.Add(instruction);
        }

        foreach (var section in BuildInstructionSections(recipe, dto.InstructionSections))
        {
            recipe.InstructionSections.Add(section);
        }

        foreach (var tagDto in dto.Tags)
        {
            if (string.IsNullOrWhiteSpace(tagDto.Name))
                continue;

            var tag = _db.Tags.Local.FirstOrDefault(t =>
                t.Name.Equals(tagDto.Name, StringComparison.OrdinalIgnoreCase))
                ?? _db.Tags.FirstOrDefault(t => t.Name.ToLower() == tagDto.Name.ToLower());

            if (tag == null)
                tag = new Tag { Name = tagDto.Name };

            recipe.Tags.Add(tag);
        }
    }

    private IEnumerable<IngredientSection> BuildIngredientSections(Recipe recipe, IEnumerable<CreateIngredientSectionDto> sectionDtos)
    {
        return sectionDtos
            .Where(section => !string.IsNullOrWhiteSpace(section.Name))
            .Select((section, sectionIndex) =>
            {
                var sectionEntity = new IngredientSection
                {
                    Name = section.Name,
                    SortOrder = section.SortOrder ?? sectionIndex,
                    Recipe = recipe
                };

                sectionEntity.Ingredients = BuildIngredients(recipe, sectionEntity, section.Ingredients).ToList();
                return sectionEntity;
            });
    }

    private IEnumerable<Ingredient> BuildIngredients(Recipe recipe, IngredientSection? section, IEnumerable<CreateIngredientDto> ingredientDtos)
    {
        return ingredientDtos
            .Where(ingredient => !string.IsNullOrWhiteSpace(ingredient.Name))
            .Select((ingredient, index) => new Ingredient
            {
                Name = ingredient.Name,
                Quantity = ingredient.Quantity,
                SortOrder = ingredient.SortOrder ?? index,
                Recipe = recipe,
                IngredientSection = section
            });
    }

    private IEnumerable<InstructionSection> BuildInstructionSections(Recipe recipe, IEnumerable<CreateInstructionSectionDto> sectionDtos)
    {
        return sectionDtos
            .Where(section => !string.IsNullOrWhiteSpace(section.Name))
            .Select((section, sectionIndex) =>
            {
                var sectionEntity = new InstructionSection
                {
                    Name = section.Name,
                    SortOrder = section.SortOrder ?? sectionIndex,
                    Recipe = recipe
                };

                sectionEntity.Instructions = BuildInstructions(recipe, sectionEntity, section.Instructions).ToList();
                return sectionEntity;
            });
    }

    private IEnumerable<Instruction> BuildInstructions(Recipe recipe, InstructionSection? section, IEnumerable<CreateInstructionDto> instructionDtos)
    {
        return instructionDtos
            .Where(instruction => !string.IsNullOrWhiteSpace(instruction.Text))
            .Select((instruction, index) => new Instruction
            {
                Text = instruction.Text,
                SortOrder = instruction.SortOrder ?? index,
                Recipe = recipe,
                InstructionSection = section
            });
    }

    private static RecipeReadDto ToReadDto(Recipe recipe)
    {
        var orderedRootIngredients = recipe.Ingredients
            .Where(ingredient => ingredient.IngredientSectionId == null)
            .OrderBy(ingredient => ingredient.SortOrder)
            .ThenBy(ingredient => ingredient.Id)
            .Select(ingredient => ToReadDto(ingredient, null))
            .ToList();

        var orderedSections = recipe.IngredientSections
            .OrderBy(section => section.SortOrder)
            .ThenBy(section => section.Id)
            .Select(section => new IngredientSectionReadDto
            {
                Id = section.Id,
                Name = section.Name,
                SortOrder = section.SortOrder,
                IsUncategorized = false,
                Ingredients = section.Ingredients
                    .OrderBy(ingredient => ingredient.SortOrder)
                    .ThenBy(ingredient => ingredient.Id)
                    .Select(ingredient => ToReadDto(ingredient, section.Id))
                    .ToList()
            })
            .ToList();

        var orderedRootInstructions = recipe.Instructions
            .Where(instruction => instruction.InstructionSectionId == null)
            .OrderBy(instruction => instruction.SortOrder)
            .ThenBy(instruction => instruction.Id)
            .Select(instruction => ToReadDto(instruction, null))
            .ToList();

        var orderedInstructionSections = recipe.InstructionSections
            .OrderBy(section => section.SortOrder)
            .ThenBy(section => section.Id)
            .Select(section => new InstructionSectionReadDto
            {
                Id = section.Id,
                Name = section.Name,
                SortOrder = section.SortOrder,
                IsUncategorized = false,
                Instructions = section.Instructions
                    .OrderBy(instruction => instruction.SortOrder)
                    .ThenBy(instruction => instruction.Id)
                    .Select(instruction => ToReadDto(instruction, section.Id))
                    .ToList()
            })
            .ToList();

        if (orderedRootIngredients.Any())
        {
            orderedSections.Insert(0, new IngredientSectionReadDto
            {
                Id = null,
                Name = "Uncategorized",
                SortOrder = -1,
                IsUncategorized = true,
                Ingredients = orderedRootIngredients
            });
        }

        if (orderedRootInstructions.Any())
        {
            orderedInstructionSections.Insert(0, new InstructionSectionReadDto
            {
                Id = null,
                Name = "Uncategorized",
                SortOrder = -1,
                IsUncategorized = true,
                Instructions = orderedRootInstructions
            });
        }

        return new RecipeReadDto
        {
            Id = recipe.Id,
            Title = recipe.Title,
            Description = recipe.Description,
            ImageUrl = recipe.ImageUrl,
            PrepTime = recipe.PrepTime,
            Servings = recipe.Servings,
            IngredientSections = orderedSections,
            InstructionSections = orderedInstructionSections,
            Tags = recipe.Tags
                .OrderBy(tag => tag.Name)
                .Select(tag => new CreateTagDto
                {
                    Id = tag.Id,
                    Name = tag.Name
                })
                .ToList()
        };
    }

    private static IngredientReadDto ToReadDto(Ingredient ingredient, int? ingredientSectionId)
    {
        return new IngredientReadDto
        {
            Id = ingredient.Id,
            Name = ingredient.Name,
            Quantity = ingredient.Quantity,
            SortOrder = ingredient.SortOrder,
            IngredientSectionId = ingredientSectionId
        };
    }

    private static InstructionReadDto ToReadDto(Instruction instruction, int? instructionSectionId)
    {
        return new InstructionReadDto
        {
            Id = instruction.Id,
            Text = instruction.Text,
            SortOrder = instruction.SortOrder,
            InstructionSectionId = instructionSectionId
        };
    }
}
