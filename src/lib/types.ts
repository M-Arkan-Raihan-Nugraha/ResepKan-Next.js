export type RecipeIngredientLine = {
  ingredientId: string;
  slug: string;
  name: string;
  category: string;
  isStaple: boolean;
  amount: string;
  unit: string;
  isOptional: boolean;
  note: string | null;
};

export type RecipeStepLine = {
  stepNumber: number;
  instruction: string;
};

export type RecipeSummary = {
  id: string;
  slug: string;
  title: string;
  description: string;
  region: string;
  category: string;
  difficulty: string;
  prepMinutes: number;
  cookMinutes: number;
  totalMinutes: number;
  servings: number;
  calories: number | null;
  imageUrl: string | null;
  imageSourceUrl: string | null;
  imageLicense: string | null;
  imageCredit: string | null;
  imageKind: string;
  equipment: string[];
  ingredientCount: number;
  isPublic: boolean;
  userId: string | null;
  sourceType: string;
};

export type RecipeDetail = RecipeSummary & {
  isPublished: boolean;
  sourceName: string | null;
  sourceUrl: string | null;
  ingredients: RecipeIngredientLine[];
  steps: RecipeStepLine[];
};

export type IngredientOption = {
  id: string;
  slug: string;
  name: string;
  category: string;
  unit: string;
  isStaple: boolean;
};

export type RecipeFilters = {
  q?: string;
  category?: string;
  region?: string;
  difficulty?: string;
  maxMinutes?: number;
  equipment?: string;
  spice?: "mild" | "medium" | "hot";
  limit?: number;
  offset?: number;
};

export type ViewerInfo = {
  id: string;
  email: string | null;
  name: string | null;
  isAuthenticated: boolean;
  provider: "supabase" | "device";
};
