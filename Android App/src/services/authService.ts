import { apiFetch } from "./apiClient";
import { AuthenticatedFarmer, useAppStore } from "../store/useAppStore";

export interface FarmerUser extends AuthenticatedFarmer {
  id?: string;
}

export interface LoginResult {
  success: boolean;
  user?: AuthenticatedFarmer;
  error?: string;
  offlineMode?: boolean;
}

export interface RegisterPayload {
  username: string;
  name: string;
  phone: string;
  password: string;
  district: string;
  state: string;
  village?: string;
  acres: number;
  crops: string[];
}

export const VERIFIED_DEMO_ACCOUNTS = [
  {
    uid: "user-001",
    username: "rajesh",
    phone: "9876543210",
    passwordHint: "demo123",
    name: "Rajesh Kumar",
    district: "Ludhiana",
    state: "Punjab",
    acres: 12,
    crops: ["Wheat", "Rice", "Mustard"],
  },
  {
    uid: "user-002",
    username: "priya",
    phone: "8765432109",
    passwordHint: "farmer2",
    name: "Priya Devi",
    district: "Meerut",
    state: "Uttar Pradesh",
    acres: 7,
    crops: ["Sugarcane", "Wheat", "Vegetables"],
  },
  {
    uid: "user-003",
    username: "suresh",
    phone: "7654321098",
    passwordHint: "agri2026",
    name: "Suresh Patel",
    district: "Nashik",
    state: "Maharashtra",
    acres: 18,
    crops: ["Grapes", "Onion", "Cotton"],
  },
];

export async function loginFarmer(identifier: string, password: string): Promise<LoginResult> {
  if (!identifier.trim() || !password) {
    return {
      success: false,
      error: "Please enter username/mobile number and password.",
    };
  }

  const res = await apiFetch<{
    success: boolean;
    user?: AuthenticatedFarmer;
    sessionToken?: string;
    error?: string;
  }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ identifier: identifier.trim(), password }),
    timeoutMs: 9000,
  });

  if (res.ok && res.data?.success && res.data.user) {
    const token = res.data.sessionToken || `ks-${Date.now()}`;
    await useAppStore.getState().setUserSession(res.data.user, token);
    return { success: true, user: res.data.user };
  }

  // Only allow offline demo login if network is unreachable and user explicitly selected a verified demo account
  if (res.isNetworkError) {
    const cleanId = identifier.trim().toLowerCase();
    const match = VERIFIED_DEMO_ACCOUNTS.find(
      (d) =>
        (d.username === cleanId || d.phone === cleanId) &&
        password === d.passwordHint
    );
    if (match) {
      const offlineUser: AuthenticatedFarmer = {
        uid: match.uid,
        username: match.username,
        name: match.name,
        phone: match.phone,
        district: match.district,
        state: match.state,
        acres: match.acres,
        crops: match.crops,
      };
      await useAppStore.getState().setUserSession(offlineUser, `offline-demo-${match.uid}`);
      return { success: true, user: offlineUser, offlineMode: true };
    }
    return {
      success: false,
      error: "Network unavailable. Connect to internet to verify credentials.",
    };
  }

  return {
    success: false,
    error: res.error || "Invalid credentials. Please try again.",
  };
}

export async function registerFarmerAccount(payload: RegisterPayload): Promise<LoginResult> {
  if (!payload.name.trim() || !payload.phone.trim() || !payload.password) {
    return {
      success: false,
      error: "Name, 10-digit mobile number, and password are required.",
    };
  }

  const res = await apiFetch<{
    success: boolean;
    user?: AuthenticatedFarmer;
    sessionToken?: string;
    error?: string;
  }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
    timeoutMs: 10000,
  });

  if (res.ok && res.data?.success && res.data.user) {
    const token = res.data.sessionToken || `ks-${Date.now()}`;
    await useAppStore.getState().setUserSession(res.data.user, token);
    return { success: true, user: res.data.user };
  }

  return {
    success: false,
    error: res.error || "Registration failed. Please check your details and connection.",
  };
}

export async function refreshFarmerProfile(uid: string): Promise<AuthenticatedFarmer | null> {
  const res = await apiFetch<{ success: boolean; profile?: AuthenticatedFarmer }>(
    `/api/user/profile?uid=${encodeURIComponent(uid)}`,
    { timeoutMs: 7000 }
  );
  if (res.ok && res.data?.success && res.data.profile) {
    useAppStore.getState().updateUserProfile(res.data.profile);
    return res.data.profile;
  }
  return null;
}

export async function saveFarmerProfileToBackend(
  uid: string,
  updates: Partial<AuthenticatedFarmer>
): Promise<{ success: boolean; profile?: AuthenticatedFarmer; error?: string }> {
  const res = await apiFetch<{ success: boolean; profile?: AuthenticatedFarmer; error?: string }>(
    "/api/user/profile",
    {
      method: "POST",
      body: JSON.stringify({ uid, ...updates }),
      timeoutMs: 8000,
    }
  );
  if (res.ok && res.data?.success && res.data.profile) {
    useAppStore.getState().updateUserProfile(res.data.profile);
    return { success: true, profile: res.data.profile };
  }
  return { success: false, error: res.error || "Failed to update profile" };
}

export const DEMO_FARMERS: FarmerUser[] = VERIFIED_DEMO_ACCOUNTS.map((d) => ({
  id: d.uid,
  uid: d.uid,
  username: d.username,
  name: d.name,
  phone: d.phone,
  district: d.district,
  state: d.state,
  acres: d.acres,
  crops: d.crops,
}));

export function loginWithDemoFarmer(id: string): FarmerUser {
  const match = VERIFIED_DEMO_ACCOUNTS.find((d) => d.uid === id) || VERIFIED_DEMO_ACCOUNTS[0];
  const user: FarmerUser = {
    id: match.uid,
    uid: match.uid,
    username: match.username,
    name: match.name,
    phone: match.phone,
    district: match.district,
    state: match.state,
    acres: match.acres,
    crops: match.crops,
  };
  useAppStore.getState().setUserSession(user, `demo-${match.uid}`).catch(() => {});
  return user;
}

export function loginWithMobileOtp(phone: string, otp: string): { success: boolean; user?: FarmerUser; error?: string } {
  if (!phone || phone.length < 10 || !otp || otp.length < 4) {
    return { success: false, error: "Please provide valid phone and OTP." };
  }
  const match = DEMO_FARMERS.find((f) => f.phone === phone) || DEMO_FARMERS[0];
  useAppStore.getState().setUserSession(match, `otp-${match.uid}`).catch(() => {});
  return { success: true, user: match };
}

export function registerNewFarmer(data: {
  name: string;
  phone: string;
  district: string;
  state: string;
  acres: number;
  crops: string[];
}): { success: boolean; user?: FarmerUser; error?: string } {
  const newUser: FarmerUser = {
    id: `f-${Date.now()}`,
    uid: `f-${Date.now()}`,
    name: data.name,
    phone: data.phone,
    district: data.district,
    state: data.state,
    acres: data.acres,
    crops: data.crops,
  };
  useAppStore.getState().setUserSession(newUser, `reg-${newUser.uid}`).catch(() => {});
  return { success: true, user: newUser };
}

export function getActiveFarmer(): FarmerUser | null {
  return useAppStore.getState().user;
}

export async function logoutFarmer(): Promise<void> {
  await apiFetch("/api/auth/logout", { method: "POST", timeoutMs: 3000 }).catch(() => {});
  await useAppStore.getState().logout();
}
