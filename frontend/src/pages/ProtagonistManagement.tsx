import { useEffect, useState } from 'react'
import { Card, Button, Modal, Form, Input, Select, message, Spin, Typography, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined } from '@ant-design/icons'
import api from '../utils/api'
import { showError } from '../utils/error'
import { useProtagonistStore } from '../stores/protagonistStore'

const { Title, Paragraph, Text } = Typography
const { TextArea } = Input

interface WorldView {
  id: number
  novelId: number
  name: string
  description: string
  createdAt: string
  updatedAt?: string
}

interface Protagonist {
  id: number
  worldViewId: number
  name: string
  gender: string
  age: string
  attributes: string
  background: string
  personality: string
  goals: string
  avatarUrl: string
  createdAt?: string
  updatedAt?: string
}

function ProtagonistManagement({ currentWorldView }: { currentWorldView: WorldView | null }) {
  const protagonists = useProtagonistStore((state) => state.protagonists)
  const setProtagonists = useProtagonistStore((state) => state.setProtagonists)
  const currentProtagonist = useProtagonistStore((state) => state.currentProtagonist)
  const setCurrentProtagonist = useProtagonistStore((state) => state.setCurrentProtagonist)

  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingProtagonist, setEditingProtagonist] = useState<Protagonist | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    if (currentWorldView?.id) {
      loadProtagonists()
    }
  }, [currentWorldView?.id])

  const loadProtagonists = async () => {
    if (!currentWorldView?.id) return
    setLoading(true)
    try {
      const response = await api.get(`/protagonists/world-view/${currentWorldView.id}`)
      setProtagonists(response.data)
      if (response.data.length > 0) {
        setCurrentProtagonist(response.data[0])
      }
    } catch (error) {
      showError(error, '加载主角失败')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingProtagonist(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (protagonist: Protagonist) => {
    setEditingProtagonist(protagonist)
    form.setFieldsValue({
      name: protagonist.name,
      gender: protagonist.gender,
      age: protagonist.age,
      attributes: protagonist.attributes,
      background: protagonist.background,
      personality: protagonist.personality,
      goals: protagonist.goals,
      avatarUrl: protagonist.avatarUrl,
    })
    setModalVisible(true)
  }

  // 删除主角
  const handleDelete = async (protagonist: Protagonist) => {
    try {
      await api.delete(`/protagonists/${protagonist.id}`)
      message.success('删除成功')
      loadProtagonists()
    } catch (error) {
      showError(error, '删除失败')
    }
  }

  const handleSelect = (protagonist: Protagonist) => {
    setCurrentProtagonist(protagonist)
  }

  const handleSubmit = async (values: any) => {
    if (!currentWorldView?.id) {
      message.error('请先选择世界观')
      return
    }
    try {
      const data = {
        ...values,
        worldViewId: currentWorldView.id,
      }

      if (editingProtagonist) {
        await api.put(`/protagonists/${editingProtagonist.id}`, data)
        message.success('更新成功')
      } else {
        await api.post(`/protagonists`, data)
        message.success('创建成功')
      }
      setModalVisible(false)
      loadProtagonists()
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

  return (
    <div>
      <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate} style={{ marginBottom: 16 }}>
        创建主角
      </Button>

      {protagonists.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0', color: '#8c8c8c' }}>
          <UserOutlined style={{ fontSize: 32, marginBottom: 8, display: 'block' }} />
          <Text type="secondary">暂无数据，点击上方按钮创建</Text>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {protagonists.map((protagonist) => (
            <Card
              key={protagonist.id}
              hoverable
              onClick={() => handleSelect(protagonist)}
              actions={[
                <Button key="edit" type="text" icon={<EditOutlined aria-label="编辑" />} onClick={(e) => { e.stopPropagation(); handleEdit(protagonist) }} />,
                <Popconfirm
                  key="delete"
                  title="确认删除"
                  description={`确定要删除主角「${protagonist.name}」吗？此操作不可撤销。`}
                  onConfirm={() => handleDelete(protagonist)}
                  okText="删除"
                  cancelText="取消"
                  okButtonProps={{ danger: true }}
                  placement="top"
                >
                  <Button type="text" danger icon={<DeleteOutlined aria-label="删除" />} onClick={(e) => e.stopPropagation()} />
                </Popconfirm>,
              ]}
              style={{
                border: currentProtagonist?.id === protagonist.id ? '2px solid #63938c' : 'none',
              }}
            >
              <Title level={5}>{protagonist.name}</Title>
              <Paragraph type="secondary">{protagonist.gender} / {protagonist.age}</Paragraph>
              {protagonist.background && (
                <Paragraph ellipsis={{ rows: 2 }}>{protagonist.background}</Paragraph>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        title={editingProtagonist ? '编辑主角' : '创建主角'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit}>
          <Form.Item name="name" label="姓名" rules={[{ required: true, message: '请输入姓名' }]}>
            <Input placeholder="请输入主角姓名…" />
          </Form.Item>
          <Form.Item name="gender" label="性别">
            <Select
              options={[
                { label: '男', value: '男' },
                { label: '女', value: '女' },
                { label: '其他', value: '其他' },
              ]}
              placeholder="请选择性别…"
            />
          </Form.Item>
          <Form.Item name="age" label="年龄">
            <Input placeholder="请输入年龄…" />
          </Form.Item>
          <Form.Item name="attributes" label="属性(JSON)">
            <TextArea rows={4} placeholder='{"种族": "人类", "职业": "剑士"}…' />
          </Form.Item>
          <Form.Item name="background" label="背景">
            <TextArea rows={4} placeholder="请输入角色背景…" />
          </Form.Item>
          <Form.Item name="personality" label="性格">
            <TextArea rows={4} placeholder="请输入角色性格…" />
          </Form.Item>
          <Form.Item name="goals" label="目标">
            <TextArea rows={4} placeholder="请输入角色目标…" />
          </Form.Item>
          <Form.Item name="avatarUrl" label="头像URL">
            <Input placeholder="请输入头像URL…" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              {editingProtagonist ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ProtagonistManagement
