import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "@/service/apiClient";
import AddRecipePage from "./AddRecipepage";
import EditRecipePage from "@/pages/editRecipepage/EditRecipePage";

const useRecipesMock = vi.hoisted(() => vi.fn());

vi.mock("@/service/apiClient", () => ({ default: { post: vi.fn() } }));
vi.mock("@/context/recipes", () => ({ useRecipes: useRecipesMock }));
vi.mock("@/components/recipeForm/Taginput", () => ({ default: () => null }));
vi.mock("@/components/recipeForm/imageInput/RecipeImageInput", () => ({ default: () => null }));

const extracted = {
    title: "Soup",
    description: "Warm soup",
    prepTime: 25,
    servings: 2,
    ingredients: [{ name: "Carrot", quantity: "2" }],
    instructions: ["Chop carrots", "Cook soup"],
};

const selectImage = () => {
    fireEvent.change(screen.getByLabelText(/Recipe image \(JPG/), {
        target: { files: [new File(["image"], "recipe.png", { type: "image/png" })] },
    });
};

beforeEach(() => {
    vi.mocked(api.post).mockReset();
    useRecipesMock.mockReset();
    useRecipesMock.mockReturnValue({ recipes: [], recipeLoadError: null, tags: [], addRecipe: vi.fn() });
});

describe("recipe image import", () => {
    it("keeps the import controls collapsed until opened and preserves the selected image when closed", () => {
        render(<MemoryRouter><AddRecipePage /></MemoryRouter>);
        const toggle = screen.getByText("Fill in using AI");
        const input = screen.getByLabelText(/Recipe image \(JPG/);

        expect(input).not.toBeVisible();
        fireEvent.click(toggle);
        expect(input).toBeVisible();
        selectImage();
        fireEvent.click(toggle);
        expect(input).not.toBeVisible();
        fireEvent.click(toggle);
        expect(screen.getByRole("button", { name: "Send image to Gemini" })).toBeEnabled();
    });

    it("only replaces the form after confirmation and populates the ingredient and instruction steps", async () => {
        vi.mocked(api.post).mockResolvedValue({ data: extracted });
        render(<MemoryRouter><AddRecipePage /></MemoryRouter>);
        fireEvent.change(screen.getByLabelText("Title:"), { target: { value: "My draft" } });
        fireEvent.click(screen.getByText("Fill in using AI"));
        selectImage();
        fireEvent.click(screen.getByRole("button", { name: "Send image to Gemini" }));
        await screen.findByText("Soup");
        expect(screen.getByLabelText("Title:")).toHaveValue("My draft");
        fireEvent.click(screen.getByRole("button", { name: "Replace fields with extracted recipe" }));
        expect(screen.getByLabelText("Title:")).toHaveValue("Soup");
        expect(screen.getByLabelText("Time (minutes):")).toHaveValue(25);
        fireEvent.click(screen.getByRole("button", { name: "Next" }));
        expect(screen.getByPlaceholderText("e.g. Flour")).toHaveValue("Carrot");
        expect(screen.getByPlaceholderText("e.g. 2 cups")).toHaveValue("2");
        fireEvent.click(screen.getByRole("button", { name: "Next" }));
        expect(screen.getAllByPlaceholderText("eg. rinse the rice then ...").map((el) => (el as HTMLTextAreaElement).value))
            .toEqual(["Chop carrots", "Cook soup"]);
    });

    it("shows a server error without replacing the draft", async () => {
        vi.mocked(api.post).mockRejectedValue({
            isAxiosError: true, response: { data: { detail: "No readable recipe was found in the image." } },
        });
        render(<MemoryRouter><AddRecipePage /></MemoryRouter>);
        fireEvent.change(screen.getByLabelText("Title:"), { target: { value: "My draft" } });
        fireEvent.click(screen.getByText("Fill in using AI"));
        selectImage();
        fireEvent.click(screen.getByRole("button", { name: "Send image to Gemini" }));
        await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("No readable recipe"));
        expect(screen.getByLabelText("Title:")).toHaveValue("My draft");
        expect(screen.queryByRole("button", { name: "Replace fields with extracted recipe" })).not.toBeInTheDocument();
    });
});

const recipes: Recipe[] = [
    { id: 11, title: 'Ramen', description: 'First recipe', prepTime: 10, servings: 1, tags: [], imageUrl: '' },
    { id: 12, title: 'Ramen', description: 'Second recipe', prepTime: 20, servings: 2, tags: [], imageUrl: '' },
];

describe('AddRecipePage suggestions', () => {
    it.each(['click', 'keyboard'] as const)('opens the selected recipe for editing with %s', async method => {
        const user = userEvent.setup();
        const getRecipeById = vi.fn(async (id: number) => {
            const recipe = recipes.find(item => item.id === id);
            if (!recipe) throw new Error(`Unknown recipe ${id}`);
            return recipe;
        });
        useRecipesMock.mockReturnValue({ recipes, recipeLoadError: null, getRecipeById });

        render(
            <MemoryRouter initialEntries={['/add-recipe']}>
                <Routes>
                    <Route path="/add-recipe" element={<AddRecipePage />} />
                    <Route path="/edit-recipe/:id" element={<EditRecipePage />} />
                </Routes>
            </MemoryRouter>,
        );

        await user.type(screen.getByLabelText('Title:'), 'ramen');
        expect(screen.getByRole('option', { name: 'Ramen (ID 11)' })).toBeVisible();
        if (method === 'click') {
            await user.click(screen.getByRole('option', { name: 'Ramen (ID 12)' }));
        } else {
            await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
        }

        expect(await screen.findByRole('heading', { name: 'Edit Recipe' })).toBeVisible();
        expect(getRecipeById).toHaveBeenCalledWith(12);
        expect(screen.getByLabelText('Description:')).toHaveValue('Second recipe');
    });
});
