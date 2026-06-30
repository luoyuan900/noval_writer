import { useEffect, useState, useCallback } from 'react'
import { Button, Card, Form, Input, InputNumber, Spin, Switch, Typography, message } from 'antd'
import { CheckOutlined, SettingOutlined } from '@ant-design/icons'
import { getAgentConfig, updateAgentConfig } from '../utils/api'
import { showError } from '../utils/error'

const { Text } = Typography

interface FormValues {
  maxParallel: number
  autoDistributeImprovements: boolean
  defaultModel: string
}

export default function AgentConfigForm() {
  const [form] = Form.useForm<FormValues>()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const loadConfig = useCallback(async () => {
    setLoading(true)
    try {
      const config = await getAgentConfig()
      form.setFieldsValue({
        maxParallel: config.maxParallel,
        autoDistributeImprovements: config.autoDistributeImprovements,
        defaultModel: config.defaultModel ?? '',
      })
    } catch (error) {
      showError(error, '加载 Agent 配置失败')
    } finally {
      setLoading(false)
    }
  }, [form])

  useEffect(() => {
    loadConfig()
  }, [loadConfig])

  const handleSubmit = async (values: FormValues) => {
    setSubmitting(true)
    try {
      await updateAgentConfig({
        maxParallel: values.maxParallel,
        autoDistributeImprovements: values.autoDistributeImprovements,
        defaultModel: values.defaultModel?.trim() || null,
      })
      message.success('Agent 配置已保存')
    } catch (error) {
      showError(error, '保存 Agent 配置失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card style={{ background: '#353849', borderColor: '#42454f' }} bodyStyle={{ padding: 16 }}>
      <div style={{ marginBottom: 16 }}>
        <Text strong style={{ color: '#e8e8ec', fontSize: 15 }}>
          <SettingOutlined style={{ marginRight: 8 }} />
          Agent 工作流配置
        </Text>
      </div>

      <Spin spinning={loading}>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{
            maxParallel: 3,
            autoDistributeImprovements: true,
            defaultModel: '',
          }}
          style={{ maxWidth: 600 }}
        >
          <Form.Item
            name="maxParallel"
            label="并行章节数"
            rules={[{ required: true, message: '请输入并行章节数' }]}
          >
            <InputNumber min={1} max={10} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            name="autoDistributeImprovements"
            label="自动分发改进项到章节"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Form.Item
            name="defaultModel"
            label="默认模型（可选，留空使用全局默认）"
          >
            <Input placeholder="如 qwen-plus，留空使用全局默认模型" />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting}
              icon={<CheckOutlined />}
            >
              保存
            </Button>
          </Form.Item>
        </Form>
      </Spin>
    </Card>
  )
}
