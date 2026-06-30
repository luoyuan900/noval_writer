import { useEffect, useState } from 'react'
import { Card, Button, Typography, Empty, Tag, List, Popconfirm, Spin, message } from 'antd'
import { ReloadOutlined, ThunderboltOutlined, DownOutlined, UpOutlined, EyeOutlined } from '@ant-design/icons'
import {
  getFullAnalysis,
  triggerFullAnalysis,
  type NovelAnalysis,
  type NovelAnalysisResult,
  type GlobalImprovement,
} from '../utils/api'
import { showError } from '../utils/error'

const { Paragraph, Text } = Typography

interface FullTextAnalysisCardProps {
  novelId: number | string
  /** 父组件传入的刷新触发 key，变化时重新加载分析结果 */
  refreshKey?: number
  /** 最近一次 AgentRun 的 runId（用于"查看进度"按钮） */
  latestRunId?: number | null
  /** 点击"查看进度"时回调，父组件打开 AgentWorkflowModal */
  onViewWorkflow?: (runId: number) => void
}

/** 解析 analysisResult JSON，失败时返回空对象 */
function parseAnalysisResult(raw: string | undefined | null): NovelAnalysisResult {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      return parsed as NovelAnalysisResult
    }
    return {}
  } catch {
    return {}
  }
}

/** 优先级 → Tag 颜色映射 */
function getLevelColor(level: string | undefined): string {
  if (level === '必改') return 'red'
  if (level === '建议') return 'orange'
  return 'default'
}

