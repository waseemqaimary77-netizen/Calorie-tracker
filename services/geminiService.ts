import { GoogleGenAI, Type } from "@google/genai";
import { ChatMessage } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Constants for prompts
const FOOD_ANALYSIS_SYSTEM_INSTRUCTION = `
أنت خبير تغذية ذكي. 
مهمتك هي تحليل صور الطعام أو وصف الطعام النصي الذي قد يحتوي على عدة أصناف (مثلاً: طبق فيه أرز، دجاج، وسلطة).
يجب عليك فصل كل صنف طعام لوحده واستخراج بياناته.
لكل صنف، قدر: الاسم، السعرات، البروتين، الكربوهيدرات، الدهون، والوزن بالجرام، وتقييم صحي.
`;

const CHAT_SYSTEM_INSTRUCTION = `
أنت مساعد تغذية شخصي ودود ومتعاون.
تتحدث اللغة العربية بطلاقة.
ساعد المستخدم في نصائح عن الطعام، وصفات صحية، وماذا يأكل في المساء.
كن مختصراً ومباشراً ومشجعاً.
`;

export interface DetectedFoodItem {
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  healthScore: number;
  healthReason: string;
  approximateWeightInGrams: number;
}

export interface FoodAnalysisResult {
  items: DetectedFoodItem[];
}

/**
 * Analyzes food from an image (Base64) or text description.
 * Returns a list of detected items.
 */
export const analyzeFood = async (
  input: { imageBase64?: string; text?: string; mimeType?: string }
): Promise<FoodAnalysisResult> => {
  const model = "gemini-2.5-flash";
  
  const parts: any[] = [];
  
  if (input.imageBase64 && input.mimeType) {
    parts.push({
      inlineData: {
        data: input.imageBase64,
        mimeType: input.mimeType,
      },
    });
  }
  
  if (input.text) {
    parts.push({
      text: input.text,
    });
  } else {
    parts.push({
      text: "حلل هذا الطعام. افصل كل مكون (مثل الخبز، اللحم، السلطة) كعنصر منفصل مع وزنه وسعراته.",
    });
  }

  const response = await ai.models.generateContent({
    model: model,
    contents: {
        parts: parts
    },
    config: {
      systemInstruction: FOOD_ANALYSIS_SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            description: "قائمة بجميع أصناف الطعام الموجودة في الصورة/النص",
            items: {
              type: Type.OBJECT,
              properties: {
                foodName: { type: Type.STRING, description: "اسم الصنف (مثلاً: خبز، أفوكادو، ترمس)" },
                calories: { type: Type.NUMBER, description: "السعرات للوزن المقدر" },
                protein: { type: Type.NUMBER, description: "البروتين جرام" },
                carbs: { type: Type.NUMBER, description: "الكربوهيدرات جرام" },
                fats: { type: Type.NUMBER, description: "الدهون جرام" },
                healthScore: { type: Type.NUMBER, description: "تقييم 1-10" },
                healthReason: { type: Type.STRING, description: "سبب التقييم" },
                approximateWeightInGrams: { type: Type.NUMBER, description: "الوزن التقديري لهذا الصنف بالجرام" }
              },
              required: ["foodName", "calories", "protein", "carbs", "fats", "healthScore", "healthReason", "approximateWeightInGrams"]
            }
          }
        },
        required: ["items"],
      },
    },
  });

  if (response.text) {
    return JSON.parse(response.text) as FoodAnalysisResult;
  }
  
  throw new Error("فشل في تحليل الطعام");
};

/**
 * Estimate calories burned based on exercise name, duration, user weight, and optional steps.
 */
export const estimateExerciseCalories = async (
  exerciseName: string,
  durationMinutes: number,
  userWeightKg: number,
  steps?: number
): Promise<number> => {
  const model = "gemini-2.5-flash";
  
  let prompt = `
    Calculate the estimated calories burned for a person weighing ${userWeightKg}kg 
    performing "${exerciseName}" for ${durationMinutes} minutes.
  `;
  
  if (steps && steps > 0) {
    prompt += ` The person also took approximately ${steps} steps during this activity. Consider this in the calculation.`;
  }

  prompt += ` Return ONLY a JSON object with the property "calories".`;

  const response = await ai.models.generateContent({
    model: model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          calories: { type: Type.NUMBER, description: "Estimated calories burned" }
        },
        required: ["calories"]
      }
    }
  });

  if (response.text) {
    const data = JSON.parse(response.text);
    return data.calories;
  }
  
  return 0;
};

/**
 * Chat with the nutrition assistant.
 */
export const sendChatMessage = async (
  history: ChatMessage[],
  newMessage: string
): Promise<string> => {
  const model = "gemini-2.5-flash";

  const chatHistory = history.map((msg) => ({
    role: msg.role,
    parts: [{ text: msg.text }],
  }));

  const chat = ai.chats.create({
    model: model,
    history: chatHistory,
    config: {
      systemInstruction: CHAT_SYSTEM_INSTRUCTION,
    },
  });

  const result = await chat.sendMessage({ message: newMessage });
  return result.text || "عذراً، لم أستطع الرد.";
};

/**
 * Calculate TDEE (Total Daily Energy Expenditure)
 */
export const calculateTDEE = (
    weight: number, 
    height: number, 
    age: number, 
    gender: 'male' | 'female', 
    activityLevel: 'sedentary' | 'light' | 'moderate' | 'active'
): number => {
    let bmr = (10 * weight) + (6.25 * height) - (5 * age);
    if (gender === 'male') {
        bmr += 5;
    } else {
        bmr -= 161;
    }

    const multipliers = {
        sedentary: 1.2,
        light: 1.375,
        moderate: 1.55,
        active: 1.725
    };

    return Math.round(bmr * multipliers[activityLevel]);
};