import { create } from 'zustand'

interface Novel {
  id: number
  title: string
  description: string
  genre: string
  totalWords: number
  createdAt: string
}

interface Chapter {
  id: number
  novelId: number
  title: string
  chapterNumber: number
  content: string
  wordCount: number
  updatedAt: string
}

interface NovelState {
  novels: Novel[]
  currentNovel: Novel | null
  chapters: Chapter[]
  currentChapter: Chapter | null
  setNovels: (novels: Novel[]) => void
  setCurrentNovel: (novel: Novel | null) => void
  setChapters: (chapters: Chapter[]) => void
  setCurrentChapter: (chapter: Chapter | null) => void
  updateChapterContent: (chapterId: number, content: string) => void
}

export const useNovelStore = create<NovelState>((set) => ({
  novels: [],
  currentNovel: null,
  chapters: [],
  currentChapter: null,
  setNovels: (novels) => set({ novels }),
  setCurrentNovel: (novel) => set({ currentNovel: novel }),
  setChapters: (chapters) => set({ chapters }),
  setCurrentChapter: (chapter) => set({ currentChapter: chapter }),
  updateChapterContent: (chapterId, content) =>
    set((state) => ({
      chapters: state.chapters.map((ch) =>
        ch.id === chapterId ? { ...ch, content, wordCount: content.length, updatedAt: new Date().toISOString() } : ch
      ),
      currentChapter:
        state.currentChapter?.id === chapterId
          ? { ...state.currentChapter, content, wordCount: content.length, updatedAt: new Date().toISOString() }
          : state.currentChapter,
    })),
}))