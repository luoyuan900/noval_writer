import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Layout, Tabs, Button, Modal, Form, Input, message, Spin, Typography, Select, Space, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, BookOutlined } from '@ant-design/icons'
import api from '../utils/api'
import { showError } from '../utils/error'
import { useWorldViewStore } from '../stores/worldViewStore'
import CharacterManagement from './CharacterManagement'
import OrganizationManagement from './OrganizationManagement'
import SettingManagement from './SettingManagement'
import OutlineManagement from './OutlineManagement'

const { Header, Content } = Layout
const { Title, Paragraph } = Typography
const { TextArea } = Input

interface WorldView {
  id: number
  novelId: number
  name: string
  description: string
  createdAt: string
}

function WorldViewPage() {
  const { novelId } = useParams()
  const navigate = useNavigate()
  const worldViews = useWorldViewStore((state) => state.worldViews)
  const setWorldViews = useWorldViewStore((state) => state.setWorldViews)
  const currentWorldView = useWorldViewStore((state) => state.currentWorldView)
  const setCurrentWorldView = useWorldViewStore((state) => state.setCurrentWorldView)

  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingWorldView, setEditingWorldView] = useState<WorldView | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    if (novelId) {
      loadWorldViews()
    }
  }, [novelId])

  const loadWorldViews = async () => {
    setLoading(true)
    try {
      const response = await api.get(`/world-views/novel/${novelId}`)
      setWorldViews(response.data)
      if (response.data.length > 0) {
        setCurrentWorldView(response.data[0])
      }
    } catch (error) {
      showError(error, '加载世界观失败')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingWorldView(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (worldView: WorldView) => {
    setEditingWorldView(worldView)
    form.setFieldsValue({
      name: worldView.name,
      description: worldView.description,
    })
    setModalVisible(true)
  }

  // 删除世界观
  const handleDelete = async (worldView: WorldView) => {
    try {
      await api.delete(`/world-views/${worldView.id}`)
      message.success('删除成功')
      loadWorldViews()
    } catch (error) {
      showError(error, '删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      const data = {
        ...values,
        novelId: parseInt(novelId || '0'),
      }

      if (editingWorldView) {
        await api.put(`/world-views/${editingWorldView.id}`, data)
        message.success('更新成功')
      } else {
        await api.post(`/world-views`, data)
        message.success('创建成功')
      }
      setModalVisible(false)
      loadWorldViews()
    } catch (error) {
      showError(error, '操作失败')
    }
  }

  const handleSwitchWorldView = (id: number) => {
    const next = worldViews.find((wv) => wv.id === id)
    if (next) {
      setCurrentWorldView(next)
    }
  }

  if (loading) {
    return (
      <div className="page-layout" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <Spin size="large" />
      </div>
    )
  }

  const tabItems = [
    {
      key: 'characters',
      label: '人物卡片',
      children: <CharacterManagement />,
    },
    {
      key: 'organizations',
      label: '组织管理',
      children: <OrganizationManagement />,
    },
    {
      key: 'settings',
      label: '设定管理',
      children: <SettingManagement />,
    },
    {
      key: 'outline',
      label: '大纲管理',
      children: <OutlineManagement />,
    },
  ]

  return (
    <Layout className="page-layout">
      <Header className="page-header" style={{ justifyContent: 'space-between' }}>
        <Space size="middle" align="center">
          <Title level={4} style={{ margin: 0 }}>
            <BookOutlined /> 世界设定
          </Title>
          <Select
            value={currentWorldView?.id}
            onChange={handleSwitchWorldView}
            options={worldViews.map((wv) => ({ label: wv.name, value: wv.id }))}
            style={{ width: 200 }}
            placeholder="请选择世界观"
          />
          <Button
            icon={<EditOutlined />}
            onClick={() => currentWorldView && handleEdit(currentWorldView)}
            disabled={!currentWorldView}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认删除"
            description={`确定要删除「${currentWorldView?.name}」吗？此操作不可撤销。`}
            onConfirm={() => currentWorldView && handleDelete(currentWorldView)}
            okText="删除"
            cancelText="取消"
            okButtonProps={{ danger: true }}
          >
            <Button
              icon={<DeleteOutlined />}
              danger
              disabled={!currentWorldView}
            >
              删除
            </Button>
          </Popconfirm>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
            创建世界观
          </Button>
        </Space>
        <Button onClick={() => navigate(`/novel/${novelId}`)}>返回作品详情</Button>
      </Header>

      <Content className="page-content" style={{ padding: '24px' }}>
        {currentWorldView ? (
          <div>
            <Title level={4}>{currentWorldView.name}</Title>
            <Paragraph>{currentWorldView.description}</Paragraph>
            <Tabs items={tabItems} />
          </div>
        ) : (
          <Paragraph>请选择或创建一个世界观</Paragraph>
        )}
      </Content>

      <Modal
        title={editingWorldView ? '编辑世界观' : '创建世界观'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit}>
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="请输入世界观名称…" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <TextArea rows={4} placeholder="请输入世界观描述…" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              {editingWorldView ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  )
}

export default WorldViewPage
