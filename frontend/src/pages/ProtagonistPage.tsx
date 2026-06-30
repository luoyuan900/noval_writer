import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Layout, Tabs, Button, Typography, Spin, Alert, Select, Space } from 'antd'
import { UserOutlined } from '@ant-design/icons'
import api from '../utils/api'
import ProtagonistManagement from './ProtagonistManagement'
import ItemManagement from './ItemManagement'
import CustomCardManagement from './CustomCardManagement'

const { Header, Content } = Layout
const { Title } = Typography

interface WorldView {
  id: number
  novelId: number
  name: string
  description: string
  createdAt: string
  updatedAt?: string
}

function ProtagonistPage() {
  const { novelId } = useParams()
  const navigate = useNavigate()

  const [worldViews, setWorldViews] = useState<WorldView[]>([])
  const [currentWorldView, setCurrentWorldView] = useState<WorldView | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!novelId) {
      return
    }
    setLoading(true)
    api
      .get<WorldView[]>(`/world-views/novel/${novelId}`)
      .then((res) => {
        const list = res.data || []
        setWorldViews(list)
        if (list.length > 0) {
          setCurrentWorldView(list[0])
        } else {
          setCurrentWorldView(null)
        }
      })
      .catch(() => {
        setWorldViews([])
        setCurrentWorldView(null)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [novelId])

  const handleWorldViewChange = (worldViewId: number) => {
    const next = worldViews.find((wv) => wv.id === worldViewId) || null
    setCurrentWorldView(next)
  }

  const tabItems = [
    {
      key: 'protagonist',
      label: '主角管理',
      children: <ProtagonistManagement currentWorldView={currentWorldView} />,
    },
    {
      key: 'items',
      label: '道具系统',
      children: <ItemManagement currentWorldView={currentWorldView} />,
    },
    {
      key: 'customCards',
      label: '自定义卡片',
      children: <CustomCardManagement currentWorldView={currentWorldView} />,
    },
  ]

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ background: '#353849', padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #42454f' }}>
        <Title level={4} style={{ margin: 0 }}>
          <UserOutlined /> 主角卡片
        </Title>
        <Button onClick={() => navigate(`/novel/${novelId}`)}>返回作品详情</Button>
      </Header>

      <Content style={{ padding: '24px', background: '#2e303f' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '48px' }}>
            <Spin tip="加载世界观中..." />
          </div>
        ) : worldViews.length === 0 ? (
          <Alert
            type="warning"
            showIcon
            message="尚未创建世界观"
            description="请先在作品页面创建世界观，再进行主角属性管理。"
            action={
              <Button type="primary" onClick={() => navigate('/dashboard')}>
                返回作品列表
              </Button>
            }
          />
        ) : (
          <div>
            <Space style={{ marginBottom: 16 }} size="middle">
              <span>当前世界观：</span>
              {worldViews.length === 1 ? (
                <Title level={5} style={{ margin: 0 }}>
                  {currentWorldView?.name}
                </Title>
              ) : (
                <Select
                  value={currentWorldView?.id}
                  onChange={handleWorldViewChange}
                  style={{ width: 240 }}
                  options={worldViews.map((wv) => ({ label: wv.name, value: wv.id }))}
                />
              )}
            </Space>

            {currentWorldView ? (
              <Tabs items={tabItems} />
            ) : (
              <Alert
                type="info"
                showIcon
                message="请选择世界观"
                description="请在上方选择一个世界观后进行管理。"
              />
            )}
          </div>
        )}
      </Content>
    </Layout>
  )
}

export default ProtagonistPage
