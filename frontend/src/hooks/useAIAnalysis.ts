import { useState, useEffect, type MutableRefObject } from 'react'
import type { Editor } from '@tiptap/react'
import { message } from 'antd'
import api, { aiApi } from '../utils/api'
import { showError } from '../utils/error'
import type { Chapter } from './useAutoSave'
import type { PinnedCard } from '../components/ReferencePanel'

export interface AnalysisResult {
  chapterSummary?: string
  characters?: Array<{ name?: string; description?: string; traits?: string }>
  settings?: Array<{ name?: string; description?: string }>
  outline?: string
  improvements?: Array<{ level?: string; title?: string; detail?: string }>
  crossChapterImprovements?: Array<{ level?: string; title?: string; detail?: string }>
}

export interface OutlineItem {
  id: number
  arcNumber: number
  arcTitle?: string
  summary?: string
  plotPoints?: string
}

export interface AiModel {
  id: number
  modelId: string
  modelName: string
  isDefault: boolean
}

interface UseAIAnalysisOptions {
  editorRef: MutableRefObject<Editor | null>
  novelId: string
  chapterId: string
  chapters: Chapter[]
  currentChapter: Chapter | null
  setPinnedCards: React.Dispatch<React.SetStateAction<PinnedCard[]>>
}

interface UseAIAnalysisReturn {
  analysisLoading: boolean
  analysisResult: AnalysisResult | null
  aiAnalysisModalOpen: boolean
  setAiAnalysisModalOpen: React.Dispatch<React.SetStateAction<boolean>>
  hasOutline: boolean
  analysisModel: string | undefined
  setAnalysisModel: React.Dispatch<React.SetStateAction<string | undefined>>
  analysisCustomRequirement: string
  setAnalysisCustomRequirement: React.Dispatch<React.SetStateAction<string>>
  analysisConfigOpen: boolean
  setAnalysisConfigOpen: React.Dispatch<React.SetStateAction<boolean>>
  selectedChapterIds: number[]
  setSelectedChapterIds: React.Dispatch<React.SetStateAction<number[]>>
  includeOutline: boolean
  setIncludeOutline: React.Dispatch<React.SetStateAction<boolean>>
  outlineAvailable: boolean
  outlineList: OutlineItem[]
  aiModelList: AiModel[]
  modelInputMode: 'select' | 'manual'
  setModelInputMode: React.Dispatch<React.SetStateAction<'select' | 'manual'>>
  openAnalysisConfig: () => Promise<void>
  handleAnalyzeChapter: () => Promise<void>
  handleViewLastAnalysis: () => Promise<void>
  handleQuickAddCharacter: (char: { name: string; description: string; traits: string }) => Promise<void>
  handleQuickAddSetting: (setting: { name: string; description: string }) => Promise<void>
  handleQuickAddOutline: (outlineText: string) => Promise<void>
  handlePinImprovement: (improvement: { level: string; title: string; detail: string; source?: 'improvement' | 'cross-chapter'; index?: number }) => void
}