/** 全文分析卡片：展示总体评价、跨章节问题、剧情/角色/世界观评估与全局改进项 */
function FullTextAnalysisCard({ novelId, refreshKey, latestRunId, onViewWorkflow }: FullTextAnalysisCardProps) {
  const [analysis, setAnalysis] = useState<NovelAnalysis | null>(null)
  const [loading, setLoading] = useState(true)
  const [triggering, setTriggering] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  const loadAnalysis = async () => {
    setLoading(true)
    try {
      const result = await getFullAnalysis(novelId)
      setAnalysis(result)
    } catch (error) {
      showError(error, '加载全文分析失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAnalysis()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [novelId, refreshKey])

  const handleTrigger = async () => {
    setTriggering(true)
    try {
      const runId = await triggerFullAnalysis(novelId)
      message.success('全文分析已启动')
      onViewWorkflow?.(runId)
    } catch (error) {
      showError(error, '启动全文分析失败')
    } finally {
      setTriggering(false)
    }
  }

  const handleRefresh = () => {
    loadAnalysis()
  }

  const handleViewProgress = () => {
    if (latestRunId != null) {
      onViewWorkflow?.(latestRunId)
    }
  }

  const result = parseAnalysisResult(analysis?.analysisResult)
  const hasAnalysis = !!analysis
  const hasLatestRun = latestRunId != null
  const crossChapterIssues = Array.isArray(result.crossChapterIssues) ? result.crossChapterIssues : []
  const globalImprovements = Array.isArray(result.globalImprovements) ? result.globalImprovements : []

  // 卡片标题：左侧标题 + 右侧操作按钮组
  const cardTitle = (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <ThunderboltOutlined style={{ color: '#eb35d0' }} />
        <Text className="text-primary" style={{ fontWeight: 600 }}>
          全文分析
        </Text>
        {hasAnalysis && (
          <Tag style={{ margin: 0, fontSize: 11 }}>
            更新于 {formatDate(analysis!.updatedAt)}
          </Tag>
        )}
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
        {/* 有历史 run 时显示"查看进度"（重新分析入口在弹窗内）；无历史 run 时显示"开始全文分析" */}
        {hasLatestRun ? (
          <Button
            type="primary"
            size="small"
            icon={<EyeOutlined />}
            onClick={handleViewProgress}
          >
            查看进度
          </Button>
        ) : (
          <Popconfirm
            title="全文分析会调用 AI 处理所有章节，可能耗时较长，确认开始？"
            okText="开始"
            cancelText="取消"
            onConfirm={handleTrigger}
            disabled={triggering}
          >
            <Button type="primary" size="small" loading={triggering}>
              开始全文分析
            </Button>
          </Popconfirm>
        )}
        <Button
          size="small"
          icon={<ReloadOutlined />}
          onClick={handleRefresh}
          loading={loading}
          aria-label="刷新全文分析"
        >
          刷新
        </Button>
        <Button
          size="small"
          onClick={() => setCollapsed((v) => !v)}
          icon={collapsed ? <DownOutlined /> : <UpOutlined />}
        >
          {collapsed ? '展开' : '折叠'}
        </Button>
      </div>
    </div>
  )

  return (
    <Card
      title={cardTitle}
      className="card-base"
      style={{ marginTop: 24 }}
      styles={{
        header: { borderBottom: '1px solid #42454f' },
        // 折叠时完全隐藏 body 区域，只保留标题栏
        body: collapsed ? { display: 'none' } : undefined,
      }}
    >
      {loading && !hasAnalysis ? (
        <div style={{ textAlign: 'center', padding: '48px 0' }}>
          <Spin />
        </div>
      ) : !hasAnalysis ? (
        <div style={{ textAlign: 'center', padding: '32px 0' }}>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <Text type="secondary">
                {hasLatestRun
                  ? '暂无分析结果，最近一次运行可能仍在进行或已失败，点击「查看进度」查看详情'
                  : '暂无全文分析结果，点击「开始全文分析」生成'}
              </Text>
            }
          >
            {hasLatestRun ? (
              <Button type="primary" icon={<EyeOutlined />} onClick={handleViewProgress}>
                查看进度
              </Button>
            ) : (
              <Popconfirm
                title="全文分析会调用 AI 处理所有章节，可能耗时较长，确认开始？"
                okText="开始"
                cancelText="取消"
                onConfirm={handleTrigger}
                disabled={triggering}
              >
                <Button type="primary" loading={triggering}>
                  开始全文分析
                </Button>
              </Popconfirm>
            )}
          </Empty>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* 总体评价 */}
          {result.overallEvaluation && (
            <SectionBlock title="总体评价">
              <Paragraph style={{ color: '#c0c4d4', whiteSpace: 'pre-wrap', margin: 0, fontSize: 13, lineHeight: 1.7 }}>
                {result.overallEvaluation}
              </Paragraph>
            </SectionBlock>
          )}

          {/* 跨章节问题 */}
          {crossChapterIssues.length > 0 && (
            <SectionBlock title="跨章节问题" count={crossChapterIssues.length}>
              <List
                itemLayout="vertical"
                dataSource={crossChapterIssues}
                renderItem={(issue, idx) => (
                  <List.Item
                    key={`issue-${idx}`}
                    style={{ borderBottom: '1px solid #3a3d47', padding: '10px 0' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                      {issue.severity && (
                        <Tag color={getLevelColor(issue.severity)} style={{ margin: 0, fontSize: 11 }}>
                          {issue.severity}
                        </Tag>
                      )}
                      {issue.type && (
                        <Tag style={{ margin: 0, fontSize: 11 }}>{issue.type}</Tag>
                      )}
                      <Text strong className="text-primary" style={{ fontSize: 13 }}>
                        {issue.title || '未命名问题'}
                      </Text>
                    </div>
                    {issue.detail && (
                      <Paragraph type="secondary" style={{ margin: '4px 0 8px 0', fontSize: 12, lineHeight: 1.6 }}>
                        {issue.detail}
                      </Paragraph>
                    )}
                    {Array.isArray(issue.affectedChapterNumbers) && issue.affectedChapterNumbers.length > 0 && (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                        <Text type="secondary" style={{ fontSize: 11 }}>影响章节：</Text>
                        {issue.affectedChapterNumbers.map((chNum) => (
                          <Tag key={chNum} color="blue" style={{ margin: 0, fontSize: 11 }}>
                            第{chNum}章
                          </Tag>
                        ))}
                      </div>
                    )}
                  </List.Item>
                )}
              />
            </SectionBlock>
          )}

          {/* 剧情弧线 */}
          {result.plotArc && (
            <SectionBlock title="剧情弧线">
              <Paragraph style={{ color: '#c0c4d4', whiteSpace: 'pre-wrap', margin: 0, fontSize: 13, lineHeight: 1.7 }}>
                {result.plotArc}
              </Paragraph>
            </SectionBlock>
          )}

          {/* 角色弧线 */}
          {result.characterArc && (
            <SectionBlock title="角色弧线">
              <Paragraph style={{ color: '#c0c4d4', whiteSpace: 'pre-wrap', margin: 0, fontSize: 13, lineHeight: 1.7 }}>
                {result.characterArc}
              </Paragraph>
            </SectionBlock>
          )}

          {/* 世界观评估 */}
          {result.worldviewAssessment && (
            <SectionBlock title="世界观评估">
              <Paragraph style={{ color: '#c0c4d4', whiteSpace: 'pre-wrap', margin: 0, fontSize: 13, lineHeight: 1.7 }}>
                {result.worldviewAssessment}
              </Paragraph>
            </SectionBlock>
          )}

          {/* 全局改进项 */}
          {globalImprovements.length > 0 && (
            <SectionBlock title="全局改进项" count={globalImprovements.length}>
              <List
                itemLayout="vertical"
                dataSource={globalImprovements}
                renderItem={(imp: GlobalImprovement, idx) => (
                  <List.Item
                    key={`imp-${idx}`}
                    style={{ borderBottom: '1px solid #3a3d47', padding: '10px 0' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                      <Tag color={getLevelColor(imp.level)} style={{ margin: 0, fontSize: 11, flexShrink: 0 }}>
                        {imp.level || '可选'}
                      </Tag>
                      <Text strong className="text-primary" style={{ fontSize: 13 }}>
                        {imp.title || '未命名改进项'}
                      </Text>
                    </div>
                    {imp.detail && (
                      <Paragraph type="secondary" style={{ margin: '4px 0 8px 0', fontSize: 12, lineHeight: 1.6 }}>
                        {imp.detail}
                      </Paragraph>
                    )}
                    {Array.isArray(imp.affectedChapterNumbers) && imp.affectedChapterNumbers.length > 0 && (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                        <Text type="secondary" style={{ fontSize: 11 }}>影响章节：</Text>
                        {imp.affectedChapterNumbers.map((chNum) => (
                          <Tag key={chNum} color="blue" style={{ margin: 0, fontSize: 11 }}>
                            第{chNum}章
                          </Tag>
                        ))}
                      </div>
                    )}
                  </List.Item>
                )}
              />
            </SectionBlock>
          )}

          {/* 所有字段都缺失的兜底 */}
          {!result.overallEvaluation &&
            crossChapterIssues.length === 0 &&
            !result.plotArc &&
            !result.characterArc &&
            !result.worldviewAssessment &&
            globalImprovements.length === 0 && (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={<Text type="secondary">分析结果为空，请尝试重新生成</Text>}
              />
            )}
        </div>
      )}

      {/*
        AgentWorkflowModal 由另一个任务实现，此处预留接入位置：
        当 onWorkflowTriggered 回调被父组件使用并设置 runId 后，
        父组件可条件渲染 <AgentWorkflowModal runId={runId} ... />。
        本组件不直接 import 以避免编译失败。
      */}
    </Card>
  )
}

/** 区块容器：标题 + 内容，统一间距与边框样式 */
function SectionBlock({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <div
      style={{
        background: 'rgba(58, 61, 79, 0.6)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 8,
        padding: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <Text strong style={{ color: '#e8e8ec', fontSize: 15 }}>
          {title}
        </Text>
        {typeof count === 'number' && (
          <Tag style={{ margin: 0, background: 'rgba(99,147,140,0.15)', color: '#63938c', border: 'none' }}>
            {count}
          </Tag>
        )}
      </div>
      {children}
    </div>
  )
}

/** 格式化日期为 YYYY-MM-DD HH:mm */
function formatDate(dateStr: string | undefined): string {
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

export default FullTextAnalysisCard
