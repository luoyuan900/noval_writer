import { useState } from 'react'
import { Modal, Button, Typography, Tag, Empty, Tooltip, Divider } from 'antd'
import {
  ThunderboltOutlined,
  StarFilled,
  FileTextOutlined,
  UserOutlined,
  SettingOutlined,
  PlusOutlined,
  CheckOutlined,
  PushpinOutlined,
  PushpinFilled,
} from '@ant-design/icons'

const { Text, Paragraph } = Typography

interface AnalysisCharacter {
  name?: string
  description?: string
  traits?: string
}

interface AnalysisSetting {
  name?: string
  description?: string
}

interface AnalysisImprovement {
  level?: string
  title?: string
  detail?: string
}

interface AnalysisResult {
  chapterSummary?: string
  outline?: string
  characters?: AnalysisCharacter[]
  settings?: AnalysisSetting[]
  improvements?: AnalysisImprovement[]
  crossChapterImprovements?: AnalysisImprovement[]
}

interface AIAnalysisModalProps {
  open: boolean
  loading: boolean
  result: AnalysisResult | null
  onClose: () => void
  hasOutline: boolean
  onAddOutline: (outlineText: string) => void
  onAddCharacter: (char: { name: string; description: string; traits: string }) => void
  onAddSetting: (setting: { name: string; description: string }) => void
  onPinImprovement?: (improvement: { level: string; title: string; detail: string; source?: 'improvement' | 'cross-chapter'; index?: number }) => void
}

/**
 * AI 章节分析弹窗：
 * - loading 分支：半透明全屏 Modal，多层旋转光环 + 中心粒子 + shimmer 进度条 + 渐变文字
 * - result 分支：1100px 居中弹窗，两栏并排布局（左：章节评价/大纲，右：角色/设定）
 */
