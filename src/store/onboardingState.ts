import { create } from 'zustand';

interface OnboardingState {
  isOnboarded: boolean;
  setOnboarded: (v: boolean) => void;
}

export const useOnboardingState = create<OnboardingState>((set) => ({
  isOnboarded: false,
  setOnboarded: (v) => set({ isOnboarded: v }),
}));
