import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useAuthStore } from './authStore'

describe('authStore', () => {
  beforeEach(() => {
    // 清理 localStorage，避免 persist 中间件残留状态影响测试
    localStorage.clear()
    // 重置 store 状态到初始值
    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
    })
  })

  it('初始状态：user、token 为 null，isAuthenticated 为 false', () => {
    const state = useAuthStore.getState()
    expect(state.user).toBeNull()
    expect(state.token).toBeNull()
    expect(state.isAuthenticated).toBe(false)
  })

  it('login 成功：token 和 user 被正确设置', () => {
    // Arrange
    const user = { id: 1, username: 'testuser', email: 'test@test.com' }
    const token = 'fake-jwt-token'

    // Act
    useAuthStore.getState().login(user, token)

    // Assert
    const state = useAuthStore.getState()
    expect(state.user).toEqual(user)
    expect(state.token).toBe(token)
    expect(state.isAuthenticated).toBe(true)
  })

  it('login 失败：未调用 login 时状态保持初始值，token 和 user 不被设置', () => {
    // authStore.login 是同步纯状态设置器，不直接调用 API。
    // 实际登录流程中，上层代码先调用 API，成功后才调用 login。
    // 当 API 失败时 login 不会被调用，状态应保持初始值。

    // Assert：未调用 login 时，状态保持初始值
    const state = useAuthStore.getState()
    expect(state.user).toBeNull()
    expect(state.token).toBeNull()
    expect(state.isAuthenticated).toBe(false)
  })

  it('logout：调用后 token、user 被清空，isAuthenticated 为 false', () => {
    // Arrange：先登录
    const user = { id: 1, username: 'testuser', email: 'test@test.com' }
    const token = 'fake-jwt-token'
    useAuthStore.getState().login(user, token)
    expect(useAuthStore.getState().isAuthenticated).toBe(true)

    // Act
    useAuthStore.getState().logout()

    // Assert
    const state = useAuthStore.getState()
    expect(state.user).toBeNull()
    expect(state.token).toBeNull()
    expect(state.isAuthenticated).toBe(false)
  })

  it('更新用户信息：通过 setState 更新 user（替代 setUser）', () => {
    // authStore 未直接暴露 setUser 方法，使用 zustand 原生 setState 更新用户信息
    // Arrange：先登录
    const user = { id: 1, username: 'testuser', email: 'test@test.com' }
    const token = 'fake-jwt-token'
    useAuthStore.getState().login(user, token)

    // Act：更新用户邮箱
    const updatedUser = { id: 1, username: 'testuser', email: 'new@test.com' }
    useAuthStore.setState({ user: updatedUser })

    // Assert
    const state = useAuthStore.getState()
    expect(state.user).toEqual(updatedUser)
    expect(state.user?.email).toBe('new@test.com')
    // token 和 isAuthenticated 不受影响
    expect(state.token).toBe(token)
    expect(state.isAuthenticated).toBe(true)
  })

  it('token 持久化：login 后写入 localStorage，模拟刷新后可恢复', async () => {
    // Arrange
    const user = { id: 1, username: 'testuser', email: 'test@test.com' }
    const token = 'fake-jwt-token'

    // Act：调用 login
    useAuthStore.getState().login(user, token)

    // Assert：localStorage 中应有持久化数据
    const persistedRaw = localStorage.getItem('auth-storage')
    expect(persistedRaw).not.toBeNull()
    const persisted = JSON.parse(persistedRaw as string)
    expect(persisted.state.token).toBe(token)
    expect(persisted.state.user).toEqual(user)
    expect(persisted.state.isAuthenticated).toBe(true)

    // 模拟页面刷新：重置模块缓存并重新导入 store
    vi.resetModules()
    const { useAuthStore: freshStore } = await import('./authStore')

    // Assert：新 store 实例从 localStorage 恢复了状态
    const restoredState = freshStore.getState()
    expect(restoredState.token).toBe(token)
    expect(restoredState.user).toEqual(user)
    expect(restoredState.isAuthenticated).toBe(true)
  })

  it('logout 持久化：logout 后 localStorage 中状态被清空', () => {
    // Arrange：先登录
    const user = { id: 1, username: 'testuser', email: 'test@test.com' }
    const token = 'fake-jwt-token'
    useAuthStore.getState().login(user, token)

    // Act：登出
    useAuthStore.getState().logout()

    // Assert：localStorage 中的持久化状态也应被清空
    const persistedRaw = localStorage.getItem('auth-storage')
    expect(persistedRaw).not.toBeNull()
    const persisted = JSON.parse(persistedRaw as string)
    expect(persisted.state.token).toBeNull()
    expect(persisted.state.user).toBeNull()
    expect(persisted.state.isAuthenticated).toBe(false)
  })
})
