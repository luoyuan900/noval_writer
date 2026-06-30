import { message } from 'antd'

/**
 * 从未知错误中提取可读消息。
 * 优先返回 axios 错误的 response.data.message；否则返回 fallback。
 */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'response' in error) {
    const resp = (error as { response?: { data?: { message?: string } } }).response
    if (resp?.data?.message) {
      return resp.data.message
    }
  }
  return fallback
}

/**
 * 显示错误消息（封装 antd message.error）。
 */
export function showError(error: unknown, fallback: string): void {
  message.error(getErrorMessage(error, fallback))
}
