import { useState } from 'react'
import { Form, Input, Button, Card, Typography, Alert } from 'antd'
import { UserOutlined, LockOutlined } from '@ant-design/icons'
import { useNavigate, Link } from 'react-router-dom'
import api from '../utils/api'
import { getErrorMessage } from '../utils/error'
import { useAuthStore } from '../stores/authStore'

const { Title, Text } = Typography

interface LoginForm {
  email: string
  password: string
}

function Login() {
  const navigate = useNavigate()
  const login = useAuthStore((state) => state.login)
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const onFinish = async (values: LoginForm) => {
    setLoading(true)
    setErrorMsg('')
    try {
      const response = await api.post('/auth/login', values)
      const { user, token } = response.data
      login(user, token)
      navigate('/dashboard')
    } catch (error) {
      setErrorMsg(getErrorMessage(error, '登录失败，请检查邮箱和密码'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #3a3a3c 0%, #2c2c2e 50%, #1c1c1e 100%)',
      }}
    >
      <Card
        style={{
          width: 400,
          boxShadow: '0 16px 48px rgba(0, 0, 0, 0.24), 0 4px 16px rgba(0, 0, 0, 0.12)',
          borderRadius: 8,
          border: 'none',
          background: '#353849',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={2} style={{ margin: 0, color: '#e8e8ec', fontWeight: 600, letterSpacing: '-0.02em' }}>
            AI 小说写作工具
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>登录开启你的创作之旅</Text>
        </div>

        {errorMsg && (
          <Alert
            type="error"
            message={errorMsg}
            showIcon
            style={{ marginBottom: 16 }}
            aria-live="polite"
          />
        )}

        <Form form={form} onFinish={onFinish} layout="vertical">
          <Form.Item
            name="email"
            label="邮箱"
            rules={[
              { required: true, message: '请输入邮箱' },
              { type: 'email', message: '请输入有效的邮箱' },
            ]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="邮箱…"
              size="large"
              type="email"
              autoComplete="email"
              inputMode="email"
              spellCheck={false}
            />
          </Form.Item>
          <Form.Item
            name="password"
            label="密码"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="密码…"
              size="large"
              autoComplete="current-password"
            />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" size="large" block loading={loading}>
              登录
            </Button>
          </Form.Item>
          <div style={{ textAlign: 'center' }}>
            <Text type="secondary">
              还没有账号？<Link to="/register">立即注册</Link>
            </Text>
          </div>
        </Form>
      </Card>
    </div>
  )
}

export default Login
