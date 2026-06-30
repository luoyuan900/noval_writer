import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Card, Button, Modal, Form, Input, Select, message, Spin, Typography, Tag, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, SettingOutlined } from '@ant-design/icons'
import api from '../utils/api'
import { showError } from '../utils/error'
import { useWorldViewStore } from '../stores/worldViewStore'

const { Title, Paragraph, Text } = Typography
const { TextArea } = Input

const CATEGORY_COLORS: Record<string, string> = {
  '基础设定': 'blue',
  '规则设定': 'purple',
  '职业设定': 'gold',
  '自定义': 'default',
}

interface Setting {
  id: number
  worldViewId: number
  name: string
  category: string
  content: string
  sortOrder: number
}

function SettingManagement() {
  useParams()
  const settings = useWorldViewStore((state) => state.settings)
  const setSettings = useWorldViewStore((state) => state.setSettings)
  const currentWorldView = useWorldViewStore((state) => state.currentWorldView)

  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingSetting, setEditingSetting] = useState<Setting | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    if (currentWorldView) {
      loadSettings()
    }
  }, [currentWorldView])

  const loadSettings = async () => {
    if (!currentWorldView) return
    setLoading(true)
    try {
      const response = await api.get(`/settings/world-view/${currentWorldView.id}`)
      setSettings(response.data)
    } catch (error) {
      showError(error, '加载设定失败')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingSetting(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (setting: Setting) => {
    setEditingSetting(setting)
    form.setFieldsValue({
      name: setting.name,
      category: setting.category,
      content: setting.content,
      sortOrder: setting.sortOrder,
    })
    setModalVisible(true)
  }

  // 删除设定
  const handleDelete = async (setting: Setting) => {
    try {
      await api.delete(`/settings/${setting.id}`)
      message.success('删除成功')
      loadSettings()
    } catch (error) {
      showError(error, '删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingSetting) {
        await api.put(`/settings/${editingSetting.id}`, values)
        message.success('更新成功')
      } else {
        await api.post(`/settings`, { ...values, worldViewId: currentWorldView?.id })
        message.success('创建成功')
      }
      setModalVisible(false)
      loadSettings()
    } catch (error) {
      showError(error, '操作失败')
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '48px' }}>
        <Spin />
      </div>
    )
  }

  if (!currentWorldView) {
    return <Paragraph>请先选择世界观</Paragraph>
  }

  return (
    <div>
      <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate} style={{ marginBottom: 16 }}>
        创建设定
      </Button>

      {settings.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0', color: '#8c8c8c' }}>
          <SettingOutlined style={{ fontSize: 32, marginBottom: 8, display: 'block' }} />
          <Text type="secondary">暂无数据，点击上方按钮创建</Text>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {settings.map((setting) => (
            <Card
              key={setting.id}
              hoverable
              actions={[
                <Button key="edit" type="text" icon={<EditOutlined aria-label="编辑" />} onClick={() => handleEdit(setting)} />,
                <Popconfirm
                  key="delete"
                  title="确认删除"
                  description={`确定要删除设定「${setting.name}」吗？此操作不可撤销。`}
                  onConfirm={() => handleDelete(setting)}
                  okText="删除"
                  cancelText="取消"
                  okButtonProps={{ danger: true }}
                  placement="top"
                >
                  <Button type="text" danger icon={<DeleteOutlined aria-label="删除" />} />
                </Popconfirm>,
              ]}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Title level={5} style={{ margin: 0 }}>{setting.name}</Title>
                {setting.category && (
                  <Tag color={CATEGORY_COLORS[setting.category] || 'default'}>{setting.category}</Tag>
                )}
              </div>
              {setting.content && (
                <Paragraph type="secondary" ellipsis={{ rows: 2 }}>{setting.content}</Paragraph>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        title={editingSetting ? '编辑设定' : '创建设定'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit}>
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="请输入设定名称…" />
          </Form.Item>
          <Form.Item name="category" label="分类" rules={[{ required: true, message: '请选择分类' }]}>
            <Select placeholder="请选择分类…">
              <Select.Option value="基础设定">基础设定</Select.Option>
              <Select.Option value="规则设定">规则设定</Select.Option>
              <Select.Option value="职业设定">职业设定</Select.Option>
              <Select.Option value="自定义">自定义</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="content" label="内容">
            <TextArea rows={6} placeholder='请输入设定内容描述' />
          </Form.Item>
          <Form.Item name="sortOrder" label="排序">
            <Input type="number" placeholder="请输入排序序号…" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              {editingSetting ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default SettingManagement
