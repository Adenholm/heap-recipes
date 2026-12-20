namespace HeapRecipeApi.Data;

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = default!;
    public string PasswordHash { get; set; } = default!;
    public string? Role { get; set; }
}

public class Recipe
{
    public int Id { get; set; }
    public string Title { get; set; } = default!;
    public string? Description { get; set; }

    public string? ImageUrl { get; set; }

    public int? PrepTime { get; set; } // in minutes

    public int? Servings { get; set; }

    public ICollection<Ingredient> Ingredients { get; set; } = new List<Ingredient>();

    public ICollection<IngredientSection> IngredientSections { get; set; } = new List<IngredientSection>();

    public ICollection<Instruction> Instructions { get; set; } = new List<Instruction>();

    public ICollection<InstructionSection> InstructionSections { get; set; } = new List<InstructionSection>();
    
    public ICollection<Tag> Tags { get; set; } = new List<Tag>();
}

public class RecipeView
{
    public long Id { get; set; }
    public int RecipeId { get; set; }
    public Recipe Recipe { get; set; } = default!;
    public DateTimeOffset ViewedAt { get; set; }
}

public class InstructionSection
{
    public int Id { get; set; }
    public string Name { get; set; } = default!;
    public int SortOrder { get; set; }

    public int RecipeId { get; set; }
    public Recipe? Recipe { get; set; }

    public ICollection<Instruction> Instructions { get; set; } = new List<Instruction>();
}

public class IngredientSection
{
    public int Id { get; set; }
    public string Name { get; set; } = default!;
    public int SortOrder { get; set; }

    public int RecipeId { get; set; }
    public Recipe? Recipe { get; set; }

    public ICollection<Ingredient> Ingredients { get; set; } = new List<Ingredient>();
}

public class Ingredient
{
    public int Id { get; set; }
    public string Name { get; set; } = default!;

    public string? Quantity { get; set; }
    public int SortOrder { get; set; }

    public int RecipeId { get; set; }
    public Recipe? Recipe { get; set; }

    public int? IngredientSectionId { get; set; }
    public IngredientSection? IngredientSection { get; set; }
}

public class Instruction
{
    public int Id { get; set; }
    public string Text { get; set; } = default!;
    public int SortOrder { get; set; }

    public int RecipeId { get; set; }
    public Recipe? Recipe { get; set; }

    public int? InstructionSectionId { get; set; }
    public InstructionSection? InstructionSection { get; set; }
}

public class Tag
{
    public int Id { get; set; }
    public string Name { get; set; } = default!;

    public ICollection<Recipe> Recipes { get; set; } = new List<Recipe>();
}

