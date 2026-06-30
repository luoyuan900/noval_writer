import { useEffect, useState } from 'react'
import { Card, Button, Modal, Form, Input, Select, message, Spin, Typography, Tag, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, AppstoreOutlined } from '@ant-design/icons'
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

interface CustomCard {
  id: number
  worldViewId: number
  name: string
  type: string
  rarity: string
  attributes: string
  description: string
  effects: string
  imageUrl: string
  createdAt?: string
  updatedAt?: string
}

const RARITY_COLOR_MAP: Record<string, string> = {
  普通: 'default',
  稀有: 'blue',
  史诗: 'purple',
  传说: 'gold',
}

function CustomCardManagement({ currentWorldView }: { currentWorldView: WorldView | null }) {
  const customCards = useProtagonistStore((state) => state.customCards)
  const setCustomCards = useProtagonistStore((state) => state.setCustomCards)

  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingCard, setEditingCard] = useState<CustomCard | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    if (currentWorldView) {
      loadCustomCards()
    } else {
      setCustomCards([])
    }
  }, [currentWorldView])

  const loadCustomCards = async () => {
    if (!currentWorldView) return
    setLoading(true)
    try {
      const response = await api.get(`/custom-cards/world-view/${currentWorldView.id}`)
      setCustomCards(response.data)
    } catch (error) {
      showError(error, '加载自定义卡片失败')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    if (!currentWorldView) {
      message.warning('请先选择世界观')
      return
    }
    setEditingCard(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (card: CustomCard) => {
    setEditingCard(card)
    form.setFieldsValue({
      name: card.name,
      type: card.type,
      rarity: card.rarity,
      attributes: card.attributes,
      description: card.description,
      effects: card.effects,
      imageUrl: card.imageUrl,
    })
    setModalVisible(true)
  }

  // 删除自定义卡片
  const handleDelete = async (card: CustomCard) => {
    try {
      await api.delete(`/custom-cards/${card.id}`)
      message.success('删除成功')
      loadCustomCards()
    } catch (error) {
      showError(error, '删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    if (!currentWorldView) {
      message.warning('请先选择世界观')
      return
    }
    try {
      const data = {
        ...values,
        worldViewId: currentWorldView.id,
      }

      if (editingCard) {
        await api.put(`/custom-cards/${editingCard.id}`, data)
        message.success('更新成功')
      } else {
        await api.post(`/custom-cards`, data)
        message.success('创建成功')
      }
      setModalVisible(false)
      loadCustomCards()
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
        创建自定义卡片
      </Button>

      {customCards.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0', color: '#8c8c8c' }}>
          <AppstoreOutlined style={{ fontSize: 32, marginBottom: 8, display: 'block' }} />
          <Text type="secondary">暂无数据，点击上方按钮创建</Text>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {customCards.map((card) => (
            <Card
              key={card.id}
              hoverable
              actions={[
                <Button key="edit" type="text" icon={<EditOutlined aria-label="编辑" />} onClick={() => handleEdit(card)} />,
                <Popconfirm
                  key="delete"
                  title="确认删除"
                  description={`确定要删除自定义卡片「${card.name}」吗？此操作不可撤销。`}
                  onConfirm={() => handleDelete(card)}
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
                <Title level={5} style={{ margin: 0 }}>{card.name}</Title>
                {card.rarity && (
                  <Tag color={RARITY_COLOR_MAP[card.rarity] || 'default'}>{card.rarity}</Tag>
                )}
              </div>
              {card.type && (
                <Paragraph type="secondary" style={{ marginBottom: 4 }}>
                  类型: {card.type}
                </Paragraph>
              )}
              {card.description && (
                <Paragraph ellipsis={{ rows: 3 }} style={{ marginBottom: 0 }}>{card.description}</Paragraph>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        title={editingCard ? '编辑自定义卡片' : '创建自定义卡片'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit}>
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="请输入卡片名称…" />
          </Form.Item>
          <Form.Item name="type" label="类型">
            <Select allowClear placeholder="请选择类型…">
              <Select.Option value="技能树">技能树</Select.Option>
              <Select.Option value="人际关系">人际关系</Select.Option>
              <Select.Option value="任务日志">任务日志</Select.Option>
              <Select.Option value="成长记录">成长记录</Select.Option>
              <Select.Option value="自定义">自定义</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="rarity" label="稀有度">
            <Select allowClear placeholder="请选择稀有度…">
              <Select.Option value="普通">普通</Select.Option>
              <Select.Option value="稀有">稀有</Select.Option>
              <Select.Option value="史诗">史诗</Select.Option>
              <Select.Option value="传说">传说</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="attributes" label="属性(JSON)">
            <TextArea rows={4} placeholder='{"key": "value"}…' />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <TextArea rows={4} placeholder="请输入卡片描述…" />
          </Form.Item>
          <Form.Item name="effects" label="效果">
            <TextArea rows={4} placeholder="请输入卡片效果…" />
          </Form.Item>
          <Form.Item name="imageUrl" label="图片URL">
            <Input placeholder="https://… " />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              {editingCard ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default CustomCardManagement
