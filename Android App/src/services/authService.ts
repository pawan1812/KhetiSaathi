export interface FarmerUser {
  id: string;
  name: string;
  phone: string;
  district: string;
  state: string;
  acres: number;
  crops: string[];
  avatar: string;
  isRegistered?: boolean;
}

export const DEMO_FARMERS: FarmerUser[] = [
  {
    id: "f-rajesh",
    name: "Rajesh Kumar (राजेश कुमार)",
    phone: "9823012345",
    district: "Wardha",
    state: "Maharashtra",
    acres: 5,
    crops: ["Cotton", "Soybean"],
    avatar: "👨‍🌾",
  },
  {
    id: "f-priya",
    name: "Priya Devi (प्रिया देवी)",
    phone: "9812054321",
    district: "Karnal",
    state: "Haryana",
    acres: 3,
    crops: ["Wheat", "Mustard"],
    avatar: "👩‍🌾",
  },
  {
    id: "f-ramesh",
    name: "Ramesh Shinde (रमेश शिंदे)",
    phone: "9876543210",
    district: "Baramati, Pune",
    state: "Maharashtra",
    acres: 8,
    crops: ["Sugarcane", "Onion"],
    avatar: "🚜",
  },
];

let currentSessionUser: FarmerUser | null = DEMO_FARMERS[0]; // Default logged in as Rajesh

export function getActiveFarmer(): FarmerUser | null {
  return currentSessionUser;
}

export function setActiveFarmer(user: FarmerUser | null): void {
  currentSessionUser = user;
}

export function loginWithDemoFarmer(id: string): FarmerUser {
  const farmer = DEMO_FARMERS.find((f) => f.id === id) || DEMO_FARMERS[0];
  currentSessionUser = farmer;
  return farmer;
}

export function loginWithMobileOtp(phone: string, otp: string): { success: boolean; user?: FarmerUser; error?: string } {
  if (!phone || phone.length < 10) {
    return { success: false, error: "कृपया १० अंकी वैध मोबाईल नंबर प्रविष्ट करा." };
  }
  if (!otp || otp.length < 4) {
    return { success: false, error: "कृपया वैध ४ अंकी ओटीपी प्रविष्ट करा (उदा. 1234)." };
  }

  // Find existing or create instant session
  const existing = DEMO_FARMERS.find((f) => f.phone === phone);
  if (existing) {
    currentSessionUser = existing;
    return { success: true, user: existing };
  }

  const newFarmer: FarmerUser = {
    id: `f-mob-${Date.now()}`,
    name: `शेतकरी (${phone.slice(-4)})`,
    phone,
    district: "Maharashtra",
    state: "Maharashtra",
    acres: 4,
    crops: ["Cotton", "Soybean"],
    avatar: "🌾",
    isRegistered: true,
  };
  currentSessionUser = newFarmer;
  return { success: true, user: newFarmer };
}

export function registerNewFarmer(data: {
  name: string;
  phone: string;
  district: string;
  state: string;
  acres: number;
  crops: string[];
}): { success: boolean; user?: FarmerUser; error?: string } {
  if (!data.name.trim()) return { success: false, error: "कृपया आपले पूर्ण नाव प्रविष्ट करा." };
  if (!data.phone.trim() || data.phone.length < 10) return { success: false, error: "कृपया १० अंकी मोबाईल नंबर प्रविष्ट करा." };

  const newFarmer: FarmerUser = {
    id: `f-reg-${Date.now()}`,
    name: data.name.trim(),
    phone: data.phone.trim(),
    district: data.district.trim() || "Vidarbha",
    state: data.state.trim() || "Maharashtra",
    acres: Math.max(1, data.acres || 3),
    crops: data.crops.length > 0 ? data.crops : ["Cotton", "Soybean"],
    avatar: "🌾",
    isRegistered: true,
  };

  currentSessionUser = newFarmer;
  return { success: true, user: newFarmer };
}

export function logoutFarmer(): void {
  currentSessionUser = null;
}
