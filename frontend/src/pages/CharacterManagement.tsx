import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Card, Button, Modal, Form, Input, Select, message, Spin, Typography, Tag, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined, ThunderboltOutlined } from '@ant-design/icons'
import api, { aiApi } from '../utils/api'
import { showError } from '../utils/error'
import { useWorldViewStore } from '../stores/worldViewStore'

const { Title, Paragraph, Text } = Typography
const { TextArea } = Input

const ROLE_COLORS: Record<string, string> = {
  '主角': 'gold',
  '配角': 'blue',
  '反派': 'red',
  '路人': 'default',
}

interface Character {
  id: number
  worldViewId: number
  name: string
  role: string
  attributes: string
  biography: string
  avatarUrl: string
}

function CharacterManagement() {
  useParams()
  const characters = useWorldViewStore((state) => state.characters)
  const setCharacters = useWorldViewStore((state) => state.setCharacters)
  const currentWorldView = useWorldViewStore((state) => state.currentWorldView)

  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null)
  const [organizing, setOrganizing] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => {
    if (currentWorldView) {
      loadCharacters()
    }
  }, [currentWorldView])

  const loadCharacters = async () => {
    if (!currentWorldView) return
    setLoading(true)
    try {
      const response = await api.get(`/characters/world-view/${currentWorldView.id}`)
      setCharacters(response.data)
    } catch (error) {
      showError(error, '加载角色失败')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingCharacter(null)
    form.resetFields()
    setModalVisible(true)
  }

  // AI 整理：将所有人物信息发给 AI，优化描述、消除重复与冲突，并批量更新
  const handleOrganize = async () => {
    if (characters.length === 0) {
      message.warning('暂无角色可整理')
      return
    }
    setOrganizing(true)
    try {
      // 组装发给 AI 的角色信息（精简字段，避免传输冗余）
      const payload = characters.map((c) => ({
        id: c.id,
        name: c.name,
        role: c.role || '',
        attributes: c.attributes || '{}',
        biography: c.biography || '',
      }))
      const resp = await aiApi.post('/ai/characters/organize', {
        characters: JSON.stringify(payload),
      })
      const raw = resp.data?.result
      if (!raw) {
        message.error('AI 未返回有效结果')
        return
      }
      // 解析 AI 返回的 JSON 数组
      let optimized: any[] = []
      try {
        optimized = typeof raw === 'string' ? JSON.parse(raw) : raw
      } catch {
        message.error('AI 返回结果解析失败')
        return
      }
      if (!Array.isArray(optimized) || optimized.length === 0) {
        message.error('AI 返回结果为空')
        return
      }
      // 按 name 匹配回写
      let updatedCount = 0
      await Promise.all(
        optimized.map((item) => {
          const target = characters.find((c) => c.name === item.name)
          if (!target) return Promise.resolve()
          const attributesJson =
            item.attributes && typeof item.attributes === 'object'
              ? JSON.stringify(item.attributes)
              : item.attributes && typeof item.attributes === 'string'
              ? item.attributes
              : target.attributes
          return api
            .put(`/characters/${target.id}`, {
              ...target,
              biography: item.biography || target.biography,
              attributes: attributesJson || target.attributes,
            })
            .then(() => {
              updatedCount++
            })
        })
      )
      message.success(`已整理 ${updatedCount} 个角色信息`)
      await loadCharacters()
    } catch (error) {
      showError(error, 'AI 整理失败')
    } finally {
      setOrganizing(false)
    }
  }

  const handleEdit = (character: Character) => {
    setEditingCharacter(character)
    form.setFieldsValue({
      name: character.name,
      role: character.role,
      attributes: character.attributes,
      biography: character.biography,
      avatarUrl: character.avatarUrl,
    })
    setModalVisible(true)
  }

  // 删除角色
  const handleDelete = async (character: Character) => {
    try {
      await api.delete(`/characters/${character.id}`)
      message.success('删除成功')
      loadCharacters()
    } catch (error) {
      showError(error, '删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingCharacter) {
        await api.put(`/characters/${editingCharacter.id}`, values)
        message.success('更新成功')
      } else {
        await api.post(`/characters`, { ...values, worldViewId: currentWorldView?.id })
        message.success('创建成功')
      }
      setModalVisible(false)
      loadCharacters()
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
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          创建角色
        </Button>
        <Button
          icon={<ThunderboltOutlined />}
          onClick={handleOrganize}
          loading={organizing}
          disabled={characters.length === 0}
        >
          AI 整理
        </Button>
      </div>

      {characters.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0', color: '#9ca0b0' }}>
          <UserOutlined style={{ fontSize: 32, marginBottom: 8, display: 'block' }} />
          <Text type="secondary">暂无数据，点击上方按钮创建</Text>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {characters.map((character) => (
            <Card
              key={character.id}
              hoverable
              actions={[
                <Button key="edit" type="text" icon={<EditOutlined aria-label="编辑" />} onClick={() => handleEdit(character)} />,
                <Popconfirm
                  key="delete"
                  title="确认删除"
                  description={`确定要删除角色「${character.name}」吗？此操作不可撤销。`}
                  onConfirm={() => handleDelete(character)}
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
                <Title level={5} style={{ margin: 0 }}>{character.name}</Title>
                {character.role && (
                  <Tag color={ROLE_COLORS[character.role] || 'default'}>{character.role}</Tag>
                )}
              </div>
              <Paragraph ellipsis={{ rows: 2 }}>{character.biography}</Paragraph>
            </Card>
          ))}
        </div>
      )}

      <Modal
        title={editingCharacter ? '编辑角色' : '创建角色'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit}>
          <Form.Item name="name" label="姓名" rules={[{ required: true, message: '请输入姓名' }]}>
            <Input placeholder="请输入角色姓名…" />
          </Form.Item>
          <Form.Item name="role" label="角色类型" rules={[{ required: true, message: '请选择角色类型' }]}>
            <Select placeholder="请选择角色类型…">
              <Select.Option value="主角">主角</Select.Option>
              <Select.Option value="配角">配角</Select.Option>
              <Select.Option value="反派">反派</Select.Option>
              <Select.Option value="路人">路人</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="attributes" label="属性(JSON)">
            <TextArea rows={4} placeholder='{"age": 20, "gender": "男"}…' />
          </Form.Item>
          <Form.Item name="biography" label="人物小传">
            <TextArea rows={6} placeholder="请输入角色人物小传…" />
          </Form.Item>
          <Form.Item name="avatarUrl" label="头像URL">
            <Input placeholder="请输入头像URL…" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              {editingCharacter ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default CharacterManagement
