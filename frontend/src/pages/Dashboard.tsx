import { useEffect, useState } from 'react'
import { Layout, Button, Card, Row, Col, Typography, message, Modal, Form, Input, Select, Tag, Popconfirm } from 'antd'
import { BookOutlined, PlusOutlined, LogoutOutlined, SettingOutlined, DeleteOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { showError } from '../utils/error'
import { useAuthStore } from '../stores/authStore'
import { useNovelStore } from '../stores/novelStore'

const { Header, Content } = Layout
const { Title, Paragraph, Text } = Typography
const { TextArea } = Input

const GENRE_OPTIONS = [
  { value: '玄幻', label: '玄幻' },
  { value: '都市', label: '都市' },
  { value: '言情', label: '言情' },
  { value: '科幻', label: '科幻' },
  { value: '武侠', label: '武侠' },
  { value: '历史', label: '历史' },
  { value: '悬疑', label: '悬疑' },
  { value: '其他', label: '其他' },
]

const formatDate = (dateStr: string) => {
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(dateStr))
}

function Dashboard() {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const novels = useNovelStore((state) => state.novels)
  const setNovels = useNovelStore((state) => state.setNovels)

  const [createModalVisible, setCreateModalVisible] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => {
    loadNovels()
  }, [])

  const loadNovels = async () => {
    try {
      const response = await api.get('/novels')
      setNovels(response.data)
    } catch (error) {
      showError(error, '加载作品列表失败')
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const handleCreateNovel = () => {
    form.resetFields()
    setCreateModalVisible(true)
  }

  const handleCreateSubmit = async (values: { title: string; description?: string; genre?: string }) => {
    setSubmitting(true)
    try {
      const response = await api.post('/novels', {
        title: values.title,
        description: values.description || '',
        genre: values.genre || '其他',
      })
      message.success('创建成功')
      setCreateModalVisible(false)
      // 创建后直接进入作品详情页
      navigate(`/novel/${response.data.id}`)
    } catch (error) {
      showError(error, '创建作品失败')
    } finally {
      setSubmitting(false)
    }
  }

  const handleOpenNovel = (novelId: number) => {
    navigate(`/novel/${novelId}`)
  }

  // 删除作品
  const handleDeleteNovel = async (novelId: number) => {
    try {
      await api.delete(`/novels/${novelId}`)
      message.success('删除成功')
      loadNovels()
    } catch (error) {
      showError(error, '删除作品失败')
    }
  }

  return (
    <Layout className="page-layout">
      <Header
        className="page-header"
        style={{
          padding: '0 32px',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          height: 56,
          lineHeight: '56px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BookOutlined style={{ color: '#63938c', fontSize: 18 }} />
          <Text className="text-primary" style={{ fontSize: 16, fontWeight: 600, letterSpacing: '-0.01em' }}>
            AI 小说写作工具
          </Text>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Button
            type="text"
            icon={<SettingOutlined />}
            onClick={() => navigate('/ai-config')}
            size="small"
          >
            AI 配置
          </Button>
          <Text type="secondary" style={{ fontSize: 13 }}>{user?.username}</Text>
          <Button type="text" icon={<LogoutOutlined />} onClick={handleLogout} size="small">
            退出
          </Button>
        </div>
      </Header>
      <Content className="page-content" style={{ padding: '40px 24px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 32 }}>
          <div>
            <Title level={2} className="text-primary" style={{ margin: 0, fontWeight: 600, letterSpacing: '-0.02em' }}>
              我的作品
            </Title>
            <Text type="secondary" style={{ fontSize: 13 }}>
              选择一部作品开始创作，或创建新作品
            </Text>
          </div>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            size="large"
            onClick={handleCreateNovel}
            style={{ height: 40, paddingInline: 20, fontWeight: 500 }}
          >
            创建新作品
          </Button>
        </div>

        {novels.length === 0 ? (
          <div
            className="card-base"
            style={{
              textAlign: 'center',
              padding: '80px 0',
              border: '1px dashed #42454f',
            }}
          >
            <BookOutlined style={{ fontSize: 36, marginBottom: 12, display: 'block', color: '#6c6f7e' }} />
            <Text type="secondary" style={{ fontSize: 14 }}>
              暂无作品，点击右上角按钮创建第一部作品
            </Text>
          </div>
        ) : (
          <Row gutter={[20, 20]}>
            {novels.map((novel) => (
              <Col xs={24} sm={12} lg={8} key={novel.id}>
                <Card
                  hoverable
                  className="novel-card card-base"
                  tabIndex={0}
                  role="button"
                  onClick={() => handleOpenNovel(novel.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Space') {
                      e.preventDefault()
                      handleOpenNovel(novel.id)
                    }
                  }}
                  style={{ height: '100%', cursor: 'pointer' }}
                  styles={{ body: { padding: 24 } }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <Title level={4} className="text-primary" style={{ margin: 0, fontWeight: 600, letterSpacing: '-0.01em' }}>
                      {novel.title}
                    </Title>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={(e) => e.stopPropagation()}>
                      <Tag style={{ margin: 0 }}>{novel.genre}</Tag>
                      <Popconfirm
                        title="确认删除"
                        description={`确定要删除「${novel.title}」吗？此操作不可撤销。`}
                        onConfirm={() => handleDeleteNovel(novel.id)}
                        okText="删除"
                        cancelText="取消"
                        okButtonProps={{ danger: true }}
                        placement="leftTop"
                      >
                        <Button
                          type="text"
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                          aria-label={`删除作品「${novel.title}」`}
                        />
                      </Popconfirm>
                    </div>
                  </div>
                  <Paragraph
                    ellipsis={{ rows: 2 }}
                    type="secondary"
                    style={{ margin: '0 0 20px 0', minHeight: 44, fontSize: 13 }}
                  >
                    {novel.description || '暂无描述'}
                  </Paragraph>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    color: '#9ca0b0',
                    fontSize: 12,
                    borderTop: '1px solid #3a3d47',
                    paddingTop: 16,
                  }}>
                    <span>
                      <Text type="secondary" style={{ fontSize: 12 }}>字数 </Text>
                      <span className="text-primary" style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}>
                        {novel.totalWords || 0}
                      </span>
                    </span>
                    <span style={{ fontSize: 12 }}>{formatDate(novel.createdAt)}</span>
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </Content>
      <Modal
        title="创建新作品"
        open={createModalVisible}
        onCancel={() => setCreateModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleCreateSubmit} layout="vertical">
          <Form.Item
            name="title"
            label="标题"
            rules={[{ required: true, message: '请输入作品标题' }]}
          >
            <Input placeholder="作品标题，如《星辰变》…" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <TextArea rows={4} placeholder="作品描述（选填）…" />
          </Form.Item>
          <Form.Item name="genre" label="类型" initialValue="玄幻">
            <Select options={GENRE_OPTIONS} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={submitting} block>
              创建
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  )
}

export default Dashboard
