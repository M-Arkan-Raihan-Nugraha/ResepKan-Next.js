export type RecipeAI = {
  title: string;
  summary: string;
  cook_time_minutes: number;
  servings: number;
  category: string;
  difficulty: string;
  ingredients: Array<{ name: string; amount: string; is_staple: boolean }>;
  steps: Array<{ step: number; instruction: string }>;
  cooking_tip: string;
};

export type GeneratePreferences = {
  spice?: "mild" | "medium" | "hot";
  max_minutes?: 15 | 30 | 60;
  servings?: number;
  difficulty?: "Mudah" | "Sedang" | "Sulit";
  style?: "hemat" | "protein" | "bebas";
  category?: string;
  equipment?: string;
  region?: string;
};

export type GenerateInput = {
  ingredients: Array<{ id: string; name: string; isStaple: boolean }>;
  includeStaples: boolean;
  staples?: string[];
  preferences: GeneratePreferences;
};
