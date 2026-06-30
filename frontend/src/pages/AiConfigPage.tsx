import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Layout,
  Button,
  Card,
  Tabs,
  Typography,
  Form,
  Input,
  Select,
  AutoComplete,
  Slider,
  InputNumber,
  Table,
  Switch,
  Modal,
  Popconfirm,
  message,
  Tooltip,
  Tag,
  Space,
  Divider,
} from 'antd'
import {
  ArrowLeftOutlined,
  SettingOutlined,
  AppstoreOutlined,
  FileTextOutlined,
  ReloadOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  CheckOutlined,
  MedicineBoxOutlined,
  RobotOutlined,
} from '@ant-design/icons'
import api, { aiApi } from '../utils/api'
import { showError, getErrorMessage } from '../utils/error'
import SkillListPanel from '../components/SkillListPanel'
import AgentConfigForm from '../components/AgentConfigForm'

const { Header, Content } = Layout
const { Title, Text } = Typography
const { TextArea } = Input

// ============ 数据类型 ============
interface AiConfig {
  id?: number
  provider: string
  apiKey: string
  baseUrl: string
  defaultModel: string
  temperature: number
  maxTokens: number
  isDefault?: boolean
}

interface AiModel {
  id: number
  provider: string
  modelId: string
  modelName: string
  isDefault: boolean
  fetchedAt?: string
}

interface PromptTemplate {
  id: number
  type: string
  name: string
  content: string
  isEnabled: boolean
  createdAt?: string
  updatedAt?: string
}

// 诊断接口返回结果
interface DiagnoseResult {
  status?: string
  baseUrl?: string
  requestUrl?: string
  model?: string
  requestBody?: string
  response?: string
  httpStatus?: number
  contentType?: string
  rawBody?: string
  message?: string
  type?: string
  error?: string
}

// ============ 常量 ============
// 多提供商表单可选项（涵盖更多常见提供商）
const PROVIDER_FORM_OPTIONS = [
  { value: 'openai', label: 'OpenAI (DashScope)' },
  { value: 'dashscope', label: 'DashScope (通义千问)' },
  { value: 'deepseek', label: 'DeepSeek' },
  { value: 'ollama', label: 'Ollama (本地)' },
]

// API Key 脱敏显示：保留前 3 位和后 4 位，中间用 **** 替代
const maskApiKey = (key: string) => {
  if (!key) return '-'
  if (key.length <= 8) return '****'
  return key.slice(0, 3) + '****' + key.slice(-4)
}

const PROMPT_TYPE_OPTIONS = [
  { value: 'polish', label: '润色 (polish)' },
  { value: 'expand', label: '扩写 (expand)' },
  { value: 'describe', label: '描写 (describe)' },
  { value: 'vocabulary', label: '词汇 (vocabulary)' },
  { value: 'plot', label: '剧情 (plot)' },
  { value: 'hook', label: '落笔点 (hook)' },
]

const formatDate = (dateStr?: string) => {
  if (!dateStr) return '-'
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateStr))
}

