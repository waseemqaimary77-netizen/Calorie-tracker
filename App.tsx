import React, { useState, useEffect, useRef } from 'react';
import { Navigation } from './components/Navigation';
import { 
  FoodItem, 
  ExerciseItem, 
  UserProfile, 
  WeightEntry, 
  MealType, 
  ChatMessage 
} from './types';
import { 
  analyzeFood, 
  sendChatMessage, 
  calculateTDEE, 
  estimateExerciseCalories,
  FoodAnalysisResult,
  DetectedFoodItem
} from './services/geminiService';
import { 
  Camera, 
  Type as TypeIcon, 
  Edit2, 
  Trash2, 
  Dumbbell, 
  CheckCircle, 
  Activity, 
  Send,
  Loader2,
  ChevronRight,
  TrendingUp,
  Scale,
  PlusCircle,
  Wand2,
  Droplets,
  Plus,
  Minus,
  Footprints,
  Play,
  PlayCircle,
  Share2,
  ThumbsUp
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';

// --- Utility Components ---

// Updated Card to accept HTML attributes (fix for onClick not working)
const Card: React.FC<React.HTMLAttributes<HTMLDivElement> & { children: React.ReactNode }> = ({ children, className = '', ...props }) => (
  <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 p-4 ${className}`} {...props}>
    {children}
  </div>
);

const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }> = ({ 
  children, 
  className = '', 
  variant = 'primary', 
  ...props 
}) => {
  const baseStyle = "px-4 py-3 rounded-xl font-bold transition-all active:scale-95 flex items-center justify-center gap-2";
  const variants = {
    primary: "bg-emerald-500 text-white hover:bg-emerald-600 shadow-emerald-200 shadow-lg",
    secondary: "bg-gray-100 text-gray-800 hover:bg-gray-200",
    danger: "bg-red-50 text-red-500 hover:bg-red-100",
    ghost: "bg-transparent text-gray-500 hover:text-gray-700"
  };
  return (
    <button className={`${baseStyle} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

// --- View Components ---

// 1. Dashboard View
const DashboardView: React.FC<{
  userProfile: UserProfile;
  foodLogs: FoodItem[];
  exerciseLogs: ExerciseItem[];
  weightHistory: WeightEntry[];
  waterIntake: number;
  setWaterIntake: (val: number) => void;
}> = ({ userProfile, foodLogs, exerciseLogs, weightHistory, waterIntake, setWaterIntake }) => {
  const today = new Date().setHours(0,0,0,0);
  const todaysFood = foodLogs.filter(f => f.timestamp >= today);
  const todaysExercise = exerciseLogs.filter(e => e.timestamp >= today);

  // Calculate based on serving weight ratio
  const totalCaloriesIn = todaysFood.reduce((acc, curr) => {
    const ratio = curr.servingWeight / curr.originalWeight;
    return acc + (curr.calories * ratio);
  }, 0);

  const totalCaloriesBurned = todaysExercise.reduce((acc, curr) => acc + curr.caloriesBurned, 0);
  const netCalories = totalCaloriesIn - totalCaloriesBurned;
  
  const target = userProfile.targetCalories || 2000;
  const remaining = target - netCalories;

  const macros = todaysFood.reduce((acc, curr) => {
    const ratio = curr.servingWeight / curr.originalWeight;
    return {
      protein: acc.protein + (curr.protein * ratio),
      carbs: acc.carbs + (curr.carbs * ratio),
      fat: acc.fat + (curr.fats * ratio),
    };
  }, { protein: 0, carbs: 0, fat: 0 });

  return (
    <div className="space-y-6 pb-20 p-4">
      <header className="flex justify-between items-center mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">مرحباً، {userProfile.name} 👋</h1>
          <p className="text-gray-500 text-sm">لنحقق أهدافك اليوم!</p>
        </div>
        <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 font-bold">
          {userProfile.name.charAt(0)}
        </div>
      </header>

      {/* Main Calorie Summary */}
      <Card className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white border-none shadow-xl shadow-emerald-200">
        <div className="flex justify-between items-center mb-2">
          <span className="text-emerald-100 font-medium">المتبقي</span>
          <span className="text-2xl font-bold">{Math.max(0, Math.round(remaining))}</span>
        </div>
        <div className="relative h-4 bg-emerald-900/30 rounded-full overflow-hidden mb-4">
          <div 
            className="absolute top-0 right-0 h-full bg-white transition-all duration-1000" 
            style={{ width: `${Math.min(100, (netCalories / target) * 100)}%` }}
          />
        </div>
        <div className="flex justify-between text-sm text-emerald-100">
          <div className="flex flex-col items-center">
            <span className="font-bold text-white">{Math.round(totalCaloriesIn)}</span>
            <span>أكلت</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="font-bold text-white">{Math.round(totalCaloriesBurned)}</span>
            <span>حرقت</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="font-bold text-white">{target}</span>
            <span>الهدف</span>
          </div>
        </div>
      </Card>

      {/* Water Summary Card (Read-only view) */}
      <Card className="bg-blue-50 border-blue-100">
          <div className="flex justify-between items-start mb-2">
             <div className="flex items-center gap-2 text-blue-800 font-bold">
                 <Droplets size={20} className="text-blue-500" />
                 ملخص الماء
             </div>
             <div className="text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded-full">
                 {waterIntake} / {userProfile.waterGoal || 2000} مل
             </div>
          </div>
          <div className="relative h-2 bg-blue-200 rounded-full overflow-hidden mt-2">
              <div 
                className="absolute top-0 right-0 h-full bg-blue-500 transition-all duration-500" 
                style={{ width: `${Math.min(100, (waterIntake / (userProfile.waterGoal || 2000)) * 100)}%` }}
              />
          </div>
          <p className="text-xs text-blue-400 mt-2 text-center">يمكنك إضافة الماء من قائمة "إضافة"</p>
      </Card>

      {/* Macros */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'بروتين', val: macros.protein, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'دهون', val: macros.fat, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'كارب', val: macros.carbs, color: 'text-blue-600', bg: 'bg-blue-50' }
        ].map((m) => (
          <Card key={m.label} className={`${m.bg} border-none flex flex-col items-center justify-center py-4`}>
            <span className={`text-xl font-bold ${m.color}`}>{Math.round(m.val)}g</span>
            <span className="text-gray-600 text-xs mt-1">{m.label}</span>
          </Card>
        ))}
      </div>

      {/* Meals Summary */}
      <h3 className="font-bold text-gray-800 text-lg mt-2">وجبات اليوم</h3>
      <div className="space-y-3">
        {todaysFood.length === 0 ? (
          <div className="text-center py-8 text-gray-400">لا يوجد وجبات مسجلة اليوم</div>
        ) : (
          todaysFood.map(food => {
             const ratio = food.servingWeight / food.originalWeight;
             return (
              <Card key={food.id} className="flex justify-between items-center p-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg shadow-sm
                    ${food.healthScore >= 8 ? 'bg-green-100 text-green-700' : food.healthScore >= 5 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}
                  `}>
                    {food.healthScore}
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-800">{food.name}</h4>
                    <p className="text-xs text-gray-500">{food.mealType} • {Math.round(food.calories * ratio)} سعرة</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs px-2 py-1 bg-gray-100 rounded-lg text-gray-600 font-bold">{Math.round(food.servingWeight)}g</span>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Exercises */}
      {todaysExercise.length > 0 && (
        <>
          <h3 className="font-bold text-gray-800 text-lg mt-2">النشاط الرياضي</h3>
          <div className="space-y-3">
            {todaysExercise.map(ex => (
              <Card key={ex.id} className="flex justify-between items-center p-3 bg-orange-50 border-orange-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-200 rounded-full flex items-center justify-center text-orange-700">
                    <Activity size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-800">{ex.name}</h4>
                    <p className="text-xs text-gray-500">
                        {ex.durationMinutes} دقيقة 
                        {ex.steps ? ` • ${ex.steps} خطوة` : ''}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-orange-600">-{ex.caloriesBurned}</span>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// 2. Logging View
interface EditableFoodItem extends DetectedFoodItem {
  currentWeight: number;
}

const LoggingView: React.FC<{
  onAddFood: (foods: FoodItem[]) => void;
  onAddExercise: (exercise: ExerciseItem) => void;
  onAddWater: (amount: number) => void;
  userWeight: number;
  currentWater: number;
}> = ({ onAddFood, onAddExercise, onAddWater, userWeight, currentWater }) => {
  const [mode, setMode] = useState<'food' | 'water' | 'exercise'>('food');
  const [loading, setLoading] = useState(false);
  const [calculatingEx, setCalculatingEx] = useState(false);
  
  // Food States
  const [detectedItems, setDetectedItems] = useState<EditableFoodItem[]>([]);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [selectedMeal, setSelectedMeal] = useState<MealType | null>(null);

  // Exercise States
  const [exName, setExName] = useState('');
  const [exCal, setExCal] = useState('');
  const [exDur, setExDur] = useState('');
  const [exSteps, setExSteps] = useState('');

  // Water States
  const [waterAmount, setWaterAmount] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      setImagePreview(base64String);
      setLoading(true);
      try {
        const rawBase64 = base64String.split(',')[1];
        const result = await analyzeFood({ imageBase64: rawBase64, mimeType: file.type });
        const editable = result.items.map(item => ({
            ...item,
            currentWeight: item.approximateWeightInGrams
        }));
        setDetectedItems(editable);
      } catch (err) {
        alert("حدث خطأ أثناء تحليل الصورة. حاول مرة أخرى.");
        setDetectedItems([]);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleTextAnalysis = async () => {
    if (!textInput.trim()) return;
    setLoading(true);
    try {
      const result = await analyzeFood({ text: textInput });
      const editable = result.items.map(item => ({
        ...item,
        currentWeight: item.approximateWeightInGrams
      }));
      setDetectedItems(editable);
    } catch (err) {
      alert("حدث خطأ أثناء تحليل النص.");
    } finally {
      setLoading(false);
    }
  };

  const updateItemWeight = (index: number, newWeight: number) => {
    const updated = [...detectedItems];
    updated[index].currentWeight = newWeight;
    setDetectedItems(updated);
  };

  const saveFood = () => {
    if (detectedItems.length === 0 || !selectedMeal) return;
    const foodsToAdd: FoodItem[] = detectedItems.map(item => ({
      id: Math.random().toString(36).substr(2, 9),
      name: item.foodName,
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fats: item.fats,
      healthScore: item.healthScore,
      healthReason: item.healthReason,
      mealType: selectedMeal,
      timestamp: Date.now(),
      originalWeight: item.approximateWeightInGrams,
      servingWeight: item.currentWeight
    }));
    onAddFood(foodsToAdd);
    setDetectedItems([]);
    setImagePreview(null);
    setTextInput('');
    setSelectedMeal(null);
  };

  const calculateExCalories = async () => {
    if (!exName || !exDur) return;
    setCalculatingEx(true);
    try {
      const stepsVal = exSteps ? parseInt(exSteps) : undefined;
      const cals = await estimateExerciseCalories(exName, parseInt(exDur), userWeight, stepsVal);
      setExCal(cals.toString());
    } catch (error) {
      alert("تعذر حساب السعرات");
    } finally {
      setCalculatingEx(false);
    }
  };

  const saveExercise = () => {
    if (!exName || !exCal) return;
    onAddExercise({
      id: Date.now().toString(),
      name: exName,
      caloriesBurned: parseInt(exCal),
      durationMinutes: parseInt(exDur) || 0,
      steps: exSteps ? parseInt(exSteps) : undefined,
      timestamp: Date.now()
    });
    setExName('');
    setExCal('');
    setExDur('');
    setExSteps('');
    alert("تمت إضافة التمرين!");
  };

  const addWater = (amount: number) => {
      onAddWater(amount);
  }

  return (
    <div className="p-4 pb-24 min-h-screen">
      <div className="flex gap-2 mb-6 bg-white p-1 rounded-xl shadow-sm">
        {(['food', 'water', 'exercise'] as const).map(m => (
             <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-3 rounded-lg font-bold text-sm transition-all ${
                    mode === m 
                    ? 'bg-emerald-500 text-white shadow-md' 
                    : 'text-gray-500 hover:bg-gray-50'
                }`}
             >
                {m === 'food' ? 'طعام' : m === 'water' ? 'ماء' : 'رياضة'}
             </button>
        ))}
      </div>

      {mode === 'food' && detectedItems.length === 0 && (
        <div className="space-y-6">
          <Card className="p-8 border-2 border-dashed border-emerald-200 flex flex-col items-center justify-center gap-4 cursor-pointer hover:bg-emerald-50 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <input 
              type="file" 
              accept="image/*"
              capture="environment" // Forces camera on mobile
              className="hidden" 
              ref={fileInputRef}
              onChange={handleImageUpload}
            />
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-2">
              <Camera size={32} />
            </div>
            <p className="text-gray-600 font-medium">التقط صورة أو اختر من المعرض</p>
          </Card>

          <div className="flex items-center gap-4">
            <div className="h-px bg-gray-200 flex-1"></div>
            <span className="text-gray-400 text-sm">أو اكتب وصفاً</span>
            <div className="h-px bg-gray-200 flex-1"></div>
          </div>

          <div className="flex gap-2">
            <input 
              type="text" 
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="مثال: بيض مقلي مع شريحة توست"
              className="flex-1 p-4 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <Button onClick={handleTextAnalysis} disabled={loading || !textInput}>
              {loading ? <Loader2 className="animate-spin" /> : <Send size={20} />}
            </Button>
          </div>
        </div>
      )}

      {loading && mode === 'food' && detectedItems.length === 0 && (
        <div className="fixed inset-0 bg-white/80 flex flex-col items-center justify-center z-50">
          <Loader2 className="w-12 h-12 text-emerald-500 animate-spin mb-4" />
          <p className="text-gray-600 font-medium">جاري تحليل الطعام وفصل المكونات...</p>
        </div>
      )}

      {detectedItems.length > 0 && mode === 'food' && (
        <div className="space-y-6 animate-fade-in">
          {imagePreview && (
            <img src={imagePreview} alt="Food" className="w-full h-48 object-cover rounded-2xl shadow-md" />
          )}
          
          <div className="space-y-4">
              <h2 className="text-lg font-bold text-gray-800 px-1">الأصناف المكتشفة ({detectedItems.length})</h2>
              
              {detectedItems.map((item, idx) => {
                  const ratio = item.currentWeight / item.approximateWeightInGrams;
                  return (
                    <Card key={idx} className="border border-emerald-100">
                        <div className="flex justify-between items-start mb-2">
                            <div>
                                <h3 className="font-bold text-gray-800 text-lg">{item.foodName}</h3>
                                <p className="text-xs text-gray-500">{item.healthReason}</p>
                            </div>
                            <div className="flex flex-col items-end">
                                <span className={`px-2 py-0.5 rounded text-xs font-bold text-white ${item.healthScore >= 7 ? 'bg-green-500' : 'bg-orange-500'}`}>
                                    {item.healthScore}/10
                                </span>
                                <span className="text-emerald-600 font-bold text-sm mt-1">{Math.round(item.calories * ratio)} سعرة</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 mt-3 bg-gray-50 p-2 rounded-xl">
                            <span className="text-gray-500 text-xs whitespace-nowrap">الوزن (جرام):</span>
                            <input 
                                type="number" 
                                value={item.currentWeight}
                                onChange={(e) => updateItemWeight(idx, parseFloat(e.target.value) || 0)}
                                className="flex-1 bg-white border border-gray-200 rounded-lg p-1 text-center font-bold text-gray-800"
                            />
                        </div>
                        
                        <div className="grid grid-cols-3 gap-2 mt-2 text-center text-xs text-gray-500">
                             <span>P: <b className="text-emerald-600">{Math.round(item.protein * ratio)}g</b></span>
                             <span>C: <b className="text-blue-600">{Math.round(item.carbs * ratio)}g</b></span>
                             <span>F: <b className="text-amber-600">{Math.round(item.fats * ratio)}g</b></span>
                        </div>
                    </Card>
                  );
              })}
          </div>

          <Card>
            <label className="text-sm font-medium text-gray-700 mb-2 block">نوع الوجبة للكل</label>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(MealType).map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedMeal(type)}
                  className={`p-3 rounded-xl border transition-all ${
                    selectedMeal === type 
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 font-bold' 
                      : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </Card>

          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => { setDetectedItems([]); setImagePreview(null); }} className="flex-1">
              إلغاء
            </Button>
            <Button onClick={saveFood} disabled={!selectedMeal} className="flex-[2]">
              <CheckCircle size={20} /> حفظ الكل
            </Button>
          </div>
        </div>
      )}

      {mode === 'water' && (
           <Card className="space-y-6 animate-fade-in text-center py-10">
                <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mx-auto text-blue-500">
                    <Droplets size={48} />
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">تسجيل شرب الماء</h2>
                    <p className="text-gray-500 mt-2">الإجمالي اليومي: <span className="text-blue-600 font-bold">{currentWater} مل</span></p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                    <button onClick={() => addWater(250)} className="bg-blue-50 hover:bg-blue-100 p-4 rounded-xl flex flex-col items-center gap-2 border border-blue-100 transition-colors">
                        <PlusCircle className="text-blue-500"/>
                        <span className="font-bold text-blue-700">كوب (250 مل)</span>
                    </button>
                    <button onClick={() => addWater(500)} className="bg-blue-50 hover:bg-blue-100 p-4 rounded-xl flex flex-col items-center gap-2 border border-blue-100 transition-colors">
                         <PlusCircle className="text-blue-500"/>
                        <span className="font-bold text-blue-700">قارورة (500 مل)</span>
                    </button>
                </div>

                <div className="flex gap-2 border-t pt-6 border-gray-100">
                    <input 
                        type="number" 
                        placeholder="كمية مخصصة (مل)" 
                        value={waterAmount}
                        onChange={e => setWaterAmount(e.target.value)}
                        className="flex-1 p-3 border rounded-xl"
                    />
                    <Button onClick={() => { if(waterAmount) { addWater(parseInt(waterAmount)); setWaterAmount(''); } }} disabled={!waterAmount}>
                        إضافة
                    </Button>
                </div>
           </Card>
      )}

      {mode === 'exercise' && (
        <Card className="space-y-4 animate-fade-in">
          <h2 className="text-lg font-bold text-gray-800 mb-2">تسجيل نشاط رياضي</h2>
          <div>
            <label className="text-sm text-gray-600">اسم التمرين</label>
            <input 
              type="text" 
              value={exName}
              onChange={e => setExName(e.target.value)}
              className="w-full mt-1 p-3 border border-gray-200 rounded-xl"
              placeholder="مثال: ركض، سباحة، رفع أثقال"
            />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
                <label className="text-sm text-gray-600">المدة (دقيقة)</label>
                <input 
                type="number" 
                value={exDur}
                onChange={e => setExDur(e.target.value)}
                className="w-full mt-1 p-3 border border-gray-200 rounded-xl"
                placeholder="0"
                />
            </div>
            <div className="flex-1">
                <label className="text-sm text-gray-600">الخطوات (اختياري)</label>
                <div className="relative">
                    <input 
                    type="number" 
                    value={exSteps}
                    onChange={e => setExSteps(e.target.value)}
                    className="w-full mt-1 p-3 border border-gray-200 rounded-xl pl-8"
                    placeholder="0"
                    />
                    <Footprints size={16} className="absolute left-3 top-4 text-gray-400" />
                </div>
            </div>
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="text-sm text-gray-600">السعرات المحروقة</label>
              <input 
                type="number" 
                value={exCal}
                onChange={e => setExCal(e.target.value)}
                className="w-full mt-1 p-3 border border-gray-200 rounded-xl"
                placeholder="0"
              />
            </div>
            <button 
                onClick={calculateExCalories} 
                disabled={!exName || !exDur || calculatingEx}
                className="p-3 bg-indigo-500 text-white rounded-xl mb-[1px] h-[50px] flex items-center justify-center disabled:opacity-50 shadow-md active:scale-95 transition-transform"
                title="توقع السعرات الذكي"
            >
                {calculatingEx ? <Loader2 className="animate-spin"/> : <Wand2 size={24} />}
            </button>
          </div>
          <p className="text-xs text-gray-400">اضغط على العصا السحرية لحساب السعرات تلقائياً بناءً على بياناتك.</p>

          <Button onClick={saveExercise} className="w-full mt-4">
            تسجيل التمرين
          </Button>
        </Card>
      )}
    </div>
  );
};

// 3. Motivation View (Updated for App-like experience)
const MotivationView: React.FC = () => {
    // Updated video list based on user request (Ahmed Aburob, TikTok transformations)
    const videos = [
        { id: '1', title: 'أخيراً نحفت! - أحمد أبو الرب (قصة ملهمة)', url: 'https://www.youtube.com/embed/z_eJ3t8O7_k' }, 
        { id: '2', title: 'تحولات تيك توك مذهلة - قبل وبعد (2024)', url: 'https://www.youtube.com/embed/J72scQ4bQ9M' },
        { id: '3', title: 'تجميعة تيك توك: ناس نحفوا وتغيرت حياتهم', url: 'https://www.youtube.com/embed/G1N88t0q2lA' },
        { id: '4', title: 'كيف خسرت وزني؟ نصائح عملية', url: 'https://www.youtube.com/embed/ml6cT4AZdqI' }
    ];

    return (
        <div className="p-4 pb-24 space-y-6">
            <header className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">قصص نجاح 🔥</h1>
                    <p className="text-gray-500 text-sm">استلهم من تجارب الآخرين</p>
                </div>
            </header>

            <div className="space-y-6">
                {videos.map(video => (
                    <div key={video.id} className="bg-white rounded-3xl overflow-hidden shadow-lg border border-gray-100">
                        {/* Video Container - 16:9 Aspect Ratio */}
                        <div className="relative pt-[56.25%] bg-black group">
                            <iframe 
                                className="absolute top-0 left-0 w-full h-full"
                                src={video.url} 
                                title={video.title}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                                allowFullScreen
                            ></iframe>
                        </div>
                        
                        {/* Video Info */}
                        <div className="p-5">
                            <h3 className="font-bold text-gray-900 text-lg leading-snug mb-2">
                                {video.title}
                            </h3>
                            
                            <div className="flex items-center justify-between mt-3">
                                <div className="flex items-center gap-2 text-sm text-gray-500">
                                    <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                                        <PlayCircle size={16} className="text-red-600 fill-current" />
                                    </div>
                                    <span>مشاهدة الفيديو</span>
                                </div>
                                <div className="flex gap-3">
                                    <button className="text-gray-400 hover:text-red-500 transition-colors">
                                        <ThumbsUp size={20} />
                                    </button>
                                    <button className="text-gray-400 hover:text-blue-500 transition-colors">
                                        <Share2 size={20} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            
            <div className="bg-gradient-to-r from-emerald-500 to-teal-600 p-6 rounded-3xl text-center text-white shadow-lg shadow-emerald-200">
                <p className="font-bold text-lg mb-2">هل لديك قصة نجاح؟</p>
                <p className="text-sm opacity-90 mb-4">شاركنا قصتك لتكون مصدر إلهام للآخرين!</p>
                <button className="bg-white text-emerald-600 px-6 py-2 rounded-full font-bold text-sm hover:bg-gray-50 transition-colors">
                    شارك قصتك الآن
                </button>
            </div>
        </div>
    );
};

// 4. Chat View (Unchanged)
const ChatView: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'model', text: 'مرحباً! أنا مساعدك الصحي. اسألني عن تقييم وجباتك، أو نصائح للعشاء، أو أي شيء يخص التغذية.', timestamp: Date.now() }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const responseText = await sendChatMessage(messages, input);
      const aiMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: 'model', text: responseText, timestamp: Date.now() };
      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
       // Silent error
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-gray-50">
      <header className="bg-white p-4 shadow-sm z-10">
        <h1 className="text-lg font-bold text-center text-gray-800">المساعد الذكي 🤖</h1>
      </header>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-4 rounded-2xl ${
              msg.role === 'user' 
                ? 'bg-emerald-500 text-white rounded-br-none' 
                : 'bg-white text-gray-800 shadow-sm rounded-bl-none border border-gray-100'
            }`}>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white p-4 rounded-2xl rounded-bl-none shadow-sm flex gap-2">
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75" />
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-150" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-white border-t border-gray-200">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="اكتب رسالتك..."
            className="flex-1 p-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
            onKeyDown={e => e.key === 'Enter' && handleSend()}
          />
          <button 
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="p-3 bg-emerald-500 text-white rounded-xl disabled:opacity-50"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

// 5. Profile View (Unchanged)
const ProfileView: React.FC<{
  profile: UserProfile;
  weightHistory: WeightEntry[];
  onUpdateProfile: (p: UserProfile) => void;
  onAddWeight: (w: WeightEntry) => void;
}> = ({ profile, weightHistory, onUpdateProfile, onAddWeight }) => {
  const [editing, setEditing] = useState(false);
  const [tempProfile, setTempProfile] = useState(profile);
  const [newWeight, setNewWeight] = useState('');

  const handleSaveProfile = () => {
    // Recalculate target calories based on new stats
    const tdee = calculateTDEE(
      tempProfile.weight,
      tempProfile.height,
      tempProfile.age,
      tempProfile.gender,
      tempProfile.activityLevel
    );
    const updatedProfile = { ...tempProfile, targetCalories: tdee };
    onUpdateProfile(updatedProfile);
    setEditing(false);
  };

  const handleAddWeight = () => {
    if(!newWeight) return;
    const w = parseFloat(newWeight);
    if(w > 0) {
        const entry: WeightEntry = {
            date: new Date().toISOString().split('T')[0],
            weight: w
        };
        // This function now needs to trigger profile update in parent
        onAddWeight(entry);
        setNewWeight('');
    }
  };

  const chartData = [...weightHistory].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <div className="p-4 pb-24 space-y-6">
       <header className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">الملف الشخصي</h1>
        <button 
            onClick={() => editing ? handleSaveProfile() : setEditing(true)}
            className="text-emerald-600 font-bold text-sm"
        >
            {editing ? 'حفظ' : 'تعديل'}
        </button>
      </header>

      {editing ? (
        <Card className="space-y-4">
             <div>
                <label className="text-xs text-gray-500">الاسم</label>
                <input value={tempProfile.name} onChange={e => setTempProfile({...tempProfile, name: e.target.value})} className="w-full p-2 border rounded-lg"/>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="text-xs text-gray-500">العمر</label>
                    <input type="number" value={tempProfile.age} onChange={e => setTempProfile({...tempProfile, age: Number(e.target.value)})} className="w-full p-2 border rounded-lg"/>
                </div>
                <div>
                    <label className="text-xs text-gray-500">الطول (سم)</label>
                    <input type="number" value={tempProfile.height} onChange={e => setTempProfile({...tempProfile, height: Number(e.target.value)})} className="w-full p-2 border rounded-lg"/>
                </div>
            </div>
             <div>
                <label className="text-xs text-gray-500">مستوى النشاط</label>
                <select 
                    value={tempProfile.activityLevel} 
                    onChange={e => setTempProfile({...tempProfile, activityLevel: e.target.value as any})}
                    className="w-full p-2 border rounded-lg"
                >
                    <option value="sedentary">خامل (قليل الحركة)</option>
                    <option value="light">خفيف (1-3 أيام)</option>
                    <option value="moderate">متوسط (3-5 أيام)</option>
                    <option value="active">نشيط (6-7 أيام)</option>
                </select>
            </div>
            <div>
                 <label className="text-xs text-gray-500">الجنس</label>
                 <div className="flex gap-4 mt-1">
                     <label className="flex items-center gap-2">
                         <input type="radio" checked={tempProfile.gender === 'male'} onChange={() => setTempProfile({...tempProfile, gender: 'male'})} /> ذكر
                     </label>
                     <label className="flex items-center gap-2">
                         <input type="radio" checked={tempProfile.gender === 'female'} onChange={() => setTempProfile({...tempProfile, gender: 'female'})} /> أنثى
                     </label>
                 </div>
            </div>
            <div>
                 <label className="text-xs text-gray-500">هدف شرب الماء (مل)</label>
                 <input type="number" value={tempProfile.waterGoal || 2000} onChange={e => setTempProfile({...tempProfile, waterGoal: Number(e.target.value)})} className="w-full p-2 border rounded-lg"/>
            </div>
        </Card>
      ) : (
        <Card className="flex flex-col gap-4">
            <div className="flex justify-between border-b pb-2">
                <span className="text-gray-500">احتياجك اليومي</span>
                <span className="font-bold text-emerald-600">{profile.targetCalories} سعرة</span>
            </div>
            <div className="flex justify-between border-b pb-2">
                <span className="text-gray-500">هدف الماء</span>
                <span className="font-bold text-blue-600">{profile.waterGoal || 2000} مل</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                    <span className="block text-gray-400 text-xs">الوزن</span>
                    <span className="font-bold">{profile.weight} kg</span>
                </div>
                 <div>
                    <span className="block text-gray-400 text-xs">الطول</span>
                    <span className="font-bold">{profile.height} cm</span>
                </div>
                 <div>
                    <span className="block text-gray-400 text-xs">العمر</span>
                    <span className="font-bold">{profile.age}</span>
                </div>
            </div>
        </Card>
      )}

      {/* Weight Tracker */}
      <Card className="p-4">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <TrendingUp size={20} className="text-emerald-500"/>
              تطور الوزن
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0"/>
                    <XAxis dataKey="date" tick={{fontSize: 10}} stroke="#9ca3af"/>
                    <YAxis domain={['dataMin - 2', 'dataMax + 2']} hide/>
                    <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Line type="monotone" dataKey="weight" stroke="#10B981" strokeWidth={3} dot={{r: 4, fill: '#10B981'}} />
                </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 flex gap-2">
              <input 
                type="number" 
                placeholder="وزنك الحالي" 
                value={newWeight}
                onChange={e => setNewWeight(e.target.value)}
                className="flex-1 p-2 border border-gray-200 rounded-xl"
              />
              <button 
                onClick={handleAddWeight}
                className="bg-emerald-500 text-white p-2 rounded-xl"
              >
                  <PlusCircle />
              </button>
          </div>
      </Card>
    </div>
  );
};

// --- Main App Component ---

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // -- State --
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: 'أحمد',
    age: 25,
    height: 175,
    weight: 80,
    gender: 'male',
    activityLevel: 'moderate',
    targetCalories: 2400,
    waterGoal: 2500
  });

  const [foodLogs, setFoodLogs] = useState<FoodItem[]>([]);
  const [exerciseLogs, setExerciseLogs] = useState<ExerciseItem[]>([]);
  const [waterIntake, setWaterIntake] = useState(0);

  const [weightHistory, setWeightHistory] = useState<WeightEntry[]>([
      { date: '2023-10-01', weight: 85 },
      { date: '2023-10-15', weight: 83 },
      { date: '2023-10-25', weight: 81 },
      { date: '2023-11-01', weight: 80 },
  ]);

  // Initial Calculation effect
  useEffect(() => {
     if(userProfile.targetCalories === 0) {
         const tdee = calculateTDEE(userProfile.weight, userProfile.height, userProfile.age, userProfile.gender, userProfile.activityLevel);
         setUserProfile(prev => ({ ...prev, targetCalories: tdee }));
     }
  }, []);

  const handleAddFood = (foods: FoodItem[]) => {
    setFoodLogs(prev => [...foods, ...prev]);
    setActiveTab('dashboard'); 
  };

  const handleAddExercise = (ex: ExerciseItem) => {
    setExerciseLogs(prev => [ex, ...prev]);
    setActiveTab('dashboard');
  };

  const handleAddWeightEntry = (entry: WeightEntry) => {
      // 1. Update History
      setWeightHistory(prev => [...prev, entry]);
      
      // 2. Recalculate TDEE based on new weight
      const newTdee = calculateTDEE(
          entry.weight, 
          userProfile.height, 
          userProfile.age, 
          userProfile.gender, 
          userProfile.activityLevel
      );

      // 3. Update Profile state immediately
      setUserProfile(prev => ({ 
          ...prev, 
          weight: entry.weight,
          targetCalories: newTdee 
      }));
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView 
                  userProfile={userProfile} 
                  foodLogs={foodLogs} 
                  exerciseLogs={exerciseLogs} 
                  weightHistory={weightHistory} 
                  waterIntake={waterIntake}
                  setWaterIntake={setWaterIntake}
               />;
      case 'log':
        return <LoggingView 
                  onAddFood={handleAddFood} 
                  onAddExercise={handleAddExercise} 
                  onAddWater={(amount) => setWaterIntake(prev => prev + amount)}
                  userWeight={userProfile.weight} 
                  currentWater={waterIntake}
                />;
      case 'motivation':
        return <MotivationView />;
      case 'chat':
        return <ChatView />;
      case 'profile':
        return <ProfileView 
                  profile={userProfile} 
                  weightHistory={weightHistory} 
                  onUpdateProfile={setUserProfile}
                  onAddWeight={handleAddWeightEntry}
                />;
      default:
        return <DashboardView 
                  userProfile={userProfile} 
                  foodLogs={foodLogs} 
                  exerciseLogs={exerciseLogs} 
                  weightHistory={weightHistory} 
                  waterIntake={waterIntake}
                  setWaterIntake={setWaterIntake}
                />;
    }
  };

  return (
    <div className="max-w-md mx-auto bg-gray-50 min-h-screen shadow-2xl overflow-hidden relative">
      <main className="h-full overflow-y-auto no-scrollbar">
        {renderContent()}
      </main>
      <Navigation currentTab={activeTab} setTab={setActiveTab} />
    </div>
  );
};

export default App;