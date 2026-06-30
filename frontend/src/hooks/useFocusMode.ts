import { useState, useEffect, useRef, type MutableRefObject } from 'react'
import type { Editor } from '@tiptap/react'

interface UseFocusModeOptions {
  editorRef: MutableRefObject<Editor | null>
  // 章节切换时重置会话字数与烟花里程碑
  chapterId?: string
}

interface UseFocusModeReturn {
  focusMode: boolean
  setFocusMode: React.Dispatch<React.SetStateAction<boolean>>
  effectsEnabled: boolean
  setEffectsEnabled: React.Dispatch<React.SetStateAction<boolean>>
  sessionWordCount: number
  fireworksTrigger: number
  handleTextUpdate: (textLength: number) => void
  // 章节切换时由外部设置为 true，跳过下一次会话字数累加
  skipSessionAccumulateRef: React.MutableRefObject<boolean>
}

/**
 * 专注模式 Hook：
 * - 管理专注模式开关、特效开关、会话字数、烟花触发
 * - 持久化特效开关到 localStorage
 * - ESC 退出专注模式
 * - 进入专注模式或切换章节时重置会话字数与烟花里程碑
 * - 每 1000 字里程碑触发一次烟花
 * - 关闭特效/退出专注时清除渐变 mark
 */
export function useFocusMode({ editorRef, chapterId }: UseFocusModeOptions): UseFocusModeReturn {
  const [focusMode, setFocusMode] = useState(false)
  const [effectsEnabled, setEffectsEnabled] = useState<boolean>(() => {
    return localStorage.getItem('focus-mode-effects') === 'true'
  })
  const [sessionWordCount, setSessionWordCount] = useState(0)
  const [fireworksTrigger, setFireworksTrigger] = useState(0)

  const prevTextLenRef = useRef(0)
  const skipSessionAccumulateRef = useRef(true)
  const sessionWordCountRef = useRef(0)
  const focusModeRef = useRef(false)
  const effectsEnabledRef = useRef(false)
  const lastFireworksMilestoneRef = useRef(0)

  const handleTextUpdate = (textLength: number) => {
    if (skipSessionAccumulateRef.current) {
      skipSessionAccumulateRef.current = false
    } else {
      const diff = textLength - prevTextLenRef.current
      const editor = editorRef.current
      if (diff > 0 && focusModeRef.current && effectsEnabledRef.current && editor) {
        const newSession = sessionWordCountRef.current + diff
        sessionWordCountRef.current = newSession
        setSessionWordCount(newSession)
        const group = Math.max(0, Math.floor((newSession - 1) / 100))
        editor.chain().setMark('gradientColor', { group }).run()
      }
    }
    prevTextLenRef.current = textLength
  }

  // ESC 键退出专注模式
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && focusMode) {
        setFocusMode(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [focusMode])

  // 特效开关持久化到 localStorage
  useEffect(() => {
    localStorage.setItem('focus-mode-effects', String(effectsEnabled))
  }, [effectsEnabled])

  // 同步 ref
  useEffect(() => { focusModeRef.current = focusMode }, [focusMode])
  useEffect(() => { effectsEnabledRef.current = effectsEnabled }, [effectsEnabled])

  // 进入专注模式时重置会话字数与烟花里程碑
  useEffect(() => {
    if (focusMode) {
      setSessionWordCount(0)
      sessionWordCountRef.current = 0
      lastFireworksMilestoneRef.current = 0
    }
  }, [focusMode])

  // 切换章节时重置
  useEffect(() => {
    if (focusMode) {
      setSessionWordCount(0)
      sessionWordCountRef.current = 0
      lastFireworksMilestoneRef.current = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterId])

  // 烟花触发
  useEffect(() => {
    if (
      sessionWordCount > 0 &&
      sessionWordCount % 1000 === 0 &&
      sessionWordCount !== lastFireworksMilestoneRef.current
    ) {
      lastFireworksMilestoneRef.current = sessionWordCount
      setFireworksTrigger((t) => t + 1)
    }
  }, [sessionWordCount])

  // 清除渐变 mark
  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return
    if (!effectsEnabled || !focusMode) {
      const markType = editor.schema.marks.gradientColor
      if (markType) {
        const tr = editor.state.tr
        editor.state.doc.descendants((node, pos) => {
          if (node.isText && node.marks.some((m) => m.type === markType)) {
            tr.removeMark(pos, pos + node.nodeSize, markType)
          }
        })
        if (tr.docChanged) {
          editor.view.dispatch(tr)
        }
      }
      editor.chain().unsetMark('gradientColor', { extendEmptyMarkRange: true }).run()
    }
  }, [effectsEnabled, focusMode, editorRef])

  return {
    focusMode,
    setFocusMode,
    effectsEnabled,
    setEffectsEnabled,
    sessionWordCount,
    fireworksTrigger,
    handleTextUpdate,
    skipSessionAccumulateRef,
  }
}
