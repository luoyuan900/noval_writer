import { Modal, Select, Checkbox, Tooltip, Button, Input } from 'antd'
import type { Chapter } from '../hooks/useAutoSave'
import type { OutlineItem, AiModel } from '../hooks/useAIAnalysis'

export interface AnalysisConfigModalProps {
  open: boolean
  onCancel: () => void
  onAnalyze: () => void
  chapters: Chapter[]
  currentChapter: Chapter | null
  analysisModel: string | undefined
  setAnalysisModel: (v: string | undefined) => void
  analysisCustomRequirement: string
  setAnalysisCustomRequirement: (v: string) => void
  selectedChapterIds: number[]
  setSelectedChapterIds: (ids: number[]) => void
  includeOutline: boolean
  setIncludeOutline: (v: boolean) => void
  outlineAvailable: boolean
  outlineList: OutlineItem[]
  aiModelList: AiModel[]
  modelInputMode: 'select' | 'manual'
  setModelInputMode: (m: 'select' | 'manual') => void
}

/**
 * AI 章节分析配置弹窗：
 * - 前置章节多选（用于理解剧情衔接）
 * - 大纲勾选（作为上下文传入大纲）
 * - AI 模型选择（列表选择 / 手动输入）
 * - 自定义要求
 * - 上下文总长度提示
 */
function AnalysisConfigModal({
  open,
  onCancel,
  onAnalyze,
  chapters,
  currentChapter,
  analysisModel,
  setAnalysisModel,
  analysisCustomRequirement,
  setAnalysisCustomRequirement,
  selectedChapterIds,
  setSelectedChapterIds,
  includeOutline,
  setIncludeOutline,
  outlineAvailable,
  outlineList,
  aiModelList,
  modelInputMode,
  setModelInputMode,
}: AnalysisConfigModalProps) {
  return (
    <Modal
      title="AI 章节分析配置"
      open={open}
      onCancel={onCancel}
      footer={null}
      width={600}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* 前置章节多选 */}
        <div>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>前置章节（用于理解剧情衔接）</div>
          <Select
            mode="multiple"
            style={{ width: '100%' }}
            placeholder="选择前置章节作为上下文"
            value={selectedChapterIds}
            onChange={(vals: number[]) => setSelectedChapterIds(vals)}
            options={chapters
              .filter((ch) => currentChapter && ch.chapterNumber < currentChapter.chapterNumber)
              .sort((a, b) => a.chapterNumber - b.chapterNumber)
              .map((ch) => ({ label: `第${ch.chapterNumber}章 ${ch.title}`, value: ch.id }))}
          />
          {/* 字数提示 */}
          <div style={{ marginTop: 4, fontSize: 12, color: '#9ca0b0' }}>
            已选 {selectedChapterIds.length} 章，约 {selectedChapterIds.reduce((sum, id) => {
              const ch = chapters.find((c) => c.id === id)
              return sum + (ch?.content?.length || 0)
            }, 0)} 字
          </div>
        </div>

        {/* 大纲勾选 */}
        <div>
          <Checkbox
            checked={includeOutline}
            disabled={!outlineAvailable}
            onChange={(e) => setIncludeOutline(e.target.checked)}
          >
            作为上下文传入大纲
          </Checkbox>
          {!outlineAvailable && (
            <span style={{ marginLeft: 8, fontSize: 12, color: '#9ca0b0' }}>该小说暂无大纲</span>
          )}
          {outlineAvailable && includeOutline && (
            <span style={{ marginLeft: 8, fontSize: 12, color: '#9ca0b0' }}>
              约 {outlineList.reduce((sum, o) => sum + (o.summary?.length || 0) + (o.plotPoints?.length || 0), 0)} 字
            </span>
          )}
        </div>

        {/* 模型选择 */}
        <div>
          <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 500 }}>AI 模型（可选）</span>
            <Tooltip title={modelInputMode === 'select' ? '切换为手动输入' : '切换为列表选择'}>
              <Button
                size="small"
                type="text"
                onClick={() => setModelInputMode(modelInputMode === 'select' ? 'manual' : 'select')}
              >
                {modelInputMode === 'select' ? '手动输入' : '列表选择'}
              </Button>
            </Tooltip>
          </div>
          {modelInputMode === 'select' ? (
            <Select
              style={{ width: '100%' }}
              placeholder={aiModelList.length === 0 ? '未获取到模型列表，可切换为手动输入' : '使用默认模型'}
              value={analysisModel}
              onChange={(val: string | undefined) => setAnalysisModel(val)}
              allowClear
              options={[
                { label: '默认（自动选择）', value: undefined },
                ...aiModelList.map((m) => ({
                  label: `${m.modelName}${m.isDefault ? '（默认）' : ''}`,
                  value: m.modelId,
                })),
              ]}
            />
          ) : (
            <Input
              style={{ width: '100%' }}
              placeholder="输入模型 ID，如 qwen3-max"
              value={analysisModel || ''}
              onChange={(e) => setAnalysisModel(e.target.value || undefined)}
              allowClear
            />
          )}
        </div>

        {/* 自定义要求 */}
        <div>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>自定义要求（可选）</div>
          <Input.TextArea
            rows={3}
            value={analysisCustomRequirement}
            onChange={(e) => setAnalysisCustomRequirement(e.target.value)}
            placeholder="对本次分析的特殊要求..."
          />
        </div>

        {/* 总长度提示 */}
        <div style={{ padding: '8px 12px', background: 'rgba(255,255,255,0.04)', borderRadius: 6, fontSize: 13 }}>
          上下文总长度约 {selectedChapterIds.reduce((sum, id) => {
            const ch = chapters.find((c) => c.id === id)
            return sum + (ch?.content?.length || 0)
          }, 0) + (includeOutline ? outlineList.reduce((sum, o) => sum + (o.summary?.length || 0) + (o.plotPoints?.length || 0), 0) : 0)} 字（不含当前章节）
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Button onClick={onCancel}>取消</Button>
          <Button type="primary" onClick={onAnalyze}>开始分析</Button>
        </div>
      </div>
    </Modal>
  )
}

export default AnalysisConfigModal
