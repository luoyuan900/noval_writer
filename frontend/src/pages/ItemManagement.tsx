import { useEffect, useState } from 'react'
import { Card, Button, Modal, Form, Input, Select, message, Spin, Typography, Tag, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, GiftOutlined } from '@ant-design/icons'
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

interface Item {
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

function ItemManagement({ currentWorldView }: { currentWorldView: WorldView | null }) {
  const items = useProtagonistStore((state) => state.items)
  const setItems = useProtagonistStore((state) => state.setItems)

  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    if (currentWorldView) {
      loadItems()
    } else {
      setItems([])
    }
  }, [currentWorldView])

  const loadItems = async () => {
    if (!currentWorldView) return
    setLoading(true)
    try {
      const response = await api.get(`/items/world-view/${currentWorldView.id}`)
      setItems(response.data)
    } catch (error) {
      showError(error, '加载道具失败')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    if (!currentWorldView) {
      message.warning('请先选择世界观')
      return
    }
    setEditingItem(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (item: Item) => {
    setEditingItem(item)
    form.setFieldsValue({
      name: item.name,
      type: item.type,
      rarity: item.rarity,
      attributes: item.attributes,
      description: item.description,
      effects: item.effects,
      imageUrl: item.imageUrl,
    })
    setModalVisible(true)
  }

  // 删除道具
  const handleDelete = async (item: Item) => {
    try {
      await api.delete(`/items/${item.id}`)
      message.success('删除成功')
      loadItems()
    } catch (error) {
      showError(error, '删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      const data = {
        ...values,
        worldViewId: currentWorldView?.id,
      }

      if (editingItem) {
        await api.put(`/items/${editingItem.id}`, data)
        message.success('更新成功')
      } else {
        await api.post(`/items`, data)
        message.success('创建成功')
      }
      setModalVisible(false)
      loadItems()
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

  const rarityColors: Record<string, string> = {
    '普通': 'default',
    '稀有': 'blue',
    '史诗': 'purple',
    '传说': 'gold',
  }

  return (
    <div>
      <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate} style={{ marginBottom: 16 }}>
        创建道具
      </Button>

      {items.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0', color: '#8c8c8c' }}>
          <GiftOutlined style={{ fontSize: 32, marginBottom: 8, display: 'block' }} />
          <Text type="secondary">暂无数据，点击上方按钮创建</Text>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {items.map((item) => (
            <Card
              key={item.id}
              hoverable
              actions={[
                <Button key="edit" type="text" icon={<EditOutlined aria-label="编辑" />} onClick={() => handleEdit(item)} />,
                <Popconfirm
                  key="delete"
                  title="确认删除"
                  description={`确定要删除道具「${item.name}」吗？此操作不可撤销。`}
                  onConfirm={() => handleDelete(item)}
                  okText="删除"
                  cancelText="取消"
                  okButtonProps={{ danger: true }}
                  placement="top"
                >
                  <Button type="text" danger icon={<DeleteOutlined aria-label="删除" />} />
                </Popconfirm>,
              ]}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Title level={5} style={{ margin: 0 }}>{item.name}</Title>
                {item.rarity && (
                  <Tag color={rarityColors[item.rarity] || 'default'}>{item.rarity}</Tag>
                )}
              </div>
              {item.type && (
                <Paragraph type="secondary" style={{ marginBottom: 4 }}>
                  类型: {item.type}
                </Paragraph>
              )}
              {item.description && (
                <Paragraph
                  type="secondary"
                  ellipsis={{ rows: 2 }}
                  style={{ marginBottom: 0 }}
                >
                  {item.description}
                </Paragraph>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        title={editingItem ? '编辑道具' : '创建道具'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="请输入道具名称…" />
          </Form.Item>
          <Form.Item name="type" label="类型">
            <Select allowClear placeholder="请选择类型…">
              <Select.Option value="武器">武器</Select.Option>
              <Select.Option value="防具">防具</Select.Option>
              <Select.Option value="消耗品">消耗品</Select.Option>
              <Select.Option value="材料">材料</Select.Option>
              <Select.Option value="其他">其他</Select.Option>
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
            <TextArea rows={4} placeholder='{"攻击力": 50, "耐久度": 100}…' />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <TextArea rows={3} placeholder="请输入道具描述…" />
          </Form.Item>
          <Form.Item name="effects" label="效果">
            <TextArea rows={3} placeholder="请输入道具效果…" />
          </Form.Item>
          <Form.Item name="imageUrl" label="图片URL">
            <Input placeholder="https://… " />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              {editingItem ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ItemManagement
