import { useCallback, useEffect, useRef, useState } from 'react'
import { Modal, Button, Tag, Typography, Popconfirm } from 'antd'
import {
  SettingOutlined,
  ApartmentOutlined,
  MergeOutlined,
  SearchOutlined,
  ShareAltOutlined,
  SaveOutlined,
  LoadingOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  ReloadOutlined,
  ThunderboltOutlined,
  DownOutlined,
  UpOutlined,
} from '@ant-design/icons'
import { getAgentRunEventsUrl, type AgentRunEvent } from '../utils/api'
import { useAuthStore } from '../stores/authStore'

const { Text } = Typography

// ============================================
// 阶段定义
// ============================================

const STAGE_ORDER = [
  'INIT',
  'CHAPTER_ANALYSIS',
  'AGGREGATION',
  'FULL_TEXT_ANALYSIS',
  'IMPROVEMENT_DISTRIBUTION',
  'PERSIST',
] as const

type StageName = (typeof STAGE_ORDER)[number]

const STAGE_LABELS: Record<StageName, string> = {
  INIT: '初始化',
  CHAPTER_ANALYSIS: '章节分析',
  AGGREGATION: '汇总',
  FULL_TEXT_ANALYSIS: '全文分析',
  IMPROVEMENT_DISTRIBUTION: '改进分发',
  PERSIST: '持久化',
}

const STAGE_ICONS: Record<StageName, React.ReactNode> = {
  INIT: <SettingOutlined />,
  CHAPTER_ANALYSIS: <ApartmentOutlined />,
  AGGREGATION: <MergeOutlined />,
  FULL_TEXT_ANALYSIS: <SearchOutlined />,
  IMPROVEMENT_DISTRIBUTION: <ShareAltOutlined />,
  PERSIST: <SaveOutlined />,
}

// ============================================
// 类型定义
// ============================================

type StageStateStatus = 'pending' | 'running' | 'success' | 'failed'

interface StageState {
  name: string
  status: StageStateStatus
  message?: string
  skillsUsed?: string[]
  startedAt?: string
  completedAt?: string
}

interface ChapterSubTask {
  chapterId: number
  status: StageStateStatus
  message?: string
  skillsUsed?: string[]
}

interface LogEntry {
  timestamp: string
  stageName: string
  status: string
  message?: string | null
}

interface AgentWorkflowModalProps {
  runId: number | null
  onClose: () => void
  onCompleted?: () => void
  /** 重新分析回调：父组件触发新工作流并更新 runId，Modal 会自动重连新 SSE */
  onRestart?: () => Promise<void> | void
}

// ============================================
// 工具函数
// ============================================

function initStages(): StageState[] {
  return STAGE_ORDER.map((name) => ({ name, status: 'pending' as StageStateStatus }))
}

/** 将后端事件状态映射为阶段状态 */
function mapEventStatus(status: AgentRunEvent['status']): StageStateStatus {
  if (status === 'STARTED') return 'running'
  if (status === 'COMPLETED') return 'success'
  if (status === 'FAILED') return 'failed'
  return 'pending'
}

/** 计算耗时（秒），返回如 "2.3s" */
function calcDuration(startedAt?: string, completedAt?: string): string | null {
  if (!startedAt || !completedAt) return null
  const start = new Date(startedAt).getTime()
  const end = new Date(completedAt).getTime()
  if (isNaN(start) || isNaN(end) || end < start) return null
  const seconds = (end - start) / 1000
  return `${seconds.toFixed(1)}s`
}

