import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import MockAdapter from 'axios-mock-adapter'

// 必须在导入 api 之前 mock authStore，因为 api.ts 在模块加载时即注册拦截器
const mockLogout = vi.fn()
const mockAuthStoreState: { token: string | null; logout: () => void } = {
  token: null,
  logout: mockLogout,
}

vi.mock('../stores/authStore', () => ({
  useAuthStore: {
    getState: () => mockAuthStoreState,
  },
}))

// 动态导入 api，确保 mock 生效后再加载
const api = (await import('./api')).default

describe('api axios instance', () => {
  let mockAxios: MockAdapter

  beforeEach(() => {
    mockAxios = new MockAdapter(api)
    mockLogout.mockReset()
    mockAuthStoreState.token = null
  })

  afterEach(() => {
    mockAxios.restore()
  })

  it('请求拦截器：token 存在时添加 Authorization header', async () => {
    // Arrange
    mockAuthStoreState.token = 'fake-jwt-token'
    mockAxios.onGet('/test-auth').reply(200, { ok: true })

    // Act
    await api.get('/test-auth')

    // Assert：拦截器应将 token 写入 Authorization header
    expect(mockAxios.history.get).toHaveLength(1)
    const request = mockAxios.history.get[0]
    expect(request.headers).toBeDefined()
    expect(request.headers?.Authorization).toBe('Bearer fake-jwt-token')
  })

  it('请求拦截器：token 为 null 时不添加 Authorization header', async () => {
    // Arrange
    mockAuthStoreState.token = null
    mockAxios.onGet('/test-no-auth').reply(200, { ok: true })

    // Act
    await api.get('/test-no-auth')

    // Assert：无 token 时不应设置 Authorization
    expect(mockAxios.history.get).toHaveLength(1)
    const request = mockAxios.history.get[0]
    expect(request.headers?.Authorization).toBeUndefined()
  })

  it('响应拦截器：401 时调用 logout 并跳转到 /login', async () => {
    // Arrange
    mockAuthStoreState.token = 'expired-token'
    mockAxios.onGet('/protected').reply(401, { message: 'unauthorized' })

    // mock window.location.href 赋值（jsdom 中直接赋值会抛错，需要用 defineProperty）
    const originalLocation = window.location
    const hrefSetter = vi.fn()
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, set href(_v: string) { hrefSetter(_v) } },
    })

    try {
      // Act
      await expect(api.get('/protected')).rejects.toMatchObject({
        response: { status: 401 },
      })

      // Assert：401 应触发 logout
      expect(mockLogout).toHaveBeenCalledTimes(1)
      // Assert：401 应跳转到 /login
      expect(hrefSetter).toHaveBeenCalledWith('/login')
    } finally {
      // 恢复 window.location
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      })
    }
  })

  it('响应拦截器：非 401 错误不调用 logout', async () => {
    // Arrange
    mockAuthStoreState.token = 'valid-token'
    mockAxios.onGet('/server-error').reply(500, { message: 'server error' })

    // Act
    await expect(api.get('/server-error')).rejects.toMatchObject({
      response: { status: 500 },
    })

    // Assert：500 不应触发 logout
    expect(mockLogout).not.toHaveBeenCalled()
  })

  it('响应拦截器：成功响应不调用 logout', async () => {
    // Arrange
    mockAuthStoreState.token = 'valid-token'
    mockAxios.onGet('/success').reply(200, { data: 'ok' })

    // Act
    const response = await api.get('/success')

    // Assert
    expect(response.status).toBe(200)
    expect(mockLogout).not.toHaveBeenCalled()
  })
})
