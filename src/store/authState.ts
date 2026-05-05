import { create } from 'zustand';

interface AuthState {
  isAuthed: boolean;
  setAuthed: (v: boolean) => void;
}

export const useAuthState = create<AuthState>((set) => ({
  isAuthed: false,
  setAuthed: (v) => set({ isAuthed: v }),
}));
