import { useState, useEffect } from 'react'
import { Drawer, Input, Card, Tag, Button, Spin, Empty, Typography, Tooltip } from 'antd'
import {
  SearchOutlined,
  PushpinOutlined,
  PushpinFilled,
  CloseOutlined,
  GlobalOutlined,
  AppstoreOutlined,
  TeamOutlined,
  CrownOutlined,
} from '@ant-design/icons'
import api from '../utils/api'
import { COLORS } from '../theme/colors'

const { Title, Text, Paragraph } = Typography

// 卡片类型与面板类型保持一致
type ReferenceType = 'worldview' | 'outline' | 'character' | 'protagonist'

// 已钉住的卡片信息
export interface PinnedCard {
  id: string          // 唯一ID：`${type}-${item.id}` 或 `improvement-...`
  title: string
  content?: string
  type?: ReferenceType | 'improvement'  // 参考卡片为 ReferenceType，改进建议为 'improvement'
  level?: string      // 改进建议优先级：必改/建议/可选
  detail?: string     // 改进建议详细说明
  source?: 'reference' | 'improvement' | 'cross-chapter'  // 来源：章节级改进项或跨章节（全文分析）改进项
  rawData?: any       // 原始数据
}

interface ReferencePanelProps {
  type: ReferenceType
  novelId: number
  visible: boolean
  onClose: () => void
  pinnedCards: PinnedCard[]
  onPin: (card: PinnedCard) => void
  onUnpin: (cardId: string) => void
}

// 内部统一的卡片数据结构
interface ReferenceItem {
  id: string          // 唯一ID：`${type}-${item.id}`
  title: string
  content: string
  tag?: string        // 卡片标签（如：组织、设定、主角等）
  tagColor?: string
  rawData: any
  items?: any[]       // 主角背包道具列表（仅主角类型使用）
}

// 不同类型面板的标题与图标
const TYPE_META: Record<ReferenceType, { title: string; icon: React.ReactNode }> = {
  worldview: { title: '世界观参考', icon: <GlobalOutlined /> },
  outline: { title: '大纲参考', icon: <AppstoreOutlined /> },
  character: { title: '人物参考', icon: <TeamOutlined /> },
  protagonist: { title: '主角参考', icon: <CrownOutlined /> },
}

// 角色类型对应的标签颜色
const ROLE_COLORS: Record<string, string> = {
  '主角': 'gold',
  '配角': 'blue',
  '反派': 'red',
  '路人': 'default',
}

// 组织类型对应的标签颜色
const ORG_TYPE_COLORS: Record<string, string> = {
  '门派': 'purple',
  '公司': 'blue',
  '国家': 'gold',
  '组织': 'green',
  '其他': 'default',
}

// 设定分类对应的标签颜色
const SETTING_CATEGORY_COLORS: Record<string, string> = {
  '基础设定': 'blue',
  '规则设定': 'purple',
  '职业设定': 'gold',
  '自定义': 'default',
}