// ============ 主组件 ============
function AiConfigPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('config')

  return (
    <Layout style={{ minHeight: '100vh', background: '#2e303f' }}>
      <Header
        style={{
          background: 'rgba(53, 56, 73, 0.85)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          padding: '0 32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #42454f',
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
          <Text style={{ fontSize: 16, fontWeight: 600, color: '#e8e8ec', letterSpacing: '-0.01em' }}>
            AI 配置管理
          </Text>
        </div>
      </Header>

      <Content style={{ padding: '32px 24px', background: '#2e303f', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <Card style={{ background: '#353849', borderColor: '#42454f' }}>
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            destroyInactiveTabPane
            items={[
              {
                key: 'config',
                label: (
                  <span>
                    <SettingOutlined /> AI 配置
                  </span>
                ),
                children: <ConfigTab />,
              },
              {
                key: 'models',
                label: (
                  <span>
                    <AppstoreOutlined /> 模型列表
                  </span>
                ),
                children: <ModelsTab />,
              },
              {
                key: 'prompts',
                label: (
                  <span>
                    <FileTextOutlined /> 提示词管理
                  </span>
                ),
                children: <PromptsTab />,
              },
              {
                key: 'agent-workflow',
                label: (
                  <span>
                    <RobotOutlined /> Agent 工作流
                  </span>
                ),
                children: (
                  <div>
                    <SkillListPanel />
                    <Divider style={{ borderColor: '#42454f', margin: '32px 0' }} />
                    <AgentConfigForm />
                  </div>
                ),
              },
            ]}
          />
        </Card>
      </Content>
    </Layout>
  )
}

// ============ Tab 1: AI 配置（多提供商） ============
function ConfigTab() {
  const [form] = Form.useForm<AiConfig>()
  const [configs, setConfigs] = useState<AiConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingConfig, setEditingConfig] = useState<AiConfig | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // 诊断相关状态
  const [diagnoseModel, setDiagnoseModel] = useState('')
  const [diagnosing, setDiagnosing] = useState(false)
  const [diagnoseResult, setDiagnoseResult] = useState<DiagnoseResult | null>(null)
  const [modelOptions, setModelOptions] = useState<{ value: string }[]>([])

  // 加载所有提供商配置列表
  const loadConfigs = useCallback(async () => {
    setLoading(true)
    try {
      const response = await aiApi.get<AiConfig[]>('/ai/configs', { timeout: 15000 })
      setConfigs(Array.isArray(response.data) ? response.data : [])
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && (error as { code?: string }).code === 'ECONNABORTED') {
        message.error('加载配置列表超时，请稍后重试')
      } else {
        showError(error, '加载配置列表失败')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  // 加载模型列表用于诊断下拉
  const loadModelOptions = useCallback(async () => {
    try {
      const response = await aiApi.get<AiModel[]>('/ai/models', {
        params: { provider: 'openai' },
        timeout: 30000,
      })
      const options = (response.data || []).map((m) => ({ value: m.modelId }))
      setModelOptions(options)
    } catch {
      // 静默失败，用户仍可手动输入
    }
  }, [])

  useEffect(() => {
    loadConfigs()
    loadModelOptions()
  }, [loadConfigs, loadModelOptions])

  // 打开"添加提供商"弹窗
  const handleCreate = () => {
    setEditingConfig(null)
    form.resetFields()
    form.setFieldsValue({
      provider: 'openai',
      apiKey: '',
      baseUrl: '',
      defaultModel: '',
      temperature: 0.7,
      maxTokens: 4096,
    })
    setModalVisible(true)
  }

  // 打开"编辑提供商"弹窗，回填数据
  const handleEdit = (record: AiConfig) => {
    setEditingConfig(record)
    form.setFieldsValue({
      provider: record.provider,
      apiKey: record.apiKey,
      baseUrl: record.baseUrl,
      defaultModel: record.defaultModel,
      temperature: record.temperature,
      maxTokens: record.maxTokens,
    })
    setModalVisible(true)
  }

  // 提交表单（创建或更新）
  const handleSubmit = async (values: AiConfig) => {
    setSubmitting(true)
    try {
      const payload = {
        provider: values.provider,
        apiKey: values.apiKey,
        baseUrl: values.baseUrl,
        defaultModel: values.defaultModel,
        temperature: values.temperature,
        maxTokens: values.maxTokens,
      }
      if (editingConfig) {
        // 编辑使用原有 PUT /ai/config 端点，传入完整对象包含 id
        await api.put('/ai/config', { ...payload, id: editingConfig.id })
        message.success('更新成功')
      } else {
        // 创建使用 POST /ai/configs 端点
        await aiApi.post('/ai/configs', payload)
        message.success('创建成功')
      }
      setModalVisible(false)
      await loadConfigs()
    } catch (error) {
      showError(error, '保存失败')
    } finally {
      setSubmitting(false)
    }
  }

  // 设为默认提供商
  const handleSetDefault = async (id: number) => {
    try {
      await api.put(`/ai/configs/${id}/default`)
      message.success('已设为默认提供商')
      await loadConfigs()
    } catch (error) {
      showError(error, '设置默认失败')
    }
  }

  // 删除提供商（默认提供商不允许删除）
  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/ai/configs/${id}`)
      message.success('删除成功')
      await loadConfigs()
    } catch (error) {
      showError(error, '删除失败')
    }
  }

  const handleDiagnose = async () => {
    const model = diagnoseModel.trim()
    if (!model) {
      message.warning('请输入或选择要测试的模型名')
      return
    }
    setDiagnosing(true)
    setDiagnoseResult(null)
    try {
      const response = await aiApi.get<DiagnoseResult>('/ai/diagnose', {
        params: { model },
      })
      setDiagnoseResult(response.data)
    } catch (error) {
      // 后端在诊断失败时也会返回结构化错误信息（httpStatus/rawBody 等）
      const errResp = (error && typeof error === 'object' && 'response' in error)
        ? (error as { response?: { data?: DiagnoseResult } }).response
        : undefined
      if (errResp?.data) {
        setDiagnoseResult(errResp.data)
      } else {
        message.error('诊断请求失败：' + getErrorMessage(error, '未知错误'))
      }
    } finally {
      setDiagnosing(false)
    }
  }

  // 判断诊断是否成功：status === 'success' 或存在 response 字段
  const isDiagnoseSuccess =
    diagnoseResult?.status === 'success' ||
    (!!diagnoseResult?.response && !diagnoseResult?.httpStatus)

  // 提供商列表表格列定义
  const columns = [
    {
      title: '提供商',
      dataIndex: 'provider',
      key: 'provider',
      width: 150,
      render: (provider: string) => {
        const option = PROVIDER_FORM_OPTIONS.find((o) => o.value === provider)
        return <Text style={{ color: '#e8e8ec' }}>{option?.label || provider}</Text>
      },
    },
    {
      title: 'API Key',
      dataIndex: 'apiKey',
      key: 'apiKey',
      width: 160,
      render: (apiKey: string) => (
        <Text style={{ color: '#9ca0b0', fontFamily: 'monospace', fontSize: 12 }}>
          {maskApiKey(apiKey)}
        </Text>
      ),
    },
    {
      title: 'Base URL',
      dataIndex: 'baseUrl',
      key: 'baseUrl',
      ellipsis: true,
      render: (text: string) => (
        <Text type="secondary" style={{ fontSize: 12 }}>{text || '-'}</Text>
      ),
    },
    {
      title: '默认模型',
      dataIndex: 'defaultModel',
      key: 'defaultModel',
      width: 150,
      render: (text: string) => (
        <Text style={{ color: '#e8e8ec', fontFamily: 'monospace', fontSize: 12 }}>{text || '-'}</Text>
      ),
    },
    {
      title: '默认',
      dataIndex: 'isDefault',
      key: 'isDefault',
      width: 80,
      render: (isDefault: boolean) =>
        isDefault ? <Tag color="gold">默认</Tag> : <Tag>否</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 240,
      render: (_: unknown, record: AiConfig) => (
        <Space size="small">
          {!record.isDefault && (
            <Button
              type="link"
              size="small"
              onClick={() => handleSetDefault(record.id!)}
            >
              设为默认
            </Button>
          )}
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          {!record.isDefault && (
            <Popconfirm
              title="确认删除"
              description={`确定要删除提供商「${record.provider}」吗？`}
              onConfirm={() => handleDelete(record.id!)}
              okText="删除"
              cancelText="取消"
              okButtonProps={{ danger: true }}
            >
              <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                删除
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Text type="secondary" style={{ fontSize: 13 }}>
          管理多个 AI 提供商配置，可设置一个默认提供商
        </Text>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          添加提供商
        </Button>
      </div>
      <Table
        rowKey="id"
        columns={columns as any}
        dataSource={configs}
        loading={loading}
        pagination={false}
        size="middle"
        locale={{ emptyText: '暂无提供商配置，点击右上角按钮添加' }}
      />

      {/* 添加/编辑提供商弹窗 */}
      <Modal
        title={editingConfig ? '编辑提供商' : '添加提供商'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={560}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{
            provider: 'openai',
            apiKey: '',
            baseUrl: '',
            defaultModel: '',
            temperature: 0.7,
            maxTokens: 4096,
          }}
        >
          <Form.Item
            name="provider"
            label="AI 提供商"
            rules={[{ required: true, message: '请选择提供商' }]}
          >
            <Select options={PROVIDER_FORM_OPTIONS} />
          </Form.Item>

          <Form.Item
            name="apiKey"
            label="API Key"
            rules={[{ required: true, message: '请输入 API Key' }]}
          >
            <Input.Password placeholder="sk-..." autoComplete="off" />
          </Form.Item>

          <Form.Item
            name="baseUrl"
            label="Base URL"
            rules={[{ required: true, message: '请输入 Base URL' }]}
          >
            <Input placeholder="https://dashscope.aliyuncs.com/compatible-mode/v1" />
          </Form.Item>

          <Form.Item
            name="defaultModel"
            label="默认模型"
            rules={[{ required: true, message: '请输入默认模型' }]}
          >
            <Input placeholder="qwen-plus" />
          </Form.Item>

          <Form.Item name="temperature" label="Temperature（温度）">
            <Slider min={0} max={2} step={0.1} marks={{ 0: '0', 0.7: '0.7', 1: '1', 2: '2' }} />
          </Form.Item>

          <Form.Item name="maxTokens" label="Max Tokens（最大 Token 数）">
            <InputNumber min={1} max={32768} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={submitting} icon={<CheckOutlined />}>
                {editingConfig ? '更新' : '创建'}
              </Button>
              <Button onClick={() => setModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Divider style={{ borderColor: '#42454f', margin: '32px 0 24px' }} />

      {/* 诊断测试区域 */}
      <div style={{ maxWidth: 600 }}>
        <Title level={5} style={{ color: '#e8e8ec', marginBottom: 8 }}>
          <MedicineBoxOutlined style={{ marginRight: 8 }} />
          诊断测试
        </Title>
        <Text type="secondary" style={{ fontSize: 13, display: 'block', marginBottom: 16 }}>
          选择或输入模型名，向提供商发送测试请求以验证 API 配置是否正确
        </Text>
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <AutoComplete
            value={diagnoseModel}
            onChange={setDiagnoseModel}
            options={modelOptions}
            style={{ flex: 1 }}
            placeholder="选择或输入模型名，如 qwen-plus"
            filterOption={(input, option) =>
              (option?.value ?? '').toLowerCase().includes(input.toLowerCase())
            }
            allowClear
          />
          <Button type="primary" onClick={handleDiagnose} loading={diagnosing} icon={<MedicineBoxOutlined />}>
            诊断
          </Button>
        </div>
      </div>

      {/* 诊断结果展示 */}
      {diagnoseResult && (
        <Card
          size="small"
          style={{
            maxWidth: 600,
            marginTop: 8,
            background: '#353849',
            borderColor: '#42454f',
          }}
        >
          <div style={{ marginBottom: 16 }}>
            <Tag color={isDiagnoseSuccess ? 'green' : 'red'}>
              {isDiagnoseSuccess ? '成功' : '失败'}
            </Tag>
            {diagnoseResult.model && (
              <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>
                模型：{diagnoseResult.model}
              </Text>
            )}
          </div>

          {diagnoseResult.requestUrl && (
            <div style={{ marginBottom: 12 }}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 4, fontSize: 12 }}>
                请求 URL
              </Text>
              <div
                style={{
                  background: '#2a2c3a',
                  border: '1px solid #42454f',
                  borderRadius: 4,
                  padding: '8px 12px',
                  fontFamily: 'monospace',
                  fontSize: 13,
                  color: '#e8e8ec',
                  wordBreak: 'break-all',
                }}
              >
                {diagnoseResult.requestUrl}
              </div>
            </div>
          )}

          {!isDiagnoseSuccess && diagnoseResult.httpStatus !== undefined && (
            <div style={{ marginBottom: 12 }}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 4, fontSize: 12 }}>
                HTTP 状态码
              </Text>
              <Text style={{ fontFamily: 'monospace', color: '#eb35d0', fontSize: 14 }}>
                {diagnoseResult.httpStatus}
              </Text>
            </div>
          )}

          {!isDiagnoseSuccess && diagnoseResult.rawBody && (
            <div style={{ marginBottom: 12 }}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 4, fontSize: 12 }}>
                响应体
              </Text>
              <pre
                style={{
                  background: '#2a2c3a',
                  border: '1px solid #42454f',
                  borderRadius: 4,
                  padding: '8px 12px',
                  fontFamily: 'monospace',
                  fontSize: 12,
                  color: '#e8e8ec',
                  maxHeight: 300,
                  overflow: 'auto',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                  margin: 0,
                }}
              >
                {diagnoseResult.rawBody}
              </pre>
            </div>
          )}

          {isDiagnoseSuccess && diagnoseResult.response && (
            <div style={{ marginBottom: 12 }}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 4, fontSize: 12 }}>
                响应内容
              </Text>
              <div
                style={{
                  background: '#2a2c3a',
                  border: '1px solid #42454f',
                  borderRadius: 4,
                  padding: '8px 12px',
                  fontSize: 13,
                  color: '#e8e8ec',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  maxHeight: 300,
                  overflow: 'auto',
                }}
              >
                {diagnoseResult.response}
              </div>
            </div>
          )}

          {!isDiagnoseSuccess && diagnoseResult.message && (
            <div>
              <Text type="secondary" style={{ display: 'block', marginBottom: 4, fontSize: 12 }}>
                错误信息
              </Text>
              <Text style={{ color: '#eb35d0', fontSize: 13 }}>{diagnoseResult.message}</Text>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}

// ============ Tab 2: 模型列表 ============
function ModelsTab() {
  const [models, setModels] = useState<AiModel[]>([])
  // 初始化为 false，避免挂载瞬间被 loading 阻塞；实际加载由 useEffect 触发
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [provider] = useState('openai')

  const loadModels = useCallback(async () => {
    setLoading(true)
    try {
      // 设置 30 秒超时，避免后端调用 DashScope API 阻塞导致前端长时间 pending
      const response = await aiApi.get<AiModel[]>(`/ai/models`, {
        params: { provider },
        timeout: 30000,
      })
      // 校验返回数据为数组，避免非数组数据导致 Table 渲染异常
      setModels(Array.isArray(response.data) ? response.data : [])
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && (error as { code?: string }).code === 'ECONNABORTED') {
        message.error('加载模型列表超时（30秒），请稍后重试或检查后端配置')
      } else {
        showError(error, '加载模型列表失败')
      }
    } finally {
      setLoading(false)
    }
  }, [provider])

  useEffect(() => {
    loadModels()
  }, [loadModels])

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      // 设置 30 秒超时，避免后端强制刷新时阻塞
      const response = await aiApi.get<AiModel[]>(`/ai/models`, {
        params: { provider, refresh: true },
        timeout: 30000,
      })
      // 校验返回数据为数组
      setModels(Array.isArray(response.data) ? response.data : [])
      message.success('模型列表已刷新')
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && (error as { code?: string }).code === 'ECONNABORTED') {
        message.error('刷新模型列表超时（30秒），请稍后重试')
      } else {
        showError(error, '刷新模型列表失败')
      }
    } finally {
      setRefreshing(false)
    }
  }

  const handleSetDefault = async (id: number) => {
    try {
      await api.put(`/ai/models/${id}/default`)
      message.success('已设为默认模型')
      await loadModels()
    } catch (error) {
      showError(error, '设置默认模型失败')
    }
  }

  const columns = [
    {
      title: '模型 ID',
      dataIndex: 'modelId',
      key: 'modelId',
      render: (text: string) => <Text style={{ color: '#e8e8ec', fontFamily: 'monospace' }}>{text}</Text>,
    },
    {
      title: '名称',
      dataIndex: 'modelName',
      key: 'modelName',
      render: (text: string) => <Text style={{ color: '#e8e8ec' }}>{text || '-'}</Text>,
    },
    {
      title: '是否默认',
      dataIndex: 'isDefault',
      key: 'isDefault',
      width: 100,
      render: (isDefault: boolean) =>
        isDefault ? <Tag color="green">默认</Tag> : <Tag>否</Tag>,
    },
    {
      title: '获取时间',
      dataIndex: 'fetchedAt',
      key: 'fetchedAt',
      width: 160,
      render: (text: string) => <Text type="secondary" style={{ fontSize: 12 }}>{formatDate(text)}</Text>,
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_: unknown, record: AiModel) => (
        <Button
          type="primary"
          size="small"
          disabled={record.isDefault}
          onClick={() => handleSetDefault(record.id)}
        >
          设为默认
        </Button>
      ),
    },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Text type="secondary" style={{ fontSize: 13 }}>
          显示数据库缓存的模型列表，点击「获取模型列表」从提供商强制刷新
        </Text>
        <Button
          type="primary"
          icon={<ReloadOutlined />}
          onClick={handleRefresh}
          loading={refreshing}
        >
          获取模型列表
        </Button>
      </div>
      <Table
        rowKey="id"
        columns={columns as any}
        dataSource={models}
        loading={loading}
        pagination={{ pageSize: 20, showSizeChanger: false }}
        scroll={{ y: 400 }}
        size="middle"
        locale={{ emptyText: '暂无模型，点击右上角按钮获取' }}
      />
    </div>
  )
}

// ============ Tab 3: 提示词管理 ============
function PromptsTab() {
  const [templates, setTemplates] = useState<PromptTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<PromptTemplate | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [form] = Form.useForm<PromptTemplate>()

  const loadTemplates = useCallback(async () => {
    setLoading(true)
    try {
      const response = await aiApi.get<PromptTemplate[]>('/ai/prompts')
      setTemplates(response.data || [])
    } catch (error) {
      showError(error, '加载提示词模板失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTemplates()
  }, [loadTemplates])

  const handleCreate = () => {
    setEditingTemplate(null)
    form.resetFields()
    form.setFieldsValue({ type: 'polish', name: '', content: '', isEnabled: true })
    setModalVisible(true)
  }

  const handleEdit = (record: PromptTemplate) => {
    setEditingTemplate(record)
    form.setFieldsValue({
      type: record.type,
      name: record.name,
      content: record.content,
      isEnabled: record.isEnabled,
    })
    setModalVisible(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/ai/prompts/${id}`)
      message.success('删除成功')
      await loadTemplates()
    } catch (error) {
      showError(error, '删除失败')
    }
  }

  const handleToggleEnable = async (record: PromptTemplate, checked: boolean) => {
    // 后端 enable 接口为启用，禁用通过 update 实现
    try {
      if (checked) {
        await api.put(`/ai/prompts/${record.id}/enable`)
      } else {
        await api.put(`/ai/prompts/${record.id}`, {
          type: record.type,
          name: record.name,
          content: record.content,
          isEnabled: false,
        })
      }
      message.success(checked ? '已启用' : '已禁用')
      await loadTemplates()
    } catch (error) {
      showError(error, '操作失败')
    }
  }

  const handleSubmit = async (values: PromptTemplate) => {
    setSubmitting(true)
    try {
      const payload = {
        type: values.type,
        name: values.name,
        content: values.content,
        isEnabled: values.isEnabled ?? true,
      }
      if (editingTemplate) {
        await api.put(`/ai/prompts/${editingTemplate.id}`, payload)
        message.success('更新成功')
      } else {
        await aiApi.post('/ai/prompts', payload)
        message.success('创建成功')
      }
      setModalVisible(false)
      await loadTemplates()
    } catch (error) {
      showError(error, '保存失败')
    } finally {
      setSubmitting(false)
    }
  }

  const columns = [
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (type: string) => {
        const option = PROMPT_TYPE_OPTIONS.find((o) => o.value === type)
        return <Tag color="blue">{option?.label || type}</Tag>
      },
    },
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      width: 180,
      render: (text: string) => <Text style={{ color: '#e8e8ec', fontWeight: 500 }}>{text}</Text>,
    },
    {
      title: '内容预览',
      dataIndex: 'content',
      key: 'content',
      width: 300,
      render: (content: string) => (
        <Text
          type="secondary"
          style={{ fontSize: 13 }}
          ellipsis={{ tooltip: content }}
        >
          {content && content.length > 40 ? content.slice(0, 40) + '…' : content || '-'}
        </Text>
      ),
    },
    {
      title: '启用状态',
      dataIndex: 'isEnabled',
      key: 'isEnabled',
      width: 100,
      render: (isEnabled: boolean, record: PromptTemplate) => (
        <Switch
          checked={isEnabled}
          size="small"
          onChange={(checked) => handleToggleEnable(record, checked)}
        />
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_: unknown, record: PromptTemplate) => (
        <Space size="small">
          <Tooltip title="编辑">
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
              aria-label="编辑模板"
            />
          </Tooltip>
          <Popconfirm
            title="确认删除"
            description={`确定要删除「${record.name}」吗？`}
            onConfirm={() => handleDelete(record.id)}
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
                aria-label="删除模板"
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Text type="secondary" style={{ fontSize: 13 }}>
          管理各类 AI 功能的提示词模板
        </Text>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          新建模板
        </Button>
      </div>
      {/* 列表容器：限制最大高度并支持滚动，避免内容超出背景卡片范围 */}
      <style>{`
        .prompts-scroll-container::-webkit-scrollbar {
          width: 8px;
        }
        .prompts-scroll-container::-webkit-scrollbar-track {
          background: #2a2c3a;
          border-radius: 4px;
        }
        .prompts-scroll-container::-webkit-scrollbar-thumb {
          background: #42454f;
          border-radius: 4px;
        }
        .prompts-scroll-container::-webkit-scrollbar-thumb:hover {
          background: #525566;
        }
      `}</style>
      <div
        className="prompts-scroll-container"
        style={{
          maxHeight: 500,
          overflowY: 'auto',
          scrollbarWidth: 'thin',
          scrollbarColor: '#42454f #2a2c3a',
        }}
      >
        <Table
          rowKey="id"
          columns={columns as any}
          dataSource={templates}
          loading={loading}
          pagination={false}
          size="middle"
          locale={{ emptyText: '暂无模板，点击右上角按钮创建' }}
        />
      </div>

      <Modal
        title={editingTemplate ? '编辑模板' : '新建模板'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={640}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="type"
            label="类型"
            rules={[{ required: true, message: '请选择类型' }]}
          >
            <Select options={PROMPT_TYPE_OPTIONS} disabled={!!editingTemplate} />
          </Form.Item>
          <Form.Item
            name="name"
            label="名称"
            rules={[{ required: true, message: '请输入名称' }]}
          >
            <Input placeholder="模板名称，如：华丽润色模板" />
          </Form.Item>
          <Form.Item
            name="content"
            label="内容"
            rules={[{ required: true, message: '请输入模板内容' }]}
          >
            <TextArea rows={8} placeholder="提示词模板内容…" />
          </Form.Item>
          <Form.Item name="isEnabled" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={submitting}>
                {editingTemplate ? '更新' : '创建'}
              </Button>
              <Button onClick={() => setModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default AiConfigPage
