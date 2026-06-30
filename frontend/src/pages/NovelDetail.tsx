import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Layout, Button, Card, Row, Col, Typography, Spin, message, Empty, Tag, Tooltip, Modal, Input, Popconfirm } from 'antd'
import {
  ArrowLeftOutlined,
  GlobalOutlined,
  UserOutlined,
  TeamOutlined,
  BookOutlined,
  AppstoreOutlined,
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
} from '@ant-design/icons'
import api from '../utils/api'
import { listAgentRuns, triggerFullAnalysis } from '../utils/api'
import { showError } from '../utils/error'
import FullTextAnalysisCard from '../components/FullTextAnalysisCard'
import AgentWorkflowModal from '../components/AgentWorkflowModal'

const { Header, Content } = Layout
const { Title, Paragraph, Text } = Typography

interface Novel {
  id: number
  title: string
  description: string
  genre: string
  totalWords: number
  createdAt: string
  updatedAt: string
}

interface Chapter {
  id: number
  title: string
  chapterNumber: number
  wordCount: number
  content?: string
  createdAt: string
  updatedAt: string
}

function NovelDetail() {
  const { novelId } = useParams()
  const navigate = useNavigate()

  const [novel, setNovel] = useState<Novel | null>(null)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [loading, setLoading] = useState(true)
  const [createChapterVisible, setCreateChapterVisible] = useState(false)
  const [newChapterTitle, setNewChapterTitle] = useState('')
  const [creatingChapter, setCreatingChapter] = useState(false)
  // 全文分析工作流 runId（控制 AgentWorkflowModal 显示）
  const [workflowRunId, setWorkflowRunId] = useState<number | null>(null)
  // 最近一次 AgentRun 的 runId（用于 FullTextAnalysisCard 的"查看进度"按钮）
  const [latestRunId, setLatestRunId] = useState<number | null>(null)
  // 触发 FullTextAnalysisCard 重新加载分析结果
  const [analysisRefreshKey, setAnalysisRefreshKey] = useState(0)

  useEffect(() => {
    if (!novelId) return
    Promise.all([loadNovel(), loadChapters(), loadLatestRun()]).finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [novelId])

  /** 拉取最近一次 AgentRun（用于"查看进度"入口） */
  const loadLatestRun = async () => {
    if (!novelId) return
    try {
      const runs = await listAgentRuns(novelId, 1)
      setLatestRunId(runs.length > 0 ? runs[0].id : null)
    } catch {
      // 拉取失败不阻塞页面加载，静默处理
    }
  }

  const loadNovel = async () => {
    try {
      const response = await api.get(`/novels/${novelId}`)
      setNovel(response.data)
    } catch (error) {
      showError(error, '加载作品失败')
    }
  }

  const loadChapters = async () => {
    try {
      const response = await api.get(`/novels/${novelId}/chapters`)
      setChapters(response.data || [])
    } catch (error) {
      showError(error, '加载章节失败')
    }
  }

  const handleCreateChapter = async () => {
    if (!newChapterTitle.trim()) {
      message.warning('请输入章节标题')
      return
    }
    setCreatingChapter(true)
    try {
      const nextNumber = chapters.length > 0
        ? Math.max(...chapters.map((ch) => ch.chapterNumber)) + 1
        : 1
      await api.post(`/novels/${novelId}/chapters`, {
        title: newChapterTitle.trim(),
        chapterNumber: nextNumber,
        content: '',
      })
      message.success('章节创建成功')
      setNewChapterTitle('')
      setCreateChapterVisible(false)
      await loadChapters()
    } catch (error) {
      showError(error, '创建章节失败')
    } finally {
      setCreatingChapter(false)
    }
  }

  const handleDeleteChapter = async (chapterId: number) => {
    try {
      await api.delete(`/chapters/${chapterId}`)
      message.success('删除成功')
      await loadChapters()
    } catch (error) {
      showError(error, '删除失败')
    }
  }

  /** 重新分析：触发新工作流，更新 runId 让 Modal 自动重连新 SSE */
  const handleRestartWorkflow = async () => {
    if (!novelId) return
    try {
      const newRunId = await triggerFullAnalysis(novelId)
      message.success('已启动新的全文分析')
      setLatestRunId(newRunId)
      setWorkflowRunId(newRunId)
    } catch (error) {
      showError(error, '启动全文分析失败')
      throw error
    }
  }

  // 格式化日期为 YYYY-MM-DD HH:mm
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-'
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return '-'
    const pad = (n: number) => String(n).padStart(2, '0')
    const yyyy = date.getFullYear()
    const MM = pad(date.getMonth() + 1)
    const dd = pad(date.getDate())
    const HH = pad(date.getHours())
    const mm = pad(date.getMinutes())
    return `${yyyy}-${MM}-${dd} ${HH}:${mm}`
  }

  if (loading) {
    return (
      <div className="page-layout" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <Spin size="large" />
      </div>
    )
  }

  if (!novel) {
    return (
      <Layout className="page-layout">
        <Content style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <Empty description={<Text type="secondary">作品不存在或加载失败</Text>}>
            <Button onClick={() => navigate('/dashboard')}>返回作品列表</Button>
          </Empty>
        </Content>
      </Layout>
    )
  }

  // 功能入口配置（移除"开始写作"和"章节管理"）
  const featureEntries = [
    {
      key: 'worldview',
      title: '世界设定',
      desc: '世界观、组织、设定',
      icon: <GlobalOutlined />,
      onClick: () => navigate(`/worldview/${novelId}`),
    },
    {
      key: 'characters',
      title: '人物卡片',
      desc: '配角、反派、路人',
      icon: <TeamOutlined />,
      onClick: () => navigate(`/worldview/${novelId}`),
    },
    {
      key: 'protagonist',
      title: '主角卡片',
      desc: '主角属性、道具、自定义卡片',
      icon: <UserOutlined />,
      onClick: () => navigate(`/protagonist/${novelId}`),
    },
    {
      key: 'outline',
      title: '大纲管理',
      desc: '多级大纲结构',
      icon: <AppstoreOutlined />,
      onClick: () => navigate(`/worldview/${novelId}`),
    },
  ]

  // 章节按章节号升序排列
  const sortedChapters = [...chapters].sort((a, b) => a.chapterNumber - b.chapterNumber)

  return (
    <Layout className="page-layout">
      <Header
        className="page-header"
        style={{
          padding: '0 32px',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          height: 56,
          lineHeight: '56px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Tooltip title="返回作品列表">
            <Button
              type="text"
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/dashboard')}
              aria-label="返回作品列表"
            />
          </Tooltip>
          <Text className="text-primary" style={{ fontSize: 16, fontWeight: 600, letterSpacing: '-0.01em' }}>
            {novel.title}
          </Text>
          <Tag style={{ margin: 0 }}>{novel.genre}</Tag>
        </div>
      </Header>

      <Content className="page-content" style={{ maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        {/* 作品信息概览 */}
        <Card className="card-base" style={{ marginBottom: 24 }}>
          <Row gutter={[24, 16]} align="middle">
            <Col xs={24} md={16}>
              <Title level={3} className="text-primary" style={{ margin: '0 0 8px 0', fontWeight: 600, letterSpacing: '-0.01em' }}>
                {novel.title}
              </Title>
              <Paragraph type="secondary" style={{ margin: '0 0 12px 0', fontSize: 14 }}>
                {novel.description || '暂无描述'}
              </Paragraph>
              <div style={{ display: 'flex', gap: 16, fontSize: 12, color: '#9ca0b0' }}>
                <span>
                  <Text type="secondary">创建于 </Text>
                  {formatDate(novel.createdAt)}
                </span>
                <span>
                  <Text type="secondary">更新于 </Text>
                  {formatDate(novel.updatedAt)}
                </span>
              </div>
            </Col>
            <Col xs={24} md={8}>
              <div style={{ display: 'flex', gap: 16, justifyContent: 'flex-end' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 600, color: '#63938c', fontVariantNumeric: 'tabular-nums' }}>
                    {chapters.length}
                  </div>
                  <Text type="secondary" style={{ fontSize: 12 }}>章节</Text>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 600, color: '#63938c', fontVariantNumeric: 'tabular-nums' }}>
                    {novel.totalWords || 0}
                  </div>
                  <Text type="secondary" style={{ fontSize: 12 }}>总字数</Text>
                </div>
              </div>
            </Col>
          </Row>
        </Card>

        {/* 功能入口网格 */}
        <Row gutter={[16, 16]}>
          {featureEntries.map((entry) => (
            <Col xs={24} sm={12} lg={6} key={entry.key}>
              <Card
                hoverable
                onClick={entry.onClick}
                className="card-base"
                style={{
                  height: '100%',
                  cursor: 'pointer',
                }}
                styles={{ body: { padding: 24 } }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 8,
                      background: '#3a3d47',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#9ca0b0',
                      fontSize: 20,
                      flexShrink: 0,
                    }}
                  >
                    {entry.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Title level={5} className="text-primary" style={{ margin: '0 0 4px 0', fontWeight: 600 }}>
                      {entry.title}
                    </Title>
                    <Text type="secondary" style={{ fontSize: 13 }}>
                      {entry.desc}
                    </Text>
                  </div>
                </div>
              </Card>
            </Col>
          ))}
        </Row>

        {/* 全文分析卡片：有历史 run 时显示"查看进度"，无则显示"开始全文分析" */}
        <FullTextAnalysisCard
          novelId={novelId as string}
          refreshKey={analysisRefreshKey}
          latestRunId={latestRunId}
          onViewWorkflow={(runId) => setWorkflowRunId(runId)}
        />

        {/* 章节列表管理面板 */}
        <Card
          title={
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text className="text-primary" style={{ fontWeight: 600 }}>章节列表</Text>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                size="small"
                onClick={() => setCreateChapterVisible(true)}
              >
                新建章节
              </Button>
            </div>
          }
          className="card-base"
          style={{ marginTop: 24 }}
          styles={{ header: { borderBottom: '1px solid #42454f' } }}
        >
          {sortedChapters.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 0' }}>
              <BookOutlined style={{ fontSize: 36, marginBottom: 12, display: 'block', color: '#6c6f7e' }} />
              <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
                暂无章节，点击「新建章节」开始创作
              </Text>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setCreateChapterVisible(true)}
              >
                新建第一章
              </Button>
            </div>
          ) : (
            <div>
              {/* 表头 */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '60px 1fr 100px 160px 160px 80px',
                  gap: 12,
                  padding: '8px 12px',
                  fontSize: 12,
                  color: '#9ca0b0',
                  borderBottom: '1px solid #42454f',
                  fontWeight: 500,
                }}
              >
                <span>序号</span>
                <span>标题</span>
                <span style={{ textAlign: 'right' }}>字数</span>
                <span>创建时间</span>
                <span>修改时间</span>
                <span style={{ textAlign: 'center' }}>操作</span>
              </div>
              {/* 章节列表 */}
              {sortedChapters.map((chapter) => (
                <div
                  key={chapter.id}
                  className="chapter-row"
                  tabIndex={0}
                  role="button"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '60px 1fr 100px 160px 160px 80px',
                    gap: 12,
                    padding: '12px',
                    borderBottom: '1px solid #3a3d47',
                    alignItems: 'center',
                    transition: 'background 0.2s',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#3a3d47')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                  onClick={() => navigate(`/editor/${novelId}/${chapter.id}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Space') {
                      e.preventDefault()
                      navigate(`/editor/${novelId}/${chapter.id}`)
                    }
                  }}
                >
                  <span style={{ color: '#9ca0b0', fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                    {chapter.chapterNumber}
                  </span>
                  <span className="text-primary" style={{ fontSize: 14, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {chapter.title}
                  </span>
                  <span style={{ color: '#9ca0b0', fontSize: 12, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                    {chapter.wordCount} 字
                  </span>
                  <span style={{ color: '#9ca0b0', fontSize: 12 }}>
                    {formatDate(chapter.createdAt)}
                  </span>
                  <span style={{ color: '#9ca0b0', fontSize: 12 }}>
                    {formatDate(chapter.updatedAt)}
                  </span>
                  <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }} onClick={(e) => e.stopPropagation()}>
                    <Tooltip title="编辑">
                      <Button
                        type="text"
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => navigate(`/editor/${novelId}/${chapter.id}`)}
                        aria-label={`编辑第${chapter.chapterNumber}章`}
                      />
                    </Tooltip>
                    <Popconfirm
                      title="确认删除"
                      description={`确定要删除「第${chapter.chapterNumber}章 ${chapter.title}」吗？此操作不可撤销。`}
                      onConfirm={() => handleDeleteChapter(chapter.id)}
                      okText="删除"
                      cancelText="取消"
                      okButtonProps={{ danger: true }}
                    >
                      <Tooltip title="删除">
                        <Button
                          type="text"
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                          aria-label={`删除第${chapter.chapterNumber}章`}
                        />
                      </Tooltip>
                    </Popconfirm>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </Content>

      {/* 新建章节 Modal */}
      <Modal
        title="新建章节"
        open={createChapterVisible}
        onOk={handleCreateChapter}
        onCancel={() => {
          setCreateChapterVisible(false)
          setNewChapterTitle('')
        }}
        confirmLoading={creatingChapter}
        okText="创建"
        cancelText="取消"
      >
        <Input
          placeholder="章节标题，如：第一章 风起云涌…"
          value={newChapterTitle}
          onChange={(e) => setNewChapterTitle(e.target.value)}
          onPressEnter={handleCreateChapter}
          autoFocus
        />
      </Modal>

      {/* 全文分析工作流可视化弹窗 */}
      <AgentWorkflowModal
        runId={workflowRunId}
        onClose={() => setWorkflowRunId(null)}
        onCompleted={() => {
          setAnalysisRefreshKey((k) => k + 1)
          // 工作流完成后刷新 latestRunId（状态从 RUNNING 变为 SUCCESS/FAILED）
          loadLatestRun()
        }}
        onRestart={handleRestartWorkflow}
      />
    </Layout>
  )
}

export default NovelDetail