function ReferencePanel({
  type,
  novelId,
  visible,
  onClose,
  pinnedCards,
  onPin,
  onUnpin,
}: ReferencePanelProps) {
  const [loading, setLoading] = useState(false)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [items, setItems] = useState<ReferenceItem[]>([])

  // visible 变化时加载数据
  useEffect(() => {
    if (visible && novelId) {
      loadData()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, novelId, type])

  // 根据类型加载不同数据
  const loadData = async () => {
    setLoading(true)
    try {
      if (type === 'worldview') {
        await loadWorldViewItems()
      } else if (type === 'outline') {
        await loadOutlineItems()
      } else if (type === 'character') {
        await loadCharacterItems()
      } else if (type === 'protagonist') {
        await loadProtagonistItems()
      }
    } finally {
      setLoading(false)
    }
  }

  // 加载世界观及其子项（组织、设定）
  const loadWorldViewItems = async () => {
    const result: ReferenceItem[] = []
    try {
      const wvResp = await api.get(`/world-views/novel/${novelId}`)
      const worldViews: any[] = wvResp.data || []
      for (const wv of worldViews) {
        result.push({
          id: `worldview-${wv.id}`,
          title: wv.name || '未命名世界观',
          content: wv.description || '',
          tag: '世界观',
          tagColor: COLORS.primary,
          rawData: wv,
        })
        // 并行加载该世界观下的组织与设定
        const [orgResp, settingResp] = await Promise.all([
          api.get(`/organizations/world-view/${wv.id}`).catch(() => ({ data: [] })),
          api.get(`/settings/world-view/${wv.id}`).catch(() => ({ data: [] })),
        ])
        const organizations: any[] = orgResp.data || []
        const settings: any[] = settingResp.data || []
        for (const org of organizations) {
          result.push({
            id: `worldview-org-${org.id}`,
            title: org.name || '未命名组织',
            content: org.details || '',
            tag: org.type || '组织',
            tagColor: ORG_TYPE_COLORS[org.type] || 'default',
            rawData: { ...org, _parent: 'worldview', _worldViewId: wv.id },
          })
        }
        for (const setting of settings) {
          result.push({
            id: `worldview-setting-${setting.id}`,
            title: setting.name || '未命名设定',
            content: setting.content || '',
            tag: setting.category || '设定',
            tagColor: SETTING_CATEGORY_COLORS[setting.category] || 'default',
            rawData: { ...setting, _parent: 'worldview', _worldViewId: wv.id },
          })
        }
      }
    } catch {
      // 加载失败保持空列表
    }
    setItems(result)
  }

  // 加载大纲
  const loadOutlineItems = async () => {
    const result: ReferenceItem[] = []
    try {
      const resp = await api.get(`/outlines/novel/${novelId}`)
      const outlines: any[] = resp.data || []
      for (const outline of outlines) {
        const title = outline.arcTitle || `第${outline.arcNumber ?? '?'}弧`
        result.push({
          id: `outline-${outline.id}`,
          title,
          content: outline.summary || '',
          tag: outline.arcNumber != null ? `#${outline.arcNumber}` : undefined,
          tagColor: 'default',
          rawData: outline,
        })
      }
    } catch {
      // 加载失败保持空列表
    }
    setItems(result)
  }

  // 加载人物卡片（先获取世界观，再获取角色）
  const loadCharacterItems = async () => {
    const result: ReferenceItem[] = []
    try {
      const wvResp = await api.get(`/world-views/novel/${novelId}`)
      const worldViews: any[] = wvResp.data || []
      for (const wv of worldViews) {
        const charResp = await api
          .get(`/characters/world-view/${wv.id}`)
          .catch(() => ({ data: [] }))
        const characters: any[] = charResp.data || []
        for (const character of characters) {
          // 优先使用 biography，否则拼接 role + attributes
          let content = character.biography || ''
          if (!content) {
            const parts: string[] = []
            if (character.role) parts.push(`角色：${character.role}`)
            if (character.attributes) parts.push(`属性：${character.attributes}`)
            content = parts.join('\n')
          }
          result.push({
            id: `character-${character.id}`,
            title: character.name || '未命名角色',
            content,
            tag: character.role,
            tagColor: ROLE_COLORS[character.role || ''] || 'default',
            rawData: { ...character, _worldViewId: wv.id },
          })
        }
      }
    } catch {
      // 加载失败保持空列表
    }
    setItems(result)
  }

  // 加载主角卡片（先获取世界观，再获取主角；同时加载该世界观下所有道具作为背包）
  const loadProtagonistItems = async () => {
    const result: ReferenceItem[] = []
    try {
      const wvResp = await api.get(`/world-views/novel/${novelId}`)
      const worldViews: any[] = wvResp.data || []
      for (const wv of worldViews) {
        // 并行加载主角与该世界观下所有道具
        const [protoResp, itemResp] = await Promise.all([
          api.get(`/protagonists/world-view/${wv.id}`).catch(() => ({ data: [] })),
          api.get(`/items/world-view/${wv.id}`).catch(() => ({ data: [] })),
        ])
        const protagonists: any[] = protoResp.data || []
        const items: any[] = itemResp.data || []
        for (const protagonist of protagonists) {
          // 拼接基本信息：性别/年龄/背景/性格/目标
          const parts: string[] = []
          if (protagonist.gender || protagonist.age) {
            parts.push([protagonist.gender, protagonist.age].filter(Boolean).join(' / '))
          }
          if (protagonist.background) parts.push(`背景：${protagonist.background}`)
          if (protagonist.personality) parts.push(`性格：${protagonist.personality}`)
          if (protagonist.goals) parts.push(`目标：${protagonist.goals}`)
          result.push({
            id: `protagonist-${protagonist.id}`,
            title: protagonist.name || '未命名主角',
            content: parts.join('\n'),
            tag: '主角',
            tagColor: 'gold',
            rawData: { ...protagonist, _worldViewId: wv.id },
            items,
          })
        }
      }
    } catch {
      // 加载失败保持空列表
    }
    setItems(result)
  }

  // 搜索过滤：同时匹配标题与内容
  const filteredItems = items.filter((item) => {
    const keyword = searchKeyword.trim().toLowerCase()
    if (!keyword) return true
    return (
      item.title.toLowerCase().includes(keyword) ||
      item.content.toLowerCase().includes(keyword)
    )
  })

  // 判断某张卡片是否已被钉住
  const isPinned = (cardId: string) => pinnedCards.some((c) => c.id === cardId)

  // 切换钉住状态
  const handleTogglePin = (item: ReferenceItem) => {
    if (isPinned(item.id)) {
      onUnpin(item.id)
    } else {
      onPin({
        id: item.id,
        type,
        title: item.title,
        content: item.content,
        rawData: item.rawData,
      })
    }
  }

  // 渲染单张卡片
  const renderItemCard = (item: ReferenceItem) => {
    const pinned = isPinned(item.id)
    const isProtagonist = type === 'protagonist'
    return (
      <Card
        key={item.id}
        size="small"
        style={{
          background: COLORS.cardBg,
          borderColor: COLORS.border,
          color: COLORS.textPrimary,
          marginBottom: 8,
          // 主角卡片比普通卡片稍大
          ...(isProtagonist && !pinned ? { minHeight: 180 } : {}),
          // 钉住卡片：轻微倾斜 + 阴影 + 固定大小
          ...(pinned
            ? {
                width: 280,
                height: 320,
                transform: 'rotate(-1deg)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
              }
            : {
                transition: 'transform 0.2s ease',
              }),
        }}
        styles={{
          body: {
            padding: 12,
            color: COLORS.textPrimary,
            // 钉住卡片内容过多时显示滚动条
            overflowY: pinned ? 'auto' : 'visible',
            height: pinned ? 'calc(320px - 1px)' : 'auto',
          },
        }}
        hoverable={!pinned}
      >
        {/* 卡片头部：标题 + 标签 + Pin 按钮 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 8,
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <Text
              strong
              style={{ color: COLORS.textPrimary, fontSize: 14, display: 'block' }}
              ellipsis
              title={item.title}
            >
              {item.title}
            </Text>
            {item.tag && (
              <Tag color={item.tagColor} style={{ marginTop: 4 }}>
                {item.tag}
              </Tag>
            )}
          </div>
          <Tooltip title={pinned ? '取消钉住' : '钉住到编辑器'}>
            <Button
              type="text"
              size="small"
              icon={
                pinned ? (
                  <PushpinFilled style={{ color: COLORS.accent }} />
                ) : (
                  <PushpinOutlined style={{ color: COLORS.textSecondary }} />
                )
              }
              onClick={() => handleTogglePin(item)}
            />
          </Tooltip>
        </div>

        {/* 卡片内容摘要 */}
        <Paragraph
          style={{
            color: COLORS.textSecondary,
            fontSize: 12,
            marginBottom: 0,
            whiteSpace: 'pre-wrap',
          }}
          ellipsis={pinned ? false : { rows: 4 }}
        >
          {item.content || '（暂无内容）'}
        </Paragraph>

        {/* 主角背包道具列表 */}
        {isProtagonist && (
          <div
            style={{
              marginTop: 8,
              paddingTop: 8,
              borderTop: `1px dashed ${COLORS.border}`,
            }}
          >
            <Text strong style={{ color: COLORS.accent, fontSize: 12 }}>
              背包
            </Text>
            {item.items && item.items.length > 0 ? (
              <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {item.items.map((it: any) => (
                  <div
                    key={it.id}
                    style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 12 }}
                  >
                    <Tag
                      color={COLORS.primary}
                      style={{ margin: 0, flexShrink: 0, maxWidth: 120 }}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {it.name}
                      </span>
                    </Tag>
                    <Text
                      style={{
                        color: COLORS.textSecondary,
                        fontSize: 12,
                        flex: 1,
                        minWidth: 0,
                      }}
                      ellipsis
                    >
                      {it.description || '（无描述）'}
                    </Text>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ marginTop: 6 }}>
                <Text style={{ color: COLORS.textSecondary, fontSize: 12 }}>
                  （暂无道具）
                </Text>
              </div>
            )}
          </div>
        )}
      </Card>
    )
  }

  const typeMeta = TYPE_META[type]

  return (
    <Drawer
      title={null}
      placement="right"
      open={visible}
      onClose={onClose}
      width={360}
      closable={false}
      styles={{
        header: { display: 'none' },
        body: {
          padding: 0,
          background: COLORS.bg,
          color: COLORS.textPrimary,
        },
      }}
    >
      {/* 顶部：标题 + 搜索框 + 关闭按钮 */}
      <div
        style={{
          padding: '12px 12px 8px',
          borderBottom: `1px solid ${COLORS.border}`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 8,
          }}
        >
          <Title level={5} style={{ margin: 0, color: COLORS.textPrimary }}>
            {typeMeta.icon} {typeMeta.title}
          </Title>
          <Button
            type="text"
            size="small"
            icon={<CloseOutlined style={{ color: COLORS.textSecondary }} />}
            onClick={onClose}
          />
        </div>
        <Input
          allowClear
          placeholder="搜索标题或内容…"
          prefix={<SearchOutlined style={{ color: COLORS.textSecondary }} />}
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
        />
      </div>

      {/* 中间：卡片列表（可滚动） */}
      <div
        style={{
          padding: 12,
          overflowY: 'auto',
          height: 'calc(100% - 96px)',
        }}
      >
        {loading ? (
          <div style={{ textAlign: 'center', padding: 32 }}>
            <Spin />
          </div>
        ) : filteredItems.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <Text style={{ color: COLORS.textSecondary }}>
                {searchKeyword ? '无匹配结果' : '暂无数据'}
              </Text>
            }
          />
        ) : (
          filteredItems.map(renderItemCard)
        )}
      </div>
    </Drawer>
  )
}

export default ReferencePanel
