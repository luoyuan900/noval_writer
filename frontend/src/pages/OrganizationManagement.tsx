import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Card, Button, Modal, Form, Input, Select, message, Spin, Typography, Tag, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, TeamOutlined } from '@ant-design/icons'
import api from '../utils/api'
import { showError } from '../utils/error'
import { useWorldViewStore } from '../stores/worldViewStore'

const { Title, Paragraph, Text } = Typography
const { TextArea } = Input

const TYPE_COLORS: Record<string, string> = {
  '门派': 'purple',
  '公司': 'blue',
  '国家': 'gold',
  '组织': 'green',
  '其他': 'default',
}

interface Organization {
  id: number
  worldViewId: number
  name: string
  type: string
  details: string
}

function OrganizationManagement() {
  useParams()
  const organizations = useWorldViewStore((state) => state.organizations)
  const setOrganizations = useWorldViewStore((state) => state.setOrganizations)
  const currentWorldView = useWorldViewStore((state) => state.currentWorldView)

  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingOrganization, setEditingOrganization] = useState<Organization | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    if (currentWorldView) {
      loadOrganizations()
    }
  }, [currentWorldView])

  const loadOrganizations = async () => {
    if (!currentWorldView) return
    setLoading(true)
    try {
      const response = await api.get(`/organizations/world-view/${currentWorldView.id}`)
      setOrganizations(response.data)
    } catch (error) {
      showError(error, '加载组织失败')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingOrganization(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (organization: Organization) => {
    setEditingOrganization(organization)
    form.setFieldsValue({
      name: organization.name,
      type: organization.type,
      details: organization.details,
    })
    setModalVisible(true)
  }

  // 删除组织
  const handleDelete = async (organization: Organization) => {
    try {
      await api.delete(`/organizations/${organization.id}`)
      message.success('删除成功')
      loadOrganizations()
    } catch (error) {
      showError(error, '删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingOrganization) {
        await api.put(`/organizations/${editingOrganization.id}`, values)
        message.success('更新成功')
      } else {
        await api.post(`/organizations`, { ...values, worldViewId: currentWorldView?.id })
        message.success('创建成功')
      }
      setModalVisible(false)
      loadOrganizations()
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
        创建组织
      </Button>

      {organizations.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0', color: '#8c8c8c' }}>
          <TeamOutlined style={{ fontSize: 32, marginBottom: 8, display: 'block' }} />
          <Text type="secondary">暂无数据，点击上方按钮创建</Text>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {organizations.map((organization) => (
            <Card
              key={organization.id}
              hoverable
              actions={[
                <Button key="edit" type="text" icon={<EditOutlined aria-label="编辑" />} onClick={() => handleEdit(organization)} />,
                <Popconfirm
                  key="delete"
                  title="确认删除"
                  description={`确定要删除组织「${organization.name}」吗？此操作不可撤销。`}
                  onConfirm={() => handleDelete(organization)}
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
                <Title level={5} style={{ margin: 0 }}>{organization.name}</Title>
                {organization.type && (
                  <Tag color={TYPE_COLORS[organization.type] || 'default'}>{organization.type}</Tag>
                )}
              </div>
              {organization.details && (
                <Paragraph type="secondary" ellipsis={{ rows: 2 }}>{organization.details}</Paragraph>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        title={editingOrganization ? '编辑组织' : '创建组织'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit}>
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="请输入组织名称…" />
          </Form.Item>
          <Form.Item name="type" label="类型" rules={[{ required: true, message: '请选择类型' }]}>
            <Select placeholder="请选择类型…">
              <Select.Option value="门派">门派</Select.Option>
              <Select.Option value="公司">公司</Select.Option>
              <Select.Option value="国家">国家</Select.Option>
              <Select.Option value="组织">组织</Select.Option>
              <Select.Option value="其他">其他</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="details" label="详细信息">
            <TextArea rows={6} placeholder='请输入组织的详细信息，如地点、领导人、规模、势力范围等' />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              {editingOrganization ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default OrganizationManagement
