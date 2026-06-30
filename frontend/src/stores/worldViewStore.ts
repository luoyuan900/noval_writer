import { create } from 'zustand'

interface WorldView {
  id: number
  novelId: number
  name: string
  description: string
  createdAt: string
}

interface Character {
  id: number
  worldViewId: number
  name: string
  role: string
  attributes: string
  biography: string
  avatarUrl: string
}

interface Organization {
  id: number
  worldViewId: number
  name: string
  type: string
  details: string
}

interface Setting {
  id: number
  worldViewId: number
  name: string
  category: string
  content: string
  sortOrder: number
}

interface Outline {
  id: number
  novelId: number
  arcNumber: number
  arcTitle: string
  summary: string
  plotPoints: string
  parentId: number | null
}

interface WorldViewState {
  worldViews: WorldView[]
  currentWorldView: WorldView | null
  characters: Character[]
  organizations: Organization[]
  settings: Setting[]
  outlines: Outline[]
  
  setWorldViews: (worldViews: WorldView[]) => void
  setCurrentWorldView: (worldView: WorldView | null) => void
  setCharacters: (characters: Character[]) => void
  setOrganizations: (organizations: Organization[]) => void
  setSettings: (settings: Setting[]) => void
  setOutlines: (outlines: Outline[]) => void
}

export const useWorldViewStore = create<WorldViewState>((set) => ({
  worldViews: [],
  currentWorldView: null,
  characters: [],
  organizations: [],
  settings: [],
  outlines: [],
  
  setWorldViews: (worldViews) => set({ worldViews }),
  setCurrentWorldView: (worldView) => set({ currentWorldView: worldView }),
  setCharacters: (characters) => set({ characters }),
  setOrganizations: (organizations) => set({ organizations }),
  setSettings: (settings) => set({ settings }),
  setOutlines: (outlines) => set({ outlines }),
}))