import { useState, useEffect, useCallback, useRef, type MutableRefObject } from 'react'
import type { Editor } from '@tiptap/react'
import api from '../utils/api'
import { showError } from '../utils/error'

export interface Chapter {
  id: number
  novelId: number
  title: string
  chapterNumber: number
  content: string
  wordCount: number
  updatedAt: string
}

interface UseAutoSaveOptions {
  currentChapter: Chapter | null
  editorRef: MutableRefObject<Editor | null>
  setChapters: React.Dispatch<React.SetStateAction<Chapter[]>>
  setCurrentChapter: React.Dispatch<React.SetStateAction<Chapter | null>>
}

interface UseAutoSaveReturn {
  saving: boolean
  saveStatus: 'idle' | 'saving' | 'saved'
  lastSavedAt: Date | null
  dirty: boolean
  wordCount: number
  setDirty: (v: boolean) => void
  setWordCount: (n: number) => void
  setLastSavedAt: React.Dispatch<React.SetStateAction<Date | null>>
  saveChapter: () => Promise<void>
  setSaveStatus: React.Dispatch<React.SetStateAction<'idle' | 'saving' | 'saved'>>
  skipSaveRef: React.MutableRefObject<boolean>
  formatLastSaved: (date: Date | null) => string
  updateChapterAndChapters: (content: string, wordCount: number) => void
}

/**
 * 自动保存 Hook：
 * - 30 秒定时器，仅当 dirty 且 currentChapter 时触发
 * - beforeunload 警告
 * - 暴露 saveChapter / formatLastSaved / updateChapterAndChapters 等
 */
export function useAutoSave({
  currentChapter,
  editorRef,
  setChapters,
  setCurrentChapter,
}: UseAutoSaveOptions): UseAutoSaveReturn {
  const [saving, setSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null)
  const [dirty, setDirty] = useState(false)
  const [wordCount, setWordCount] = useState(0)
  // 程序化 setContent（如切换章节）触发的更新跳过保存
  const skipSaveRef = useRef(false)

  // 静默更新 currentChapter 与 chapters 数组（不重新加载列表，避免闪烁）
  const updateChapterAndChapters = useCallback(
    (content: string, wc: number) => {
      if (!currentChapter) return
      setCurrentChapter((prev) =>
        prev ? { ...prev, content, wordCount: wc, updatedAt: new Date().toISOString() } : prev
      )
      setChapters((prev) =>
        prev.map((ch) =>
          ch.id === currentChapter.id ? { ...ch, content, wordCount: wc } : ch
        )
      )
    },
    [currentChapter, setCurrentChapter, setChapters]
  )

  const saveChapter = useCallback(async () => {
    const editor = editorRef.current
    if (!currentChapter || !editor) return

    setSaving(true)
    setSaveStatus('saving')
    try {
      const content = editor.getHTML()
      const text = editor.getText()
      await api.put(`/chapters/${currentChapter.id}`, {
        content,
        wordCount: text.length,
      })
      setDirty(false)
      setSaveStatus('saved')
      setLastSavedAt(new Date())
      updateChapterAndChapters(content, text.length)
    } catch (error) {
      showError(error, '保存失败')
      setSaveStatus('idle')
    } finally {
      setSaving(false)
    }
  }, [currentChapter, editorRef, updateChapterAndChapters])

  // 自动保存：30 秒定时器，仅当 dirty 且 currentChapter 时触发
  useEffect(() => {
    const timer = setInterval(() => {
      if (dirty && currentChapter) {
        saveChapter()
      }
    }, 30000)
    return () => clearInterval(timer)
  }, [dirty, currentChapter, saveChapter])

  // beforeunload：有未保存内容时警告
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [dirty])

  const formatLastSaved = (date: Date | null) => {
    if (!date) return ''
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    if (diff < 60000) return '刚刚保存'
    if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前保存`
    if (diff < 86400000 && now.toDateString() === date.toDateString()) {
      return `今天 ${date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })} 保存`
    }
    return date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
  }

  return {
    saving,
    saveStatus,
    lastSavedAt,
    dirty,
    wordCount,
    setDirty,
    setWordCount,
    setLastSavedAt,
    saveChapter,
    setSaveStatus,
    skipSaveRef,
    formatLastSaved,
    updateChapterAndChapters,
  }
}
