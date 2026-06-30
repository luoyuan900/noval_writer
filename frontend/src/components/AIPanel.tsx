import { useState, useEffect } from 'react'
import { Card, Button, message, Spin, Typography, Tabs, Select, InputNumber, Input, Space } from 'antd'
import { ThunderboltOutlined, ExpandOutlined, EyeOutlined, BookOutlined, BulbOutlined, EditOutlined } from '@ant-design/icons'
import { aiApi } from '../utils/api'
import { showError } from '../utils/error'

const { Title, Paragraph, Text } = Typography
const { TextArea } = Input

interface AISuggestion {
  id: number
  text: string
  style?: string
}

interface AiModel {
  id: number
  provider: string
  modelId: string
  modelName: string
  isDefault: boolean
}

interface AIPanelProps {
  novelId: number
  chapterId: number
  selectedText: string
  chapterContext?: string
  chapterPosition?: string
  genre?: string
  onInsertText: (text: string, replaceSelected?: boolean) => void
}

function AIPanel({ selectedText, chapterContext, chapterPosition, genre, onInsertText }: AIPanelProps) {
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([])
  const [activeTab, setActiveTab] = useState('polish')
  const [polishStyle, setPolishStyle] = useState('均衡')
  const [expandStyle, setExpandStyle] = useState('默认')
  const [targetWords, setTargetWords] = useState(200)
  const [hookPosition, setHookPosition] = useState('开头')

  // 模型选择
  const [models, setModels] = useState<AiModel[]>([])
  const [selectedModel, setSelectedModel] = useState<string | undefined>(undefined)

  // 自定义要求
  const [customRequirement, setCustomRequirement] = useState('')

  // 章节位置变化时同步到 hookPosition（用户仍可手动覆盖）
  useEffect(() => {
    if (chapterPosition) {
      setHookPosition(chapterPosition)
    }
  }, [chapterPosition])

  // 加载模型列表
  useEffect(() => {
    const loadModels = async () => {
      try {
        const response = await aiApi.get<AiModel[]>('/ai/models', { params: { provider: 'openai' } })
        const list = response.data || []
        setModels(list)
        // 默认选中 isDefault 的模型
        const defaultModel = list.find((m) => m.isDefault)
        if (defaultModel) {
          setSelectedModel(defaultModel.modelId)
        }
      } catch {
        // 模型列表加载失败不阻塞面板使用
      }
    }
    loadModels()
  }, [])

  // 润色功能
  const handlePolish = async () => {
    if (!selectedText) {
      message.warning('请先选中要润色的文本')
      return
    }

    setLoading(true)
    try {
      const response = await aiApi.post('/ai/polish', {
        text: selectedText,
        style: polishStyle,
        genre: genre || '玄幻',
        customRequirement: customRequirement || undefined,
        model: selectedModel || undefined,
      })

      const result = response.data.polishedContent
      setSuggestions([{ id: 1, text: result, style: '润色结果' }])
      handleInsert(result, true)
      message.success('已替换润色结果到编辑器')
    } catch (error) {
      showError(error, '润色失败')
    } finally {
      setLoading(false)
    }
  }

  // 扩写功能
  const handleExpand = async () => {
    if (!selectedText) {
      message.warning('请先选中要扩写的文本')
      return
    }

    setLoading(true)
    try {
      const response = await aiApi.post('/ai/expand', {
        text: selectedText,
        style: expandStyle,
        targetWords,
        customRequirement: customRequirement || undefined,
        model: selectedModel || undefined,
      })

      const result = response.data.expandedContent
      setSuggestions([{ id: 1, text: result, style: '扩写结果' }])
      handleInsert(result, true)
      message.success('已替换扩写结果到编辑器')
    } catch (error) {
      showError(error, '扩写失败')
    } finally {
      setLoading(false)
    }
  }

  // 描写辅助功能
  const handleDescribe = async () => {
    if (!selectedText) {
      message.warning('请先选中要描写的对象')
      return
    }

    setLoading(true)
    try {
      const response = await aiApi.post('/ai/describe', {
        object: selectedText,
        customRequirement: customRequirement || undefined,
        model: selectedModel || undefined,
      })

      const result = response.data.description
      setSuggestions([{ id: 1, text: result, style: '描写建议' }])
      handleInsert(result, false)
      message.success('已插入描写建议到编辑器')
    } catch (error) {
      showError(error, '描写辅助失败')
    } finally {
      setLoading(false)
    }
  }

  // 词汇建议功能
  const handleVocabulary = async () => {
    if (!selectedText) {
      message.warning('请先选中要优化的词汇')
      return
    }

    setLoading(true)
    try {
      const response = await aiApi.post('/ai/vocabulary', {
        word: selectedText,
        customRequirement: customRequirement || undefined,
        model: selectedModel || undefined,
      })

      const result = response.data.suggestions
      setSuggestions([{ id: 1, text: result, style: '词汇建议' }])
      handleInsert(result, false)
      message.success('已插入词汇建议到编辑器')
    } catch (error) {
      showError(error, '词汇建议失败')
    } finally {
      setLoading(false)
    }
  }

  // 剧情构思功能
  const handleBrainstorm = async () => {
    setLoading(true)
    try {
      const response = await aiApi.post('/ai/plot', {
        context: chapterContext || selectedText || '当前剧情',
        outline: '',
        customRequirement: customRequirement || undefined,
        model: selectedModel || undefined,
      })

      const result = response.data.suggestions
      setSuggestions([{ id: 1, text: result, style: '剧情建议' }])
      handleInsert(result, false)
      message.success('已插入剧情建议到编辑器')
    } catch (error) {
      showError(error, '剧情构思失败')
    } finally {
      setLoading(false)
    }
  }

  // 落笔点建议功能
  const handleHook = async () => {
    setLoading(true)
    try {
      const response = await aiApi.post('/ai/hook', {
        position: hookPosition,
        customRequirement: customRequirement || undefined,
        model: selectedModel || undefined,
      })

      const result = response.data.suggestions
      setSuggestions([{ id: 1, text: result, style: '落笔点建议' }])
      handleInsert(result, false)
      message.success('已插入落笔点建议到编辑器')
    } catch (error) {
      showError(error, '落笔点建议失败')
    } finally {
      setLoading(false)
    }
  }

  const handleInsert = (text: string, replaceSelected?: boolean) => {
    onInsertText(text, replaceSelected)
  }

  // 自定义要求输入框（共享状态，在每个 Tab 中渲染）
  const renderCustomRequirement = () => (
    <div style={{ marginTop: 8 }}>
      <TextArea
        value={customRequirement}
        onChange={(e) => setCustomRequirement(e.target.value)}
        placeholder="可选：输入额外要求…"
        autoSize={{ minRows: 2, maxRows: 4 }}
      />
    </div>
  )

  const tabItems = [
    {
      key: 'polish',
      label: '润色',
      icon: <EditOutlined />,
      content: (
        <div>
          <div style={{ marginBottom: 8 }}>
            <Select
              value={polishStyle}
              onChange={setPolishStyle}
              style={{ width: '100%' }}
              options={[
                { value: '简洁', label: '简洁' },
                { value: '华丽', label: '华丽' },
                { value: '紧张', label: '紧张' },
                { value: '温馨', label: '温馨' },
                { value: '幽默', label: '幽默' },
                { value: '均衡', label: '均衡' },
              ]}
            />
          </div>
          <Button type="primary" icon={<ThunderboltOutlined />} onClick={handlePolish} loading={loading} block>
            润色选中文本
          </Button>
          {renderCustomRequirement()}
        </div>
      ),
    },
    {
      key: 'expand',
      label: '扩写',
      icon: <ExpandOutlined />,
      content: (
        <div>
          <div style={{ marginBottom: 8 }}>
            <Select
              value={expandStyle}
              onChange={setExpandStyle}
              style={{ width: '100%' }}
              options={[
                { value: '简洁', label: '简洁' },
                { value: '华丽', label: '华丽' },
                { value: '紧张', label: '紧张' },
                { value: '温馨', label: '温馨' },
                { value: '幽默', label: '幽默' },
                { value: '默认', label: '默认' },
              ]}
            />
          </div>
          <div style={{ marginBottom: 8 }}>
            <InputNumber
              value={targetWords}
              onChange={(v) => setTargetWords(Number(v) || 200)}
              min={50}
              max={1000}
              style={{ width: '100%' }}
              addonBefore="目标字数"
            />
          </div>
          <Button type="primary" icon={<ExpandOutlined />} onClick={handleExpand} loading={loading} block>
            扩写选中文本
          </Button>
          {renderCustomRequirement()}
        </div>
      ),
    },
    {
      key: 'describe',
      label: '描写',
      icon: <EyeOutlined />,
      content: (
        <div>
          <Button type="primary" icon={<EyeOutlined />} onClick={handleDescribe} loading={loading} block>
            描写辅助
          </Button>
          {renderCustomRequirement()}
        </div>
      ),
    },
    {
      key: 'vocabulary',
      label: '词汇',
      icon: <BookOutlined />,
      content: (
        <div>
          <Button type="primary" icon={<BookOutlined />} onClick={handleVocabulary} loading={loading} block>
            词汇建议
          </Button>
          {renderCustomRequirement()}
        </div>
      ),
    },
    {
      key: 'brainstorm',
      label: '构思',
      icon: <BulbOutlined />,
      content: (
        <div>
          <Button type="primary" icon={<BulbOutlined />} onClick={handleBrainstorm} loading={loading} block>
            剧情构思
          </Button>
          {renderCustomRequirement()}
        </div>
      ),
    },
    {
      key: 'hook',
      label: '落笔点',
      icon: <EditOutlined />,
      content: (
        <div>
          <div style={{ marginBottom: 8 }}>
            <Select
              value={hookPosition}
              onChange={setHookPosition}
              style={{ width: '100%' }}
              options={[
                { value: '开头', label: '开头' },
                { value: '过渡', label: '过渡' },
                { value: '结尾', label: '结尾' },
              ]}
            />
          </div>
          <Button type="primary" icon={<EditOutlined />} onClick={handleHook} loading={loading} block>
            落笔点建议
          </Button>
          {renderCustomRequirement()}
        </div>
      ),
    },
  ]

  return (
    <Card style={{ height: '100%' }}>
      <Title level={5}>AI辅助</Title>

      {/* 模型选择 */}
      <div style={{ marginBottom: 12 }}>
        <Space direction="vertical" style={{ width: '100%' }} size="small">
          <Text type="secondary" style={{ fontSize: 12 }}>模型</Text>
          <Select
            value={selectedModel}
            onChange={setSelectedModel}
            style={{ width: '100%' }}
            placeholder="选择模型（可选）"
            allowClear
            options={models.map((m) => ({
              value: m.modelId,
              label: m.isDefault ? `${m.modelName || m.modelId}（默认）` : (m.modelName || m.modelId),
            }))}
          />
        </Space>
      </div>

      <Tabs
        items={tabItems.map(item => ({
          key: item.key,
          label: item.label,
          icon: item.icon,
          children: item.content,
        }))}
        activeKey={activeTab}
        onChange={setActiveTab}
      />

      {loading && (
        <div style={{ textAlign: 'center', padding: 20 }}>
          <Spin />
        </div>
      )}

      {suggestions.length > 0 && !loading && (
        <div style={{ marginTop: 16 }}>
          <Title level={5}>AI建议（已自动应用到编辑器）</Title>
          {suggestions.map((suggestion) => (
            <Card key={suggestion.id} style={{ marginBottom: 8 }}>
              <Paragraph type="secondary">{suggestion.style}</Paragraph>
              <Paragraph style={{ whiteSpace: 'pre-wrap' }}>{suggestion.text}</Paragraph>
            </Card>
          ))}
        </div>
      )}

      <Paragraph type="secondary" style={{ marginTop: 16 }}>
        提示：选中文本后点击相应按钮，AI 结果将自动应用到编辑器…
      </Paragraph>
    </Card>
  )
}

export default AIPanel
