import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Button, Modal, Form, Input, Select, message, Spin, Tree, Typography, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, FileTextOutlined } from '@ant-design/icons'
import api from '../utils/api'
import { showError } from '../utils/error'
import { useWorldViewStore } from '../stores/worldViewStore'

const { Text } = Typography
const { TextArea } = Input

interface Outline {
  id: number
  novelId: number
  arcNumber: number
  arcTitle: string
  summary: string
  plotPoints: string
  parentId: number | null
}

function OutlineManagement() {
  const { novelId } = useParams()
  const outlines = useWorldViewStore((state) => state.outlines)
  const setOutlines = useWorldViewStore((state) => state.setOutlines)

  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingOutline, setEditingOutline] = useState<Outline | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    if (novelId) {
      loadOutlines()
    }
  }, [novelId])

  const loadOutlines = async () => {
    setLoading(true)
    try {
      const response = await api.get(`/outlines/novel/${novelId}`)
      setOutlines(response.data)
    } catch (error) {
      showError(error, '加载大纲失败')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingOutline(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (outline: Outline) => {
    setEditingOutline(outline)
    form.setFieldsValue({
      arcNumber: outline.arcNumber,
      arcTitle: outline.arcTitle,
      summary: outline.summary,
      plotPoints: outline.plotPoints,
      parentId: outline.parentId,
    })
    setModalVisible(true)
  }

  // 删除大纲
  const handleDelete = async (outline: Outline) => {
    try {
      await api.delete(`/outlines/${outline.id}`)
      message.success('删除成功')
      loadOutlines()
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

      if (editingOutline) {
        await api.put(`/outlines/${editingOutline.id}`, data)
        message.success('更新成功')
      } else {
        await api.post(`/outlines`, data)
        message.success('创建成功')
      }
      setModalVisible(false)
      loadOutlines()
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

  const renderTreeTitle = (outline: Outline) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span>{outline.arcTitle}</span>
      <Button
        type="text"
        size="small"
        icon={<EditOutlined aria-label="编辑" />}
        onClick={(e) => { e.stopPropagation(); handleEdit(outline) }}
      />
      <Popconfirm
        title="确认删除"
        description={`确定要删除大纲「${outline.arcTitle}」吗？此操作不可撤销。`}
        onConfirm={() => handleDelete(outline)}
        okText="删除"
        cancelText="取消"
        okButtonProps={{ danger: true }}
        placement="top"
      >
        <Button
          type="text"
          danger
          size="small"
          icon={<DeleteOutlined aria-label="删除" />}
          onClick={(e) => e.stopPropagation()}
        />
      </Popconfirm>
    </div>
  )

  const treeData = outlines
    .filter((o) => !o.parentId)
    .map((outline) => ({
      key: outline.id,
      title: renderTreeTitle(outline),
      children: outlines
        .filter((o) => o.parentId === outline.id)
        .map((child) => ({
          key: child.id,
          title: renderTreeTitle(child),
        })),
    }))

  return (
    <div>
      <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate} style={{ marginBottom: 16 }}>
        创建大纲节点
      </Button>

      {outlines.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0', color: '#9ca0b0' }}>
          <FileTextOutlined style={{ fontSize: 32, marginBottom: 8, display: 'block' }} />
          <Text type="secondary">暂无数据，点击上方按钮创建</Text>
        </div>
      ) : (
        <Tree treeData={treeData} defaultExpandAll />
      )}

      <Modal
        title={editingOutline ? '编辑大纲' : '创建大纲'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit}>
          <Form.Item name="arcNumber" label="卷号/章节号" rules={[{ required: true, message: '请输入编号' }]}>
            <Input type="number" placeholder="请输入卷号或章节号…" />
          </Form.Item>
          <Form.Item name="arcTitle" label="标题" rules={[{ required: true, message: '请输入标题' }]}>
            <Input placeholder="请输入大纲标题…" />
          </Form.Item>
          <Form.Item name="summary" label="摘要">
            <TextArea rows={4} placeholder="请输入大纲摘要…" />
          </Form.Item>
          <Form.Item name="plotPoints" label="剧情节点">
            <TextArea rows={6} placeholder='请输入剧情节点描述' />
          </Form.Item>
          <Form.Item name="parentId" label="父节点">
            <Select placeholder="留空表示根节点…" allowClear>
              {outlines
                .filter((o) => o.id !== editingOutline?.id)
                .map((o) => (
                  <Select.Option key={o.id} value={o.id}>
                    {o.arcTitle}（#{o.arcNumber}）
                  </Select.Option>
                ))}
            </Select>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              {editingOutline ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default OutlineManagement