function AIAnalysisModal({
  open,
  loading,
  result,
  onClose,
  hasOutline,
  onAddOutline,
  onAddCharacter,
  onAddSetting,
  onPinImprovement,
}: AIAnalysisModalProps) {
  // 记录已添加的角色/设定，用于按钮成功反馈
  const [addedCharacters, setAddedCharacters] = useState<Set<number>>(new Set())
  const [addedSettings, setAddedSettings] = useState<Set<number>>(new Set())
  const [outlineAdded, setOutlineAdded] = useState(false)

  // 处理添加角色：调用回调并标记已添加
  const handleAddChar = (char: AnalysisCharacter, idx: number) => {
    onAddCharacter({
      name: char.name || '',
      description: char.description || '',
      traits: char.traits || '',
    })
    setAddedCharacters((prev) => new Set(prev).add(idx))
  }

  const handleAddSetting = (setting: AnalysisSetting, idx: number) => {
    onAddSetting({
      name: setting.name || '',
      description: setting.description || '',
    })
    setAddedSettings((prev) => new Set(prev).add(idx))
  }

  const handleAddOutline = () => {
    if (result?.outline) {
      onAddOutline(result.outline)
      setOutlineAdded(true)
    }
  }

  // 关闭时重置已添加状态
  const handleClose = () => {
    setAddedCharacters(new Set())
    setAddedSettings(new Set())
    setOutlineAdded(false)
    onClose()
  }

  // loading 分支：炫酷全屏加载界面
  const renderLoading = () => (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        background: 'radial-gradient(circle at center, rgba(40,42,60,0.6) 0%, rgba(20,22,35,0.85) 100%)',
      }}
    >
      {/* 多层旋转光环 */}
      <div style={{ position: 'relative', width: 280, height: 280, marginBottom: 48 }}>
        {/* 外层光环：conic-gradient + 顺时针旋转 */}
        <div
          className="ai-ring ai-ring-1"
          style={{
            inset: 0,
            background:
              'conic-gradient(from 0deg, transparent 0deg, rgba(99,147,140,0.7) 90deg, transparent 180deg, rgba(99,147,140,0.4) 270deg, transparent 360deg)',
            mask: 'radial-gradient(circle, transparent 56%, black 58%, black 100%)',
            WebkitMask: 'radial-gradient(circle, transparent 56%, black 58%, black 100%)',
          }}
        />
        {/* 中层光环：逆时针旋转 */}
        <div
          className="ai-ring ai-ring-2"
          style={{
            inset: 30,
            background:
              'conic-gradient(from 45deg, transparent 0deg, rgba(235,53,208,0.7) 100deg, transparent 200deg, rgba(235,53,208,0.5) 300deg, transparent 360deg)',
            mask: 'radial-gradient(circle, transparent 54%, black 56%, black 100%)',
            WebkitMask: 'radial-gradient(circle, transparent 54%, black 56%, black 100%)',
          }}
        />
        {/* 内层光环：顺时针慢转 */}
        <div
          className="ai-ring ai-ring-3"
          style={{
            inset: 60,
            background:
              'conic-gradient(from 90deg, transparent 0deg, rgba(247,208,70,0.6) 80deg, transparent 160deg, rgba(247,208,70,0.4) 240deg, transparent 360deg)',
            mask: 'radial-gradient(circle, transparent 50%, black 52%, black 100%)',
            WebkitMask: 'radial-gradient(circle, transparent 50%, black 52%, black 100%)',
          }}
        />

        {/* 中心核心：脉动光球 */}
        <div
          className="ai-core"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: 60,
            height: 60,
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(99,147,140,0.9) 0%, rgba(235,53,208,0.6) 60%, transparent 100%)',
            boxShadow: '0 0 40px rgba(99,147,140,0.6), 0 0 80px rgba(235,53,208,0.4)',
          }}
        />

        {/* 环绕粒子（内圈 3 个） */}
        {[0, 120, 240].map((deg) => (
          <div
            key={`p-${deg}`}
            className="ai-particle"
            style={{
              top: '50%',
              left: '50%',
              width: 8,
              height: 8,
              background: '#63938c',
              boxShadow: '0 0 12px #63938c',
              animation: `aiOrbit 3s linear infinite`,
              animationDelay: `${-(deg / 360) * 3}s`,
            }}
          />
        ))}
        {/* 环绕粒子（外圈 4 个，反向） */}
        {[0, 90, 180, 270].map((deg) => (
          <div
            key={`p2-${deg}`}
            className="ai-particle"
            style={{
              top: '50%',
              left: '50%',
              width: 6,
              height: 6,
              background: '#eb35d0',
              boxShadow: '0 0 10px #eb35d0',
              animation: `aiOrbitReverse 5s linear infinite`,
              animationDelay: `${-(deg / 360) * 5}s`,
            }}
          />
        ))}
      </div>

      {/* 渐变文字提示 */}
      <div
        className="ai-gradient-text"
        style={{
          fontSize: 24,
          fontWeight: 600,
          marginBottom: 32,
          letterSpacing: 2,
        }}
      >
        正在分析章节内容…
      </div>

      {/* 进度条（不确定进度，shimmer 流光） */}
      <div
        style={{
          width: 320,
          height: 6,
          background: 'rgba(255,255,255,0.08)',
          borderRadius: 999,
          overflow: 'hidden',
        }}
      >
        <div
          className="ai-progress-bar"
          style={{ width: '100%', height: '100%', borderRadius: 999 }}
        />
      </div>

      <Text style={{ color: '#9ca0b0', marginTop: 16, fontSize: 13 }}>
        AI 正在提取角色、设定与大纲，请稍候
      </Text>
    </div>
  )

  // result 分支：游戏化双栏结算页
  const renderResult = () => {
    if (!result) return null
    const characters = Array.isArray(result.characters) ? result.characters : []
    const settings = Array.isArray(result.settings) ? result.settings : []
    const improvements = Array.isArray(result.improvements) ? result.improvements : []
    const crossChapterImprovements = Array.isArray(result.crossChapterImprovements) ? result.crossChapterImprovements : []
    const showOutlineButton = !!result.outline && !hasOutline && !outlineAdded

    // 空结果兜底
    const isEmpty =
      !result.chapterSummary &&
      characters.length === 0 &&
      settings.length === 0 &&
      !result.outline &&
      improvements.length === 0 &&
      crossChapterImprovements.length === 0

    return (
      <div className="ai-result-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* 两栏并排布局 */}
        <div style={{ display: 'flex', gap: 16, alignItems: 'stretch' }}>
          {/* 左栏（区块一）：章节评价 + 章节大纲 */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
            {/* 章节评价卡片 */}
            {result.chapterSummary && (
              <div
                style={{
                  background: 'rgba(58, 61, 79, 0.6)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 8,
                  padding: 16,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <StarFilled style={{ color: '#f7d046', fontSize: 16 }} />
                  <Text strong style={{ color: '#e8e8ec', fontSize: 15 }}>
                    章节评价
                  </Text>
                </div>
                <Text style={{ color: '#c0c4d4', whiteSpace: 'pre-wrap', fontSize: 13, lineHeight: 1.7 }}>
                  {result.chapterSummary}
                </Text>
              </div>
            )}

            {/* 章节大纲卡片 */}
            {result.outline && (
              <div
                style={{
                  background: 'rgba(58, 61, 79, 0.6)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 8,
                  padding: 16,
                  flex: 1,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 10,
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileTextOutlined style={{ color: '#63938c', fontSize: 16 }} />
                    <Text strong style={{ color: '#e8e8ec', fontSize: 15 }}>
                      章节大纲
                    </Text>
                  </div>
                  {showOutlineButton && (
                    <Button
                      size="small"
                      type="primary"
                      ghost
                      icon={<PlusOutlined />}
                      onClick={handleAddOutline}
                    >
                      一键添加大纲
                    </Button>
                  )}
                  {outlineAdded && (
                    <Tag color="success" style={{ margin: 0 }}>
                      <CheckOutlined /> 已添加
                    </Tag>
                  )}
                </div>
                <Text style={{ color: '#c0c4d4', whiteSpace: 'pre-wrap', fontSize: 13, lineHeight: 1.7 }}>
                  {result.outline}
                </Text>
              </div>
            )}
          </div>

          {/* 右栏（区块二）：登场角色 + 场景设定 */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
            {/* 登场角色卡片 */}
            <div
              style={{
                background: 'rgba(58, 61, 79, 0.6)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 8,
                padding: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <UserOutlined style={{ color: '#eb35d0', fontSize: 16 }} />
                <Text strong style={{ color: '#e8e8ec', fontSize: 15 }}>
                  登场角色
                </Text>
                {characters.length > 0 && (
                  <Tag style={{ margin: 0, background: 'rgba(235,53,208,0.15)', color: '#eb35d0', border: 'none' }}>
                    {characters.length}
                  </Tag>
                )}
              </div>
              {characters.length === 0 ? (
                <Text style={{ color: '#6c6f7e', fontSize: 12 }}>未识别到角色</Text>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {characters.map((char, idx) => (
                    <div
                      key={`char-${idx}`}
                      style={{
                        background: 'rgba(42, 44, 58, 0.5)',
                        border: '1px solid rgba(255,255,255,0.05)',
                        borderRadius: 6,
                        padding: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
                          <Text strong style={{ color: '#e8e8ec', fontSize: 13 }}>
                            {char.name || '未命名'}
                          </Text>
                          {char.traits && (
                            <Tag color="blue" style={{ margin: 0, fontSize: 11 }}>
                              {char.traits}
                            </Tag>
                          )}
                        </div>
                        <Button
                          size="small"
                          type="primary"
                          ghost
                          icon={addedCharacters.has(idx) ? <CheckOutlined /> : <PlusOutlined />}
                          disabled={addedCharacters.has(idx)}
                          onClick={() => handleAddChar(char, idx)}
                        >
                          {addedCharacters.has(idx) ? '已添加' : '快速添加'}
                        </Button>
                      </div>
                      {char.description && (
                        <Text style={{ color: '#9ca0b0', whiteSpace: 'pre-wrap', fontSize: 12, lineHeight: 1.6 }}>
                          {char.description}
                        </Text>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 场景设定卡片 */}
            <div
              style={{
                background: 'rgba(58, 61, 79, 0.6)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 8,
                padding: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <SettingOutlined style={{ color: '#63938c', fontSize: 16 }} />
                <Text strong style={{ color: '#e8e8ec', fontSize: 15 }}>
                  场景设定
                </Text>
                {settings.length > 0 && (
                  <Tag style={{ margin: 0, background: 'rgba(99,147,140,0.15)', color: '#63938c', border: 'none' }}>
                    {settings.length}
                  </Tag>
                )}
              </div>
              {settings.length === 0 ? (
                <Text style={{ color: '#6c6f7e', fontSize: 12 }}>未识别到设定</Text>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {settings.map((setting, idx) => (
                    <div
                      key={`set-${idx}`}
                      style={{
                        background: 'rgba(42, 44, 58, 0.5)',
                        border: '1px solid rgba(255,255,255,0.05)',
                        borderRadius: 6,
                        padding: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                        <Text strong style={{ color: '#e8e8ec', fontSize: 13, flex: 1, minWidth: 0 }} ellipsis>
                          {setting.name || '未命名'}
                        </Text>
                        <Button
                          size="small"
                          type="primary"
                          ghost
                          icon={addedSettings.has(idx) ? <CheckOutlined /> : <PlusOutlined />}
                          disabled={addedSettings.has(idx)}
                          onClick={() => handleAddSetting(setting, idx)}
                        >
                          {addedSettings.has(idx) ? '已添加' : '快速添加'}
                        </Button>
                      </div>
                      {setting.description && (
                        <Text style={{ color: '#9ca0b0', whiteSpace: 'pre-wrap', fontSize: 12, lineHeight: 1.6 }}>
                          {setting.description}
                        </Text>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 改进建议卡片 */}
            <div
              style={{
                background: 'rgba(58, 61, 79, 0.6)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 8,
                padding: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <ThunderboltOutlined style={{ color: '#f7d046', fontSize: 16 }} />
                <Text strong style={{ color: '#e8e8ec', fontSize: 15 }}>
                  改进建议
                </Text>
                {improvements.length > 0 && (
                  <Tag style={{ margin: 0, background: 'rgba(247,208,70,0.15)', color: '#f7d046', border: 'none' }}>
                    {improvements.length}
                  </Tag>
                )}
              </div>
              {improvements.length === 0 ? (
                <Text style={{ color: '#6c6f7e', fontSize: 12 }}>暂无改进建议</Text>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 240, overflowY: 'auto' }}>
                  {improvements.map((imp, idx) => {
                    const levelColor = imp.level === '必改' ? 'red' : imp.level === '建议' ? 'orange' : 'default'
                    return (
                      <div
                        key={`imp-${idx}`}
                        style={{
                          background: 'rgba(42, 44, 58, 0.5)',
                          border: '1px solid rgba(255,255,255,0.05)',
                          borderRadius: 6,
                          padding: 10,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
                            <Tag color={levelColor} style={{ margin: 0, fontSize: 11, flexShrink: 0 }}>
                              {imp.level || '可选'}
                            </Tag>
                            <Text strong style={{ color: '#e8e8ec', fontSize: 13 }} ellipsis>
                              {imp.title || '未命名建议'}
                            </Text>
                          </div>
                          {onPinImprovement && (
                            <Tooltip title="钉住到编辑器">
                              <Button
                                type="text"
                                size="small"
                                icon={<PushpinOutlined style={{ color: '#9ca0b0' }} />}
                                onClick={() => onPinImprovement({
                                  level: imp.level || '',
                                  title: imp.title || '',
                                  detail: imp.detail || '',
                                })}
                              />
                            </Tooltip>
                          )}
                        </div>
                        {imp.detail && (
                          <Text style={{ color: '#9ca0b0', whiteSpace: 'pre-wrap', fontSize: 12, lineHeight: 1.6 }}>
                            {imp.detail}
                          </Text>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 跨章节改进项区块（全文分析），向后兼容：字段不存在时不渲染 */}
        {crossChapterImprovements.length > 0 && (
          <>
            <Divider style={{ borderColor: 'rgba(255,255,255,0.08)', margin: '4px 0' }} />
            <div
              style={{
                background: '#2a2d36',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 8,
                padding: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <ThunderboltOutlined style={{ color: '#63938c', fontSize: 16 }} />
                <Tag color="blue" style={{ margin: 0, fontSize: 11 }}>全文分析</Tag>
                <Text strong style={{ color: '#e8e8ec', fontSize: 15 }}>
                  跨章节改进项
                </Text>
                <Tag style={{ margin: 0, background: 'rgba(99,147,140,0.15)', color: '#63938c', border: 'none' }}>
                  {crossChapterImprovements.length}
                </Tag>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 280, overflowY: 'auto' }}>
                {crossChapterImprovements.map((imp, idx) => {
                  const levelColor = imp.level === '必改' ? 'red' : imp.level === '建议' ? 'orange' : 'default'
                  return (
                    <div
                      key={`cross-imp-${idx}`}
                      style={{
                        background: 'rgba(42, 44, 58, 0.5)',
                        border: '1px solid rgba(255,255,255,0.05)',
                        borderRadius: 6,
                        padding: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
                          <Tag color={levelColor} style={{ margin: 0, fontSize: 11, flexShrink: 0 }}>
                            {imp.level || '可选'}
                          </Tag>
                          <Tag color="blue" style={{ margin: 0, fontSize: 11, flexShrink: 0 }}>
                            全文分析
                          </Tag>
                          <Text strong style={{ color: '#e8e8ec', fontSize: 13 }} ellipsis>
                            {imp.title || '未命名建议'}
                          </Text>
                        </div>
                        {onPinImprovement && (
                          <Tooltip title="钉住到编辑器">
                            <Button
                              type="text"
                              size="small"
                              icon={<PushpinFilled style={{ color: '#9ca0b0' }} />}
                              onClick={() => onPinImprovement({
                                level: imp.level || '',
                                title: imp.title || '',
                                detail: imp.detail || '',
                                source: 'cross-chapter',
                                index: idx,
                              })}
                            />
                          </Tooltip>
                        )}
                      </div>
                      {imp.detail && (
                        <Paragraph
                          type="secondary"
                          style={{ color: '#9ca0b0', whiteSpace: 'pre-wrap', fontSize: 12, lineHeight: 1.6, marginBottom: 0 }}
                        >
                          {imp.detail}
                        </Paragraph>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </>
        )}

        {/* 空结果兜底 */}
        {isEmpty && (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={<Text style={{ color: '#9ca0b0' }}>未获取到分析结果</Text>}
          />
        )}

        {/* 底部关闭按钮 */}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
          <Button onClick={handleClose} size="large">
            关闭
          </Button>
        </div>
      </div>
    )
  }

  // Modal 宽度：loading 时全屏，result 时 1100px 居中
  const modalWidth = loading ? '100vw' : 1100

  // Modal 样式：loading 时无 padding 全屏；result 时半透明毛玻璃
  const maskStyle = {
    background: 'rgba(20, 22, 35, 0.6)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
  }

  const contentStyle = loading
    ? {
        background: 'transparent',
        boxShadow: 'none',
        borderRadius: 0,
        padding: 0,
      }
    : {
        background: 'rgba(40, 42, 60, 0.85)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: 12,
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.5)',
      }

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      centered={!loading}
      footer={null}
      width={modalWidth}
      destroyOnClose
      keyboard
      style={loading ? { top: 0, maxWidth: '100vw', padding: 0, margin: 0 } : undefined}
      styles={{
        mask: maskStyle,
        content: contentStyle,
        header: loading
          ? { display: 'none' }
          : {
              background: 'transparent',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              padding: '16px 24px',
            },
        body: loading ? { padding: 0, height: '100vh' } : { padding: '20px 24px' },
      }}
      title={
        loading ? null : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#e8e8ec' }}>
            <ThunderboltOutlined style={{ color: '#eb35d0' }} />
            <span>AI 章节分析</span>
          </div>
        )
      }
    >
      {loading ? renderLoading() : renderResult()}
    </Modal>
  )
}

export default AIAnalysisModal
