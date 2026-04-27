export enum MealType {
  BREAKFAST = 'فطور',
  LUNCH = 'غداء',
  DINNER = 'عشاء',
  SNACK = 'سناك'
}

export interface FoodItem {
  id: string;
  name: string;
  calories: number; // Base calories for the original weight
  protein: number; // Base grams
  carbs: number; // Base grams
  fats: number; // Base grams
  healthScore: number; // 1-10
  healthReason: string;
  mealType: MealType;
  timestamp: number;
  originalWeight: number; // The estimated weight from AI (e.g., 100g)
  servingWeight: number; // The actual weight eaten (e.g., 150g)
}

export interface ExerciseItem {
  id: string;
  name: string;
  caloriesBurned: number;
  durationMinutes: number;
  steps?: number; // Added field for steps
  timestamp: number;
}

export interface WeightEntry {
  date: string; // ISO date string YYYY-MM-DD
  weight: number;
}

export interface UserProfile {
  name: string;
  age: number;
  height: number; // cm
  weight: number; // kg
  gender: 'male' | 'female';
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active';
  targetCalories: number;
  waterGoal: number; // Target water in ml (e.g., 2000)
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}