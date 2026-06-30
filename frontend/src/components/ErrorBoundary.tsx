import { Component, ErrorInfo, ReactNode } from 'react'
import { Button, Result } from 'antd'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error?: Error
}

/**
 * 全局错误边界：捕获子组件渲染期异常，避免整页白屏。
 * 捕获后展示 antd Result 500 页面，提供刷新按钮。
 */
class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // 可选：上报到日志服务
    console.error('ErrorBoundary caught:', error, errorInfo)
  }

  handleReload = (): void => {
    this.setState({ hasError: false, error: undefined })
    window.location.reload()
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <Result
          status="500"
          title="页面出错了"
          subTitle="抱歉，发生了意外错误。请尝试刷新页面。"
          extra={
            <Button type="primary" onClick={this.handleReload}>
              刷新页面
            </Button>
          }
        />
      )
    }
    return this.props.children
  }
}

export default ErrorBoundary
