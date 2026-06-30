import { create } from 'zustand'

interface Protagonist {
  id: number
  worldViewId: number
  name: string
  gender: string
  age: string
  attributes: string
  background: string
  personality: string
  goals: string
  avatarUrl: string
  createdAt?: string
  updatedAt?: string
}

interface Item {
  id: number
  worldViewId: number
  name: string
  type: string
  rarity: string
  attributes: string
  description: string
  effects: string
  imageUrl: string
  createdAt?: string
  updatedAt?: string
}

interface CustomCard {
  id: number
  worldViewId: number
  name: string
  type: string
  rarity: string
  attributes: string
  description: string
  effects: string
  imageUrl: string
  createdAt?: string
  updatedAt?: string
}

interface ProtagonistState {
  protagonists: Protagonist[]
  currentProtagonist: Protagonist | null
  items: Item[]
  customCards: CustomCard[]
  
  setProtagonists: (protagonists: Protagonist[]) => void
  setCurrentProtagonist: (protagonist: Protagonist | null) => void
  setItems: (items: Item[]) => void
  setCustomCards: (customCards: CustomCard[]) => void
}

export const useProtagonistStore = create<ProtagonistState>((set) => ({
  protagonists: [],
  currentProtagonist: null,
  items: [],
  customCards: [],
  
  setProtagonists: (protagonists) => set({ protagonists }),
  setCurrentProtagonist: (protagonist) => set({ currentProtagonist: protagonist }),
  setItems: (items) => set({ items }),
  setCustomCards: (customCards) => set({ customCards }),
}))