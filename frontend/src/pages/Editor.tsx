import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import type { Editor as TiptapEditor } from '@tiptap/react'
import { useParams, useNavigate } from 'react-router-dom'
import { Layout, Button, Input, message, Drawer, Card, Typography, Spin, Modal, Tooltip, Dropdown } from 'antd'
import {
  BookOutlined,
  SaveOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
  PlusOutlined,
  DeleteOutlined,
  RobotOutlined,
  MenuOutlined,
  ArrowLeftOutlined,
  GlobalOutlined,
  AppstoreOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  CrownOutlined,
  FontSizeOutlined,
  ExperimentOutlined,
  HistoryOutlined,
  MoreOutlined,
} from '@ant-design/icons'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import api from '../utils/api'
import ReferencePanel, { PinnedCard } from '../components/ReferencePanel'
import FontSettingsPanel, { FontSettings, DEFAULT_FONT_SETTINGS } from '../components/FontSettingsPanel'
import EnergyBar from '../components/EnergyBar'
import FireworksEffect from '../components/FireworksEffect'
import GradientColor from '../components/GradientTextExtension'
import AIAssistantModal from '../components/AIAssistantModal'
import AIAnalysisModal from '../components/AIAnalysisModal'
import AnalysisConfigModal from '../components/AnalysisConfigModal'
import PinnedCardsPanel from '../components/PinnedCardsPanel'
import { useAutoSave, type Chapter } from '../hooks/useAutoSave'
import { useFocusMode } from '../hooks/useFocusMode'
import { useAIAnalysis } from '../hooks/useAIAnalysis'
import { showError } from '../utils/error'

const { Header, Content } = Layout
const { Title, Text } = Typography