/** 格式化时间戳为 HH:mm:ss */
function formatTime(ts: string): string {
  const d = new Date(ts)
  if (isNaN(d.getTime())) return ts
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/** 日志状态颜色 */
function statusColor(status: string): string {
  if (status === 'STARTED') return '#1890ff'
  if (status === 'COMPLETED') return '#52c41a'
  if (status === 'FAILED') return '#ff4d4f'
  return '#6c6f7e'
}

// ============================================
// 状态图标子组件
// ============================================

function StatusIcon({ status, size = 14 }: { status: StageStateStatus; size?: number }) {
  if (status === 'running') {
    return <LoadingOutlined style={{ color: '#1890ff', fontSize: size }} spin />
  }
  if (status === 'success') {
    return <CheckCircleOutlined style={{ color: '#52c41a', fontSize: size }} />
  }
  if (status === 'failed') {
    return <CloseCircleOutlined style={{ color: '#ff4d4f', fontSize: size }} />
  }
  return <ClockCircleOutlined style={{ color: '#6c6f7e', fontSize: size }} />
}

// ============================================
// 主组件
// ============================================

function AgentWorkflowModal({ runId, onClose, onCompleted, onRestart }: AgentWorkflowModalProps) {
  const [stages, setStages] = useState<StageState[]>(initStages)
  const [subTasks, setSubTasks] = useState<ChapterSubTask[]>([])
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [finished, setFinished] = useState(false)
  const [subTasksExpanded, setSubTasksExpanded] = useState(true)
  const [restarting, setRestarting] = useState(false)

  const abortControllerRef = useRef<AbortController | null>(null)
  const completionTriggeredRef = useRef(false)
  const logContainerRef = useRef<HTMLDivElement | null>(null)

  // 用 ref 保存最新的回调，避免回调变化导致 SSE 重连
  const onCloseRef = useRef(onClose)
  const onCompletedRef = useRef(onCompleted)
  const onRestartRef = useRef(onRestart)
  useEffect(() => {
    onCloseRef.current = onClose
    onCompletedRef.current = onCompleted
    onRestartRef.current = onRestart
  }, [onClose, onCompleted, onRestart])

  /** 关闭 SSE 连接 */
  const closeSse = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
  }, [])

  /** 触发工作流完成：关闭 SSE，延迟 2s 调用 onCompleted + onClose */
  const triggerCompletion = useCallback(() => {
    if (completionTriggeredRef.current) return
    completionTriggeredRef.current = true
    setFinished(true)
    closeSse()
    setTimeout(() => {
      onCompletedRef.current?.()
      onCloseRef.current()
    }, 2000)
  }, [closeSse])

  /** 处理 SSE 事件 */
  const handleEvent = useCallback(
    (event: AgentRunEvent) => {
      // 追加日志
      setLogs((prev) => [
        ...prev,
        {
          timestamp: event.timestamp,
          stageName: event.stageName,
          status: event.status,
          message: event.message ?? null,
        },
      ])

      const eventStatus = mapEventStatus(event.status)
      const isChapterSub = event.stageName === 'CHAPTER_SUB'

      if (isChapterSub) {
        // 章节子任务事件
        if (event.chapterId == null) return
        setSubTasks((prev) => {
          const idx = prev.findIndex((t) => t.chapterId === event.chapterId)
          const newTask: ChapterSubTask = {
            chapterId: event.chapterId!,
            status: eventStatus,
            message: event.message ?? undefined,
            skillsUsed: event.skillsUsed ?? undefined,
          }
          if (idx === -1) return [...prev, newTask]
          const copy = [...prev]
          copy[idx] = { ...copy[idx], ...newTask }
          return copy
        })
        // 确保 CHAPTER_ANALYSIS 阶段为 running
        setStages((prev) =>
          prev.map((s) =>
            s.name === 'CHAPTER_ANALYSIS' && s.status === 'pending'
              ? { ...s, status: 'running', startedAt: s.startedAt ?? event.timestamp }
              : s,
          ),
        )
        return
      }

      // 普通阶段事件
      setStages((prev) =>
        prev.map((s) => {
          if (s.name !== event.stageName) return s
          const updated: StageState = {
            ...s,
            status: eventStatus,
            message: event.message ?? undefined,
            skillsUsed: event.skillsUsed ?? s.skillsUsed,
          }
          if (eventStatus === 'running' && !s.startedAt) {
            updated.startedAt = event.timestamp
          }
          if (eventStatus === 'success' || eventStatus === 'failed') {
            updated.completedAt = event.timestamp
          }
          return updated
        }),
      )

      // 完成判定：PERSIST 成功 或 任一阶段失败
      if (eventStatus === 'failed') {
        triggerCompletion()
      } else if (event.stageName === 'PERSIST' && eventStatus === 'success') {
        triggerCompletion()
      }
    },
    [triggerCompletion],
  )

  /** 建立 SSE 连接（fetch + ReadableStream，支持 Authorization header） */
  const connect = useCallback(
    (id: number) => {
      closeSse()
      completionTriggeredRef.current = false
      setError(null)
      setConnected(false)

      const controller = new AbortController()
      abortControllerRef.current = controller
      const token = useAuthStore.getState().token

      fetch(getAgentRunEventsUrl(id), {
        method: 'GET',
        headers: {
          Accept: 'text/event-stream',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`)
          }
          if (!response.body) {
            throw new Error('响应体为空')
          }
          setConnected(true)
          setError(null)

          const reader = response.body.getReader()
          const decoder = new TextDecoder('utf-8')
          let buffer = ''

          // SSE 解析：按双换行分割事件块，每个块内取 data: 行
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            buffer += decoder.decode(value, { stream: true })

            // 按双换行切分事件块
            let sepIndex: number
            while ((sepIndex = buffer.indexOf('\n\n')) !== -1) {
              const chunk = buffer.slice(0, sepIndex)
              buffer = buffer.slice(sepIndex + 2)
              // 拼接 data: 行（多行 data 以 \n 连接，符合 SSE 规范）
              const dataLines = chunk
                .split('\n')
                .filter((l) => l.startsWith('data:'))
                .map((l) => l.slice(5).replace(/^\s/, ''))
              if (dataLines.length === 0) continue
              const payload = dataLines.join('\n')
              if (!payload) continue
              try {
                const event = JSON.parse(payload) as AgentRunEvent
                handleEvent(event)
              } catch {
                // 忽略解析失败的事件
              }
            }
          }
          setConnected(false)
        })
        .catch((err: unknown) => {
          // AbortError 是主动关闭，不算错误
          if (err instanceof Error && err.name === 'AbortError') return
          setConnected(false)
          if (!completionTriggeredRef.current) {
            const msg =
              err instanceof Error
                ? err.message.includes('403') || err.message.includes('401')
                  ? '认证失败，请重新登录后重连'
                  : `SSE 连接失败: ${err.message}`
                : 'SSE 连接失败'
            setError(msg)
          }
        })
    },
    [closeSse, handleEvent],
  )

  // runId 变化时建立 / 关闭 SSE
  useEffect(() => {
    if (runId == null) {
      closeSse()
      return
    }

    // 重置内部状态
    setStages(initStages())
    setSubTasks([])
    setLogs([])
    setFinished(false)
    setSubTasksExpanded(true)
    completionTriggeredRef.current = false
    setError(null)

    connect(runId)

    return () => {
      closeSse()
    }
  }, [runId, connect, closeSse])

  // 日志自动滚动到底部
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTo({ top: logContainerRef.current.scrollHeight })
    }
  }, [logs])

  const handleReconnect = () => {
    if (runId != null) connect(runId)
  }

  /** 重新分析：调父组件 onRestart 触发新工作流，父组件更新 runId 后 useEffect 自动重连 SSE */
  const handleRestart = async () => {
    if (!onRestartRef.current) return
    setRestarting(true)
    try {
      await onRestartRef.current()
      // 父组件会更新 runId，触发下方 useEffect 重新初始化状态并连接新 SSE
    } catch {
      // 父组件自行处理错误提示，此处仅恢复按钮状态
    } finally {
      setRestarting(false)
    }
  }

  const open = runId != null
  const anyFailed = stages.some((s) => s.status === 'failed')
  const modalTitle = finished
    ? anyFailed
      ? 'Agent 工作流执行失败'
      : 'Agent 工作流执行完成'
    : 'Agent 工作流执行中'

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={900}
      footer={null}
      centered
      destroyOnClose
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ThunderboltOutlined style={{ color: '#eb35d0' }} />
          <span style={{ color: '#e8e8ec' }}>{modalTitle}</span>
        </div>
      }
      styles={{
        mask: {
          background: 'rgba(20, 22, 35, 0.6)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        },
        content: {
          background: '#1f1f1f',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 12,
        },
        header: {
          background: 'transparent',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          padding: '16px 24px',
        },
        body: { padding: '20px 24px' },
      }}
    >
      {/* ========== 上半部分：阶段流程图 ========== */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          overflowX: 'auto',
          paddingBottom: 8,
        }}
      >
        {stages.map((stage, idx) => {
          const stageName = stage.name as StageName
          const isChapterAnalysis = stage.name === 'CHAPTER_ANALYSIS'
          const isFailed = stage.status === 'failed'
          const duration = calcDuration(stage.startedAt, stage.completedAt)

          return (
            <div
              key={stage.name}
              style={{ display: 'flex', alignItems: 'flex-start', flexShrink: 0 }}
            >
              {/* 阶段节点 + 子任务列 */}
              <div
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
              >
                <div
                  onClick={() => isChapterAnalysis && setSubTasksExpanded((v) => !v)}
                  style={{
                    width: 120,
                    minHeight: 130,
                    background: '#2a2d36',
                    border: `1px solid ${isFailed ? '#ff4d4f' : 'rgba(255,255,255,0.08)'}`,
                    borderRadius: 8,
                    padding: '10px 8px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                    cursor: isChapterAnalysis ? 'pointer' : 'default',
                    boxShadow: isFailed ? '0 0 0 2px rgba(255,77,79,0.2)' : 'none',
                    transition: 'border-color 0.2s, box-shadow 0.2s',
                  }}
                >
                  <div style={{ fontSize: 18, color: '#9ca0b0' }}>
                    {STAGE_ICONS[stageName]}
                  </div>
                  <Text strong style={{ color: '#e8eaed', fontSize: 12 }}>
                    {STAGE_LABELS[stageName]}
                  </Text>
                  <StatusIcon status={stage.status} />
                  {duration && (
                    <Text style={{ color: '#6c6f7e', fontSize: 10 }}>{duration}</Text>
                  )}
                  {stage.skillsUsed && stage.skillsUsed.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 2,
                        justifyContent: 'center',
                        marginTop: 2,
                      }}
                    >
                      {stage.skillsUsed.slice(0, 3).map((sk, i) => (
                        <Tag
                          key={i}
                          style={{
                            margin: 0,
                            fontSize: 9,
                            padding: '0 4px',
                            lineHeight: '14px',
                            background: 'rgba(99,147,140,0.15)',
                            color: '#63938c',
                            border: 'none',
                          }}
                        >
                          {sk}
                        </Tag>
                      ))}
                    </div>
                  )}
                  {isChapterAnalysis && subTasks.length > 0 && (
                    <Text style={{ color: '#6c6f7e', fontSize: 10, marginTop: 2 }}>
                      {subTasksExpanded ? <UpOutlined /> : <DownOutlined />}{' '}
                      {subTasks.length}
                    </Text>
                  )}
                </div>

                {/* CHAPTER_ANALYSIS 子任务列表 */}
                {isChapterAnalysis && subTasksExpanded && subTasks.length > 0 && (
                  <div
                    style={{
                      marginTop: 6,
                      width: 140,
                      background: 'rgba(42, 44, 58, 0.5)',
                      border: '1px solid rgba(255,255,255,0.05)',
                      borderRadius: 6,
                      padding: 6,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    {subTasks.map((t) => (
                      <div
                        key={t.chapterId}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 11,
                          padding: '2px 4px',
                          minWidth: 0,
                        }}
                      >
                        <span style={{ color: '#9ca0b0', flexShrink: 0 }}>
                          #{t.chapterId}
                        </span>
                        <StatusIcon status={t.status} size={12} />
                        {t.skillsUsed && t.skillsUsed.length > 0 && (
                          <span
                            style={{
                              color: '#6c6f7e',
                              fontSize: 10,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              minWidth: 0,
                            }}
                            title={t.skillsUsed.join(', ')}
                          >
                            {t.skillsUsed.join(',')}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 箭头 */}
              {idx < stages.length - 1 && (
                <div
                  style={{
                    width: 24,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#6c6f7e',
                    fontSize: 18,
                    paddingTop: 50,
                    flexShrink: 0,
                  }}
                >
                  →
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* ========== 错误/重连提示 ========== */}
      {error && !finished && (
        <div
          style={{
            marginTop: 12,
            padding: '8px 12px',
            background: 'rgba(255,77,79,0.1)',
            border: '1px solid rgba(255,77,79,0.3)',
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <Text style={{ color: '#ff7875', fontSize: 13, flex: 1 }}>{error}</Text>
          <Button
            size="small"
            icon={<ReloadOutlined />}
            onClick={handleReconnect}
          >
            重连
          </Button>
        </div>
      )}

      {/* ========== 下半部分：实时日志区 ========== */}
      <div style={{ marginTop: 16 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 6,
          }}
        >
          <Text strong style={{ color: '#e8eaed', fontSize: 13 }}>
            实时日志
          </Text>
          <Text style={{ color: '#6c6f7e', fontSize: 11 }}>
            {connected ? '● 已连接' : '○ 未连接'} · {logs.length} 条
          </Text>
        </div>
        <div
          ref={logContainerRef}
          style={{
            height: 200,
            overflowY: 'auto',
            background: '#181818',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 6,
            padding: 10,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: 12,
            lineHeight: 1.6,
          }}
        >
          {logs.length === 0 ? (
            <Text style={{ color: '#6c6f7e' }}>等待事件…</Text>
          ) : (
            logs.map((log, idx) => (
              <div key={idx} style={{ color: '#c0c4d4', marginBottom: 2 }}>
                <span style={{ color: '#6c6f7e' }}>[{formatTime(log.timestamp)}]</span>{' '}
                <span style={{ color: '#63938c' }}>[{log.stageName}]</span>{' '}
                <span style={{ color: statusColor(log.status) }}>[{log.status}]</span>{' '}
                {log.message && <span>{log.message}</span>}
              </div>
            ))
          )}
        </div>
      </div>

      {/* ========== 底部按钮组 ========== */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 16 }}>
        <Button onClick={onClose}>关闭</Button>
        {onRestart && (
          <Popconfirm
            title="将启动一次新的全文分析，可能耗时较长，确认继续？"
            okText="重新分析"
            cancelText="取消"
            onConfirm={handleRestart}
            disabled={restarting}
          >
            <Button type="primary" loading={restarting} icon={<ThunderboltOutlined />}>
              重新分析
            </Button>
          </Popconfirm>
        )}
      </div>
    </Modal>
  )
}

export default AgentWorkflowModal
