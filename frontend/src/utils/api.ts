import axios, { AxiosInstance } from 'axios'
import { useAuthStore } from '../stores/authStore'

/**
 * 共享拦截器：token 注入 + 401 登出 + new-token 续期
 */
function setupInterceptors(instance: AxiosInstance): void {
  // Request interceptor to add auth token
  instance.interceptors.request.use(
    (config) => {
      const token = useAuthStore.getState().token
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      return config
    },
    (error) => {
      return Promise.reject(error)
    },
  )

  // Response interceptor to handle errors
  instance.interceptors.response.use(
    (response) => {
      // 检查后端是否下发了新 token（续期机制），有则更新 store
      const newToken = response.headers['new-token']
      if (newToken) {
        useAuthStore.getState().updateToken(newToken)
      }
      return response
    },
    (error) => {
      if (error.response?.status === 401) {
        useAuthStore.getState().logout()
        window.location.href = '/login'
      }
      return Promise.reject(error)
    },
  )
}

// CRUD 请求实例（15秒超时）
export const crudApi = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
})

// AI 请求实例（120秒超时）
export const aiApi = axios.create({
  baseURL: '/api/v1',
  timeout: 120000,
})

setupInterceptors(crudApi)
setupInterceptors(aiApi)

// 默认导出 crudApi，保持向后兼容
export default crudApi

// ============================================
// Agent 工作流相关类型与 API 封装
// ============================================

/** Agent 运行状态 */
export type AgentRunStatus = 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED'

/** Agent 运行记录 */
export interface AgentRun {
  id: number
  novelId: number
  runType: string
  status: AgentRunStatus
  stages: string | null
  startedAt: string
  completedAt: string | null
  errorMessage: string | null
}

/** 阶段状态 */
export type StageStatus = 'STARTED' | 'COMPLETED' | 'FAILED'

/** Agent 运行事件（SSE 推送） */
export interface AgentRunEvent {
  runId: number
  stageName: string
  status: StageStatus
  timestamp: string
  message?: string | null
  skillsUsed?: string[] | null
  chapterId?: number | null
}

/** Skill 元数据 */
export interface SkillInfo {
  name: string
  description: string
  whenToUse: string
  outputFormat?: string
  inputSchema?: Record<string, string>
  promptTemplate?: string
  filePath?: string
  enabled: boolean
}

/** Agent 工作流配置 */
export interface AgentConfig {
  id?: number
  maxParallel: number
  autoDistributeImprovements: boolean
  defaultModel?: string | null
}

/** 全局改进项（来自全文分析） */
export interface GlobalImprovement {
  level: '必改' | '建议' | '可选'
  title: string
  detail: string
  affectedChapterNumbers?: number[]
  source?: string
}

/** 跨章节改进项（路由到章节的全局改进项） */
export interface CrossChapterImprovement extends GlobalImprovement {
  source: 'cross-chapter'
}

/** 全文分析结果 JSON 结构 */
export interface NovelAnalysisResult {
  overallEvaluation?: string
  crossChapterIssues?: Array<{
    type?: string
    severity?: string
    title?: string
    detail?: string
    affectedChapterNumbers?: number[]
  }>
  plotArc?: string
  characterArc?: string
  worldviewAssessment?: string
  globalImprovements?: GlobalImprovement[]
}

/** NovelAnalysis 实体（后端返回） */
export interface NovelAnalysis {
  id: number
  novelId: number
  analysisResult: string
  chapterAnalysesSnapshot?: string | null
  createdAt: string
  updatedAt: string
}

// ---------- API 函数 ----------

/** 触发全文分析，返回 runId */
export async function triggerFullAnalysis(novelId: number | string): Promise<number> {
  const res = await crudApi.post(`/novels/${novelId}/full-analysis`)
  return res.data.runId as number
}

/** 获取最近一次全文分析结果 */
export async function getFullAnalysis(
  novelId: number | string,
): Promise<NovelAnalysis | null> {
  try {
    const res = await crudApi.get(`/novels/${novelId}/full-analysis`)
    return res.data as NovelAnalysis
  } catch (err: any) {
    if (err.response?.status === 404) return null
    throw err
  }
}

/** 获取 AgentRun 详情 */
export async function getAgentRun(runId: number | string): Promise<AgentRun> {
  const res = await crudApi.get(`/agent-runs/${runId}`)
  return res.data as AgentRun
}

/** 获取 SSE 事件流 URL（用于 EventSource） */
export function getAgentRunEventsUrl(runId: number | string): string {
  // 复用 crudApi baseURL，但 EventSource 不走 axios，需要绝对路径
  // 开发环境通过 vite proxy 转发，相对路径即可
  return `/api/v1/agent-runs/${runId}/events`
}

/** 列出小说的 AgentRun 历史 */
export async function listAgentRuns(
  novelId: number | string,
  limit = 20,
): Promise<AgentRun[]> {
  const res = await crudApi.get(`/novels/${novelId}/agent-runs`, {
    params: { limit },
  })
  return res.data as AgentRun[]
}

/** 列出所有 Skill */
export async function listSkills(): Promise<SkillInfo[]> {
  const res = await crudApi.get('/skills')
  return res.data as SkillInfo[]
}

/** 更新 Skill 启用状态 */
export async function updateSkillEnabled(
  skillName: string,
  isEnabled: boolean,
): Promise<void> {
  await crudApi.put(`/skills/${skillName}`, { isEnabled })
}

/** 获取 Skill 原始 Markdown 内容 */
export async function getSkillContent(skillName: string): Promise<string> {
  const res = await crudApi.get(`/skills/${skillName}/content`)
  return res.data.content as string
}

/** 重新加载 Skill */
export async function reloadSkills(): Promise<SkillInfo[]> {
  const res = await crudApi.post('/skills/reload')
  return res.data.skills as SkillInfo[]
}

/** 获取 Agent 配置 */
export async function getAgentConfig(): Promise<AgentConfig> {
  const res = await crudApi.get('/agent-config')
  return res.data as AgentConfig
}

/** 更新 Agent 配置 */
export async function updateAgentConfig(
  config: Partial<AgentConfig>,
): Promise<AgentConfig> {
  const res = await crudApi.put('/agent-config', config)
  return res.data.config as AgentConfig
}
