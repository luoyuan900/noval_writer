import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import NovelDetail from './pages/NovelDetail'
import Editor from './pages/Editor'
import WorldViewPage from './pages/WorldViewPage'
import ProtagonistPage from './pages/ProtagonistPage'
import AiConfigPage from './pages/AiConfigPage'
import ErrorBoundary from './components/ErrorBoundary'
import { useAuthStore } from './stores/authStore'

function App() {
  const { isAuthenticated } = useAuthStore()

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          // 深色高级灰系 - 青灰绿主色 + 品红强调
          colorPrimary: '#63938c',          // 青灰绿 - 主色
          colorLink: '#63938c',
          colorBgLayout: '#2e303f',          // 深蓝灰 - 页面背景
          colorBgContainer: '#353849',       // 卡片背景（比页面稍亮）
          colorText: '#e8e8ec',              // 主文字（浅灰白）
          colorTextSecondary: '#9ca0b0',     // 次文字（中灰）
          colorBorder: '#42454f',            // 边框
          colorBorderSecondary: '#3a3d47',   // 次级边框
          fontFamily: '"Inter", "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif',
          borderRadius: 8,
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
          boxShadowSecondary: '0 4px 16px rgba(0, 0, 0, 0.4)',
        },
        components: {
          Card: {
            borderRadiusLG: 10,
            boxShadowTertiary: '0 1px 3px rgba(0, 0, 0, 0.2)',
            colorBgContainer: '#353849',
            colorBorderSecondary: '#42454f',
          },
          Button: {
            borderRadius: 8,
            controlHeight: 36,
          },
          Modal: {
            borderRadiusLG: 10,
            contentBg: '#353849',
            headerBg: '#353849',
          },
          Drawer: {
            borderRadiusLG: 0,
            colorBgElevated: '#353849',
          },
          Input: {
            borderRadius: 8,
            controlHeight: 38,
            colorBgContainer: '#2e303f',
          },
          Select: {
            borderRadius: 8,
            controlHeight: 38,
            colorBgContainer: '#2e303f',
            optionSelectedBg: '#3a3d47',
          },
          Tag: {
            borderRadiusSM: 4,
            defaultBg: '#3a3d47',
            defaultColor: '#9ca0b0',
          },
          Menu: {
            darkItemBg: '#2e303f',
            darkSubMenuItemBg: '#2e303f',
            darkItemSelectedBg: '#63938c',
          },
          Layout: {
            bodyBg: '#2e303f',
            headerBg: '#353849',
          },
        },
      }}
    >
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ErrorBoundary>
          <Routes>
            <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/dashboard" />} />
            <Route path="/register" element={!isAuthenticated ? <Register /> : <Navigate to="/dashboard" />} />
            <Route path="/dashboard" element={isAuthenticated ? <Dashboard /> : <Navigate to="/login" />} />
            <Route path="/novel/:novelId" element={isAuthenticated ? <NovelDetail /> : <Navigate to="/login" />} />
            <Route path="/editor/:novelId/:chapterId" element={isAuthenticated ? <Editor /> : <Navigate to="/login" />} />
            <Route path="/worldview/:novelId" element={isAuthenticated ? <WorldViewPage /> : <Navigate to="/login" />} />
            <Route path="/protagonist/:novelId" element={isAuthenticated ? <ProtagonistPage /> : <Navigate to="/login" />} />
            <Route path="/ai-config" element={isAuthenticated ? <AiConfigPage /> : <Navigate to="/login" />} />
            <Route path="/" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} />} />
          </Routes>
        </ErrorBoundary>
      </Router>
    </ConfigProvider>
  )
}

export default App