function Editor() {
  const { novelId, chapterId } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [currentChapter, setCurrentChapter] = useState<Chapter | null>(null)
  const [chapterDrawerVisible, setChapterDrawerVisible] = useState(false)
  const [aiAssistantModalVisible, setAiAssistantModalVisible] = useState(false)
  const [newChapterTitle, setNewChapterTitle] = useState('')
  const [selectedText, setSelectedText] = useState('')
  const [pinnedCards, setPinnedCards] = useState<PinnedCard[]>([])

  // 辅助参考面板相关状态
  const [refPanelType, setRefPanelType] = useState<'worldview' | 'outline' | 'character' | 'protagonist' | null>(null)
  const [refPanelVisible, setRefPanelVisible] = useState(false)

  // 编辑器字体设置（从 localStorage 恢复，无则使用默认值）
  const [fontSettings, setFontSettings] = useState<FontSettings>(() => {
    const saved = localStorage.getItem('editor-font-settings')
    if (saved) {
      try { return JSON.parse(saved) } catch { /* ignore */ }
    }
    return DEFAULT_FONT_SETTINGS
  })

  // editorRef：hooks 通过此 ref 访问 TipTap editor 实例（useEditor 返回前为 null）
  const editorRef = useRef<TiptapEditor | null>(null)

  // ── 自动保存 hook ──
  const autoSave = useAutoSave({
    currentChapter,
    editorRef,
    setChapters,
    setCurrentChapter,
  })

  // ── 专注模式 hook ──
  const focusModeHook = useFocusMode({
    editorRef,
    chapterId,
  })

  // ── AI 分析 hook ──
  const aiAnalysis = useAIAnalysis({
    editorRef,
    novelId: novelId || '',
    chapterId: chapterId || '',
    chapters,
    currentChapter,
    setPinnedCards,
  })

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: '开始写作…',
      }),
      GradientColor,
    ],
    content: currentChapter?.content || '',
    onUpdate: ({ editor }) => {
      const text = editor.getText()
      const newLen = text.length
      autoSave.setWordCount(newLen)
      autoSave.setDirty(true)
      autoSave.setSaveStatus('idle')
      focusModeHook.handleTextUpdate(newLen)
    },
    onSelectionUpdate: ({ editor }) => {
      const { from, to } = editor.state.selection
      const text = editor.state.doc.textBetween(from, to)
      setSelectedText(text)
    },
  })

  // 同步 editor 到 ref，供 hooks 访问
  useEffect(() => {
    editorRef.current = editor
  }, [editor])

  // 加载章节列表
  useEffect(() => {
    if (novelId) {
      loadChapters()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [novelId])

  // 章节切换：当 chapterId 变化或 chapters 加载完成时设置内容
  useEffect(() => {
    if (chapters.length > 0 && chapterId && editor) {
      const chapter = chapters.find((ch) => ch.id === parseInt(chapterId))
      if (chapter && chapter.id !== currentChapter?.id) {
        autoSave.skipSaveRef.current = true
        focusModeHook.skipSessionAccumulateRef.current = true
        setCurrentChapter(chapter)
        editor.commands.setContent(chapter.content || '')
        autoSave.setWordCount(chapter.wordCount)
        autoSave.setDirty(false)
        autoSave.setSaveStatus('idle')
        autoSave.setLastSavedAt(chapter.updatedAt ? new Date(chapter.updatedAt) : null)
      }
    }
  }, [chapterId, editor, chapters])

  // 字体设置持久化到 localStorage
  useEffect(() => {
    localStorage.setItem('editor-font-settings', JSON.stringify(fontSettings))
  }, [fontSettings])

  const loadChapters = useCallback(async () => {
    setLoading(true)
    try {
      const response = await api.get(`/novels/${novelId}/chapters`)
      setChapters(response.data)
      if (response.data.length > 0 && (chapterId === '0' || !chapterId)) {
        navigate(`/editor/${novelId}/${response.data[0].id}`, { replace: true })
      }
    } catch (error) {
      showError(error, '加载章节失败')
    } finally {
      setLoading(false)
    }
  }, [novelId, chapterId, navigate])

  const handleChapterClick = (id: number) => {
    navigate(`/editor/${novelId}/${id}`)
    setChapterDrawerVisible(false)
  }

  const handleCreateChapter = async () => {
    if (!newChapterTitle.trim()) {
      message.warning('请输入章节标题')
      return
    }
    try {
      const response = await api.post(`/novels/${novelId}/chapters`, {
        title: newChapterTitle,
        chapterNumber: chapters.length + 1,
        content: '',
      })
      message.success('创建章节成功')
      setNewChapterTitle('')
      await loadChapters()
      navigate(`/editor/${novelId}/${response.data.id}`)
      setChapterDrawerVisible(false)
    } catch (error) {
      showError(error, '创建章节失败')
    }
  }

  const handleDeleteChapter = (chapter: Chapter) => {
    Modal.confirm({
      title: '删除章节',
      content: `确定要删除「${chapter.title}」吗？此操作不可恢复。`,
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await api.delete(`/chapters/${chapter.id}`)
          message.success('删除章节成功')
          if (currentChapter?.id === chapter.id && chapters.length > 0) {
            const remaining = chapters.filter((ch) => ch.id !== chapter.id)
            if (remaining.length > 0) {
              navigate(`/editor/${novelId}/${remaining[0].id}`)
            } else {
              navigate(`/novel/${novelId}`)
            }
          }
          await loadChapters()
        } catch (error) {
          showError(error, '删除章节失败')
        }
      },
    })
  }

  // 钉住卡片：避免重复添加
  const handlePinCard = useCallback((card: PinnedCard) => {
    setPinnedCards((prev) => {
      if (prev.some((c) => c.id === card.id)) return prev
      const next = [...prev, card]
      return next.length > 3 ? next.slice(next.length - 3) : next
    })
  }, [])

  const handleUnpinCard = useCallback((cardId: string) => {
    setPinnedCards((prev) => prev.filter((c) => c.id !== cardId))
  }, [])

  const openRefPanel = (type: 'worldview' | 'outline' | 'character' | 'protagonist') => {
    setRefPanelType(type)
    setRefPanelVisible(true)
  }

  // 当前章节前 2000 字作为 AI 调用上下文
  const chapterContext = useMemo(() => editor?.getText().slice(0, 2000) || '', [editor])

  // 根据当前章节在 chapters 列表中的位置判断章节位置
  const chapterPosition = useMemo(() => {
    if (!currentChapter || chapters.length === 0) return '开头'
    const sortedChapters = [...chapters].sort((a, b) => a.chapterNumber - b.chapterNumber)
    if (sortedChapters.length === 1) return '开头'
    const currentIndex = sortedChapters.findIndex((ch) => ch.id === currentChapter.id)
    if (currentIndex === -1) return '开头'
    if (currentIndex === 0) return '开头'
    if (currentIndex === sortedChapters.length - 1) return '结尾'
    return '过渡'
  }, [currentChapter, chapters])

  const saveStatusText =
    autoSave.saveStatus === 'saving' ? '保存中…' : autoSave.saveStatus === 'saved' ? '已保存' : autoSave.dirty ? '未保存' : ''

  // 构建 AI 辅助插入回调
  const handleInsertText = useCallback((text: string, replaceSelected?: boolean) => {
    if (!editor) return
    if (replaceSelected && selectedText) {
      editor.chain().focus().deleteRange(editor.state.selection).insertContent(text).run()
    } else {
      editor.chain().focus().insertContent(text).run()
    }
  }, [editor, selectedText])

  // 工具栏次级按钮（Dropdown 菜单项）
  const overflowMenuItems = useMemo(() => [
    { key: 'worldview', icon: <GlobalOutlined />, label: <span className="btn-label">世界观</span>, onClick: () => openRefPanel('worldview') },
    { key: 'outline', icon: <AppstoreOutlined />, label: <span className="btn-label">大纲</span>, onClick: () => openRefPanel('outline') },
    { key: 'character', icon: <TeamOutlined />, label: <span className="btn-label">人物</span>, onClick: () => openRefPanel('character') },
    { key: 'protagonist', icon: <CrownOutlined />, label: <span className="btn-label">主角</span>, onClick: () => openRefPanel('protagonist') },
    { key: 'ai-analysis', icon: <ExperimentOutlined />, label: <span className="btn-label">AI 分析</span>, onClick: aiAnalysis.openAnalysisConfig },
    { key: 'last-analysis', icon: <HistoryOutlined />, label: <span className="btn-label">上次分析</span>, onClick: aiAnalysis.handleViewLastAnalysis },
    { key: 'font', icon: <FontSizeOutlined />, label: <span className="btn-label">字体设置</span> },
  ], [openRefPanel, aiAnalysis])

  // 共享弹窗与参考面板：focus 与 normal 两种模式均需渲染
  const sharedOverlays = (
    <>
      {refPanelType && (
        <ReferencePanel
          type={refPanelType}
          novelId={parseInt(novelId || '0')}
          visible={refPanelVisible}
          onClose={() => setRefPanelVisible(false)}
          pinnedCards={pinnedCards}
          onPin={handlePinCard}
          onUnpin={handleUnpinCard}
        />
      )}
      <AIAssistantModal
        open={aiAssistantModalVisible}
        onClose={() => setAiAssistantModalVisible(false)}
        novelId={parseInt(novelId || '0')}
        chapterId={parseInt(chapterId || '0')}
        selectedText={selectedText}
        chapterContext={chapterContext}
        chapterPosition={chapterPosition}
        onInsertText={handleInsertText}
      />
      <AIAnalysisModal
        open={aiAnalysis.aiAnalysisModalOpen}
        loading={aiAnalysis.analysisLoading}
        result={aiAnalysis.analysisResult}
        onClose={() => aiAnalysis.setAiAnalysisModalOpen(false)}
        hasOutline={aiAnalysis.hasOutline}
        onAddOutline={aiAnalysis.handleQuickAddOutline}
        onAddCharacter={aiAnalysis.handleQuickAddCharacter}
        onAddSetting={aiAnalysis.handleQuickAddSetting}
        onPinImprovement={aiAnalysis.handlePinImprovement}
      />
      <AnalysisConfigModal
        open={aiAnalysis.analysisConfigOpen}
        onCancel={() => aiAnalysis.setAnalysisConfigOpen(false)}
        onAnalyze={aiAnalysis.handleAnalyzeChapter}
        chapters={chapters}
        currentChapter={currentChapter}
        analysisModel={aiAnalysis.analysisModel}
        setAnalysisModel={aiAnalysis.setAnalysisModel}
        analysisCustomRequirement={aiAnalysis.analysisCustomRequirement}
        setAnalysisCustomRequirement={aiAnalysis.setAnalysisCustomRequirement}
        selectedChapterIds={aiAnalysis.selectedChapterIds}
        setSelectedChapterIds={aiAnalysis.setSelectedChapterIds}
        includeOutline={aiAnalysis.includeOutline}
        setIncludeOutline={aiAnalysis.setIncludeOutline}
        outlineAvailable={aiAnalysis.outlineAvailable}
        outlineList={aiAnalysis.outlineList}
        aiModelList={aiAnalysis.aiModelList}
        modelInputMode={aiAnalysis.modelInputMode}
        setModelInputMode={aiAnalysis.setModelInputMode}
      />
    </>
  )

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <Spin size="large" />
      </div>
    )
  }

  // ── 专注模式：极简全屏布局 ──
  if (focusModeHook.focusMode) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'linear-gradient(180deg, #2e303f 0%, #353849 100%)',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
        }}
      >
        {/* 浮动工具栏（右上角，hover 显形） */}
        <div
          style={{
            position: 'fixed',
            top: 16,
            right: 16,
            zIndex: 1000,
            display: 'flex',
            gap: 8,
            opacity: 0.3,
            transition: 'opacity 0.2s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
          onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.3')}
        >
          <Tooltip title="世界观参考">
            <Button icon={<GlobalOutlined />} onClick={() => openRefPanel('worldview')} type="primary" ghost aria-label="世界观参考" />
          </Tooltip>
          <Tooltip title="大纲参考">
            <Button icon={<AppstoreOutlined />} onClick={() => openRefPanel('outline')} type="primary" ghost aria-label="大纲参考" />
          </Tooltip>
          <Tooltip title="人物参考">
            <Button icon={<TeamOutlined />} onClick={() => openRefPanel('character')} type="primary" ghost aria-label="人物参考" />
          </Tooltip>
          <Tooltip title="主角参考">
            <Button icon={<CrownOutlined />} onClick={() => openRefPanel('protagonist')} type="primary" ghost aria-label="主角参考" />
          </Tooltip>
          <FontSettingsPanel settings={fontSettings} onChange={setFontSettings}>
            <Tooltip title="字体设置">
              <Button icon={<FontSizeOutlined />} type="primary" ghost aria-label="字体设置" />
            </Tooltip>
          </FontSettingsPanel>
          <Tooltip title={focusModeHook.effectsEnabled ? '关闭特效模式' : '开启特效模式'}>
            <Button icon={<ThunderboltOutlined />} onClick={() => focusModeHook.setEffectsEnabled((v) => !v)} type="primary" ghost={!focusModeHook.effectsEnabled} aria-label="特效模式" aria-pressed={focusModeHook.effectsEnabled} />
          </Tooltip>
          <Tooltip title="AI 辅助">
            <Button icon={<RobotOutlined />} onClick={() => setAiAssistantModalVisible(true)} type="primary" ghost aria-label="AI 辅助" />
          </Tooltip>
          <Tooltip title="AI 分析">
            <Button icon={<ExperimentOutlined />} onClick={aiAnalysis.openAnalysisConfig} type="primary" ghost aria-label="AI 分析" />
          </Tooltip>
          <Tooltip title="查看上次分析">
            <Button icon={<HistoryOutlined />} onClick={aiAnalysis.handleViewLastAnalysis} type="primary" ghost aria-label="上次分析" />
          </Tooltip>
          <Button icon={<SaveOutlined />} onClick={autoSave.saveChapter} loading={autoSave.saving} type="primary" ghost aria-label="保存">保存</Button>
          <Button icon={<EyeInvisibleOutlined />} onClick={() => focusModeHook.setFocusMode(false)} type="primary" ghost aria-label="退出专注模式">退出专注</Button>
        </div>

        {/* 聚气条 */}
        {focusModeHook.effectsEnabled && (
          <div style={{ position: 'fixed', top: 16, left: '50%', transform: 'translateX(-50%)', width: '70%', maxWidth: 1000, zIndex: 1000, pointerEvents: 'none' }}>
            <EnergyBar wordCount={focusModeHook.sessionWordCount} />
          </div>
        )}

        {/* 写作区 */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', padding: '64px 24px 80px', overflowY: 'auto', marginRight: pinnedCards.length > 0 ? 320 : 0, transition: 'margin-right 0.2s' }}>
          <div style={{ width: '70%', fontFamily: fontSettings.fontFamily, fontSize: fontSettings.fontSize, lineHeight: fontSettings.lineHeight, letterSpacing: fontSettings.letterSpacing }}>
            <EditorContent editor={editor} />
            <style>{`
              .ProseMirror { color: #e8e8ec !important; }
              .ProseMirror p.is-editor-empty:first-child::before { color: #6c6f7e !important; }
            `}</style>
          </div>
        </div>

        {/* 钉住卡片区域 */}
        <PinnedCardsPanel pinnedCards={pinnedCards} onUnpin={handleUnpinCard} mode="focus" />

        {/* 浮动字数统计（底部居中） */}
        <div className="focus-word-count floating-word-count">
          字数：{autoSave.wordCount}｜按 ESC 退出专注
        </div>

        {/* 烟花特效 */}
        {focusModeHook.effectsEnabled && <FireworksEffect trigger={focusModeHook.fireworksTrigger} />}

        {/* 共享弹窗与参考面板 */}
        {sharedOverlays}
      </div>
    )
  }

  // ── 普通模式：顶部工具栏 + 全屏写作区 + 抽屉式章节/AI ──
  return (
    <Layout style={{ minHeight: '100vh', background: '#2e303f' }}>
      <Header className="editor-page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Tooltip title="返回作品详情">
            <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate(`/novel/${novelId}`)} aria-label="返回作品详情" />
          </Tooltip>
          <Button type="text" icon={<MenuOutlined />} onClick={() => setChapterDrawerVisible(true)} aria-label="章节列表" />
          <Title level={5} style={{ margin: 0 }}>{currentChapter?.title || '写作编辑器'}</Title>
          <div className="save-status-bar" aria-live="polite">
            {saveStatusText && <span>{saveStatusText}</span>}
            {saveStatusText && autoSave.lastSavedAt && <span>·</span>}
            {autoSave.lastSavedAt && autoSave.saveStatus !== 'saving' && <span>{autoSave.formatLastSaved(autoSave.lastSavedAt)}</span>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button icon={<RobotOutlined />} onClick={() => setAiAssistantModalVisible(true)} aria-label="AI 辅助"><span className="btn-label">AI 辅助</span></Button>
          <Button icon={<SaveOutlined />} onClick={autoSave.saveChapter} loading={autoSave.saving} aria-label="保存"><span className="btn-label">保存</span></Button>
          <Button icon={<EyeOutlined />} onClick={() => focusModeHook.setFocusMode(true)} aria-label="进入专注模式"><span className="btn-label">专注模式</span></Button>
          <Dropdown menu={{ items: overflowMenuItems }} trigger={['click']} placement="bottomRight">
            <Tooltip title="更多功能">
              <Button icon={<MoreOutlined />} aria-label="更多功能" />
            </Tooltip>
          </Dropdown>
        </div>
      </Header>

      <Content
        style={{
          background: '#2e303f',
          display: 'flex',
          justifyContent: 'center',
          padding: '32px 24px',
          overflowY: 'auto',
          minHeight: 'calc(100vh - 56px)',
          marginRight: pinnedCards.length > 0 ? 320 : 0,
          transition: 'margin-right 0.2s',
        }}
      >
        <div className="editor-container" style={{ fontFamily: fontSettings.fontFamily, fontSize: fontSettings.fontSize, lineHeight: fontSettings.lineHeight, letterSpacing: fontSettings.letterSpacing }}>
          <EditorContent editor={editor} />
          <div style={{ textAlign: 'center', marginTop: 24, color: '#9ca0b0', fontSize: 13 }}>
            <Text type="secondary" style={{ fontVariantNumeric: 'tabular-nums' }}>
              当前章节字数：{autoSave.wordCount}｜总字数：{chapters.reduce((sum, ch) => sum + ch.wordCount, 0)}
            </Text>
          </div>
        </div>
      </Content>

      {/* 钉住卡片区域（普通模式） */}
      <PinnedCardsPanel pinnedCards={pinnedCards} onUnpin={handleUnpinCard} mode="normal" />

      {/* 章节列表抽屉 */}
      <Drawer
        title="章节管理"
        placement="left"
        onClose={() => setChapterDrawerVisible(false)}
        open={chapterDrawerVisible}
        width={400}
      >
        <div style={{ marginBottom: 16, display: 'flex', gap: 8 }}>
          <Input placeholder="新章节标题…" value={newChapterTitle} onChange={(e) => setNewChapterTitle(e.target.value)} onPressEnter={handleCreateChapter} />
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreateChapter}>创建</Button>
        </div>
        <div>
          {chapters.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 0', color: '#8c8c8c' }}>
              <BookOutlined style={{ fontSize: 32, marginBottom: 8, display: 'block' }} />
              <Text type="secondary">暂无章节，创建第一章开始写作</Text>
            </div>
          ) : (
            chapters.map((chapter) => (
              <Card
                key={chapter.id}
                hoverable
                onClick={() => handleChapterClick(chapter.id)}
                style={{ marginBottom: 8, cursor: 'pointer', borderLeft: currentChapter?.id === chapter.id ? '3px solid #63938c' : '3px solid transparent' }}
                extra={
                  <Button type="text" danger icon={<DeleteOutlined />} aria-label={`删除章节 ${chapter.title}`} onClick={(e) => { e.stopPropagation(); handleDeleteChapter(chapter) }} />
                }
              >
                <Title level={5} style={{ margin: 0 }}>{chapter.title}</Title>
                <Text type="secondary" style={{ fontSize: 12 }}>第 {chapter.chapterNumber} 章｜字数：{chapter.wordCount}</Text>
              </Card>
            ))
          )}
        </div>
      </Drawer>

      {/* 共享弹窗与参考面板 */}
      {sharedOverlays}
    </Layout>
  )
}

export default Editor