export function useAIAnalysis({
  editorRef,
  novelId,
  chapterId,
  chapters,
  currentChapter,
  setPinnedCards,
}: UseAIAnalysisOptions): UseAIAnalysisReturn {
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [aiAnalysisModalOpen, setAiAnalysisModalOpen] = useState(false)
  const [hasOutline, setHasOutline] = useState(false)
  const [analysisModel, setAnalysisModel] = useState<string | undefined>(undefined)
  const [analysisCustomRequirement, setAnalysisCustomRequirement] = useState('')
  const [analysisConfigOpen, setAnalysisConfigOpen] = useState(false)
  const [selectedChapterIds, setSelectedChapterIds] = useState<number[]>([])
  const [includeOutline, setIncludeOutline] = useState(false)
  const [outlineAvailable, setOutlineAvailable] = useState(false)
  const [outlineList, setOutlineList] = useState<OutlineItem[]>([])
  const [aiModelList, setAiModelList] = useState<AiModel[]>([])
  const [modelInputMode, setModelInputMode] = useState<'select' | 'manual'>('select')

  useEffect(() => {
    const loadModels = async () => {
      try {
        const resp = await aiApi.get('/ai/models', { params: { provider: 'openai' } })
        const list: any[] = resp.data || []
        setAiModelList(list.map((m) => ({ id: m.id, modelId: m.modelId, modelName: m.modelName, isDefault: m.isDefault })))
        const def = list.find((m: any) => m.isDefault)
        if (def && !analysisModel) {
          setAnalysisModel(def.modelId)
        }
      } catch {
        // 加载失败保持空列表
      }
    }
    loadModels()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const buildPreviousChaptersText = (): string => {
    if (selectedChapterIds.length === 0) return ''
    const selected = chapters
      .filter((ch) => selectedChapterIds.includes(ch.id) && currentChapter && ch.chapterNumber < currentChapter.chapterNumber)
      .sort((a, b) => a.chapterNumber - b.chapterNumber)
    if (selected.length === 0) return ''
    return selected
      .map((ch) => `【第${ch.chapterNumber}章 ${ch.title}】\n${ch.content || ''}`)
      .join('\n\n')
  }

  const buildOutlineContextText = (): string => {
    if (!includeOutline || outlineList.length === 0) return ''
    return outlineList
      .map((o) => `【第${o.arcNumber}卷 ${o.arcTitle || ''}】\n摘要: ${o.summary || ''}\n剧情节点: ${o.plotPoints || ''}`)
      .join('\n\n')
  }

  const openAnalysisConfig = async () => {
    const editor = editorRef.current
    if (!editor) return
    const text = editor.getText()
    if (!text.trim()) {
      message.warning('当前章节内容为空，无法分析')
      return
    }
    try {
      const res = await api.get(`/outlines/novel/${novelId}`)
      const list = Array.isArray(res.data) ? res.data : []
      setOutlineList(list)
      setOutlineAvailable(list.length > 0)
      setIncludeOutline(list.length > 0)
    } catch {
      setOutlineList([])
      setOutlineAvailable(false)
      setIncludeOutline(false)
    }
    setSelectedChapterIds([])
    setAnalysisConfigOpen(true)
  }

  const handleAnalyzeChapter = async () => {
    const editor = editorRef.current
    if (!editor) return
    setAnalysisConfigOpen(false)
    const text = editor.getText()
    if (!text.trim()) {
      message.warning('当前章节内容为空，无法分析')
      return
    }
    const previousChaptersText = buildPreviousChaptersText()
    const outlineContextText = buildOutlineContextText()
    setAnalysisLoading(true)
    setAiAnalysisModalOpen(true)
    setAnalysisResult(null)
    const outlineQuery = api
      .get(`/outlines/novel/${novelId}`)
      .then((res) => { setHasOutline(Array.isArray(res.data) && res.data.length > 0) })
      .catch(() => { setHasOutline(false) })
    try {
      const [response] = await Promise.all([
        aiApi.post('/ai/analyze-chapter', {
          chapterContent: text,
          chapterTitle: currentChapter?.title,
          previousChapters: previousChaptersText || undefined,
          outlineContext: outlineContextText || undefined,
          model: analysisModel || undefined,
          customRequirement: analysisCustomRequirement || undefined,
        }),
        outlineQuery,
      ])
      const raw = response.data?.analysisResult
      let parsed: AnalysisResult | null = null
      if (typeof raw === 'string') {
        try { parsed = JSON.parse(raw) } catch { parsed = { chapterSummary: raw, characters: [], settings: [], outline: '' } }
      } else if (raw && typeof raw === 'object') {
        parsed = raw
      }
      setAnalysisResult(parsed)
      if (chapterId) {
        try { await api.post(`/chapters/${chapterId}/analysis`, { analysisResult: JSON.stringify(parsed) }) } catch (e) { console.warn('保存分析结果失败', e) }
      }
    } catch (error) {
      showError(error, 'AI 分析失败')
      setAiAnalysisModalOpen(false)
    } finally {
      setAnalysisLoading(false)
    }
  }

  const handleViewLastAnalysis = async () => {
    if (!chapterId) return
    try {
      const resp = await api.get(`/chapters/${chapterId}/analysis`)
      const raw = resp.data?.analysisResult
      if (!raw) { message.info('暂无历史分析'); return }
      let parsed: AnalysisResult | null = null
      if (typeof raw === 'string') {
        try { parsed = JSON.parse(raw) } catch { parsed = { chapterSummary: raw, characters: [], settings: [], outline: '', improvements: [] } }
      } else if (raw && typeof raw === 'object') {
        parsed = raw
      }
      if (!parsed) { message.info('暂无历史分析'); return }
      setAnalysisResult(parsed)
      setAnalysisLoading(false)
      setAiAnalysisModalOpen(true)
    } catch (error) {
      const status =
        error && typeof error === 'object' && 'response' in error
          ? (error as { response?: { status?: number } }).response?.status
          : undefined
      if (status === 404) {
        message.info('暂无历史分析')
      } else {
        showError(error, '获取历史分析失败')
      }
    }
  }

  const handlePinImprovement = (improvement: { level: string; title: string; detail: string; source?: 'improvement' | 'cross-chapter'; index?: number }) => {
    const source = improvement.source || 'improvement'
    let id: string
    if (source === 'cross-chapter') {
      const idx = improvement.index ?? Date.now()
      const safeTitle = (improvement.title || '').replace(/[^\w\u4e00-\u9fa5]/g, '').slice(0, 20) || 'item'
      id = `cross-improvement-${idx}-${safeTitle}`
    } else {
      id = `improvement-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    }
    const card: PinnedCard = { id, title: improvement.title, detail: improvement.detail, level: improvement.level, type: 'improvement', source }
    setPinnedCards((prev) => {
      if (prev.some((c) => c.id === id)) {
        return prev
      }
      return [...prev, card]
    })
    message.success(source === 'cross-chapter' ? '已钉住跨章节改进项' : '已钉住改进建议')
  }

  const handleQuickAddCharacter = async (char: { name: string; description: string; traits: string }) => {
    try {
      const wvResp = await api.get(`/world-views/novel/${novelId}`)
      const worldViews: any[] = wvResp.data || []
      if (worldViews.length === 0) { message.warning('请先创建世界观后再添加角色'); return }
      const wv = worldViews[0]
      const charResp = await api.get(`/characters/world-view/${wv.id}`)
      const existing: any[] = charResp.data || []
      const matched = existing.find((c) => c.name === char.name)
      const newBiography = [char.description, char.traits].filter(Boolean).join('\n')
      if (matched) {
        const oldBio = matched.biography || ''
        let mergedBio = oldBio
        if (newBiography) {
          const oldLines = oldBio.split('\n').map((s: string) => s.trim()).filter(Boolean)
          const newLines = newBiography.split('\n').map((s: string) => s.trim()).filter(Boolean)
          const added = newLines.filter((l: string) => !oldLines.includes(l))
          mergedBio = [...oldLines, ...added].join('\n')
        }
        let mergedAttributes = matched.attributes || '{}'
        try {
          const oldAttr = typeof matched.attributes === 'string' ? JSON.parse(matched.attributes) : (matched.attributes || {})
          const newAttr: Record<string, string> = {}
          if (char.traits) { newAttr['特征'] = char.traits }
          if (newAttr['特征'] || oldAttr['特征']) {
            const oldTraitsStr = oldAttr['特征'] || ''
            const newTraitsStr = newAttr['特征'] || ''
            const oldTraits = oldTraitsStr.split(/[,，、\s]+/).filter(Boolean)
            const newTraits = newTraitsStr.split(/[,，、\s]+/).filter(Boolean)
            const traitSet = new Set([...oldTraits, ...newTraits])
            oldAttr['特征'] = Array.from(traitSet).join('、')
          }
          mergedAttributes = JSON.stringify(oldAttr)
        } catch { /* 解析失败则保留旧值 */ }
        await api.put(`/characters/${matched.id}`, { ...matched, biography: mergedBio || matched.biography, attributes: mergedAttributes })
        message.success(`已补全角色「${char.name}」信息`)
      } else {
        const attributesJson = char.traits ? JSON.stringify({ 特征: char.traits }) : '{}'
        await api.post(`/characters`, { name: char.name, role: '配角', attributes: attributesJson, biography: newBiography || '', avatarUrl: '', worldViewId: wv.id })
        message.success(`已创建角色「${char.name}」`)
      }
    } catch (error) {
      showError(error, '添加角色失败')
    }
  }

  const handleQuickAddSetting = async (setting: { name: string; description: string }) => {
    try {
      const wvResp = await api.get(`/world-views/novel/${novelId}`)
      const worldViews: any[] = wvResp.data || []
      if (worldViews.length === 0) { message.warning('请先创建世界观后再添加设定'); return }
      const wv = worldViews[0]
      await api.post(`/settings`, { name: setting.name, category: '自定义', content: setting.description || '', sortOrder: 0, worldViewId: wv.id })
      message.success(`已添加设定「${setting.name}」`)
    } catch (error) {
      showError(error, '添加设定失败')
    }
  }

  const handleQuickAddOutline = async (outlineText: string) => {
    if (!outlineText.trim()) { message.warning('大纲内容为空'); return }
    try {
      const resp = await api.get(`/outlines/novel/${novelId}`)
      const existing: any[] = resp.data || []
      const maxArc = existing.reduce((max, o) => Math.max(max, o.arcNumber || 0), 0)
      await api.post(`/outlines`, { novelId: parseInt(novelId || '0'), arcNumber: maxArc + 1, arcTitle: currentChapter?.title || `第${maxArc + 1}章大纲`, summary: outlineText, plotPoints: '', parentId: null })
      message.success('已添加大纲节点')
    } catch (error) {
      showError(error, '添加大纲失败')
    }
  }

  return {
    analysisLoading, analysisResult, aiAnalysisModalOpen, setAiAnalysisModalOpen, hasOutline,
    analysisModel, setAnalysisModel, analysisCustomRequirement, setAnalysisCustomRequirement,
    analysisConfigOpen, setAnalysisConfigOpen, selectedChapterIds, setSelectedChapterIds,
    includeOutline, setIncludeOutline, outlineAvailable, outlineList, aiModelList,
    modelInputMode, setModelInputMode, openAnalysisConfig, handleAnalyzeChapter,
    handleViewLastAnalysis, handleQuickAddCharacter, handleQuickAddSetting,
    handleQuickAddOutline, handlePinImprovement,
  }
}
