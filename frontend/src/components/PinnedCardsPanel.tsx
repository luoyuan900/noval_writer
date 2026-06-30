import { Button, Tag, Typography } from 'antd'
import { PushpinFilled, CloseOutlined } from '@ant-design/icons'
import type { PinnedCard } from './ReferencePanel'
import { COLORS } from '../theme/colors'

const { Text } = Typography

export interface PinnedCardsPanelProps {
  pinnedCards: PinnedCard[]
  onUnpin: (cardId: string) => void
  mode: 'focus' | 'normal'
}

/**
 * 钉住卡片面板（专注模式与普通模式共用）：
 * - 卡片固定在右侧，轻微倾斜 + 阴影
 * - 改进建议卡片显示优先级 Tag + 标题
 * - 普通参考卡片：normal 模式下显示 PushpinFilled 图标，focus 模式下不显示
 * - 卡片过多时显示滚动条
 */
function PinnedCardsPanel({ pinnedCards, onUnpin, mode }: PinnedCardsPanelProps) {
  if (pinnedCards.length === 0) return null

  // 两种模式下容器的定位略有不同
  const containerStyle: React.CSSProperties =
    mode === 'focus'
      ? {
          position: 'fixed',
          top: 64,
          right: 16,
          bottom: 64,
          width: 300,
          zIndex: 900,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          padding: 4,
          pointerEvents: 'none',
        }
      : {
          position: 'fixed',
          top: 72,
          right: 16,
          bottom: 24,
          width: 300,
          zIndex: 900,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          padding: 4,
          pointerEvents: 'none',
        }

  return (
    <div style={containerStyle}>
      {pinnedCards.map((card) => {
        const isImprovement = card.type === 'improvement'
        return (
          <div
            key={card.id}
            style={{
              pointerEvents: 'auto',
              background: COLORS.cardBg,
              border: `1px solid ${COLORS.border}`,
              borderRadius: 6,
              width: 280,
              height: 320,
              transform: 'rotate(-1deg)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
              display: 'flex',
              flexDirection: 'column',
              color: COLORS.textPrimary,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderBottom: `1px solid ${COLORS.border}`,
              }}
            >
              {isImprovement ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
                  <Tag
                    color={card.level === '必改' ? 'red' : card.level === '建议' ? 'orange' : 'default'}
                    style={{ margin: 0, flexShrink: 0 }}
                  >
                    {card.level}
                  </Tag>
                  {card.source === 'cross-chapter' && (
                    <Tag color="blue" style={{ margin: 0, fontSize: 11, flexShrink: 0 }}>
                      全文分析
                    </Tag>
                  )}
                  <Text strong style={{ color: COLORS.textPrimary, fontSize: 13 }} ellipsis>
                    {card.title}
                  </Text>
                </div>
              ) : mode === 'normal' ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
                  <PushpinFilled style={{ color: COLORS.accent, fontSize: 12, flexShrink: 0 }} />
                  <Text strong style={{ color: COLORS.textPrimary, fontSize: 13 }} ellipsis>
                    {card.title}
                  </Text>
                </div>
              ) : (
                <Text strong style={{ color: COLORS.textPrimary, fontSize: 13 }} ellipsis>
                  {card.title}
                </Text>
              )}
              <Button
                type="text"
                size="small"
                icon={<CloseOutlined style={{ color: COLORS.textSecondary }} />}
                onClick={() => onUnpin(card.id)}
                aria-label="取消钉住"
              />
            </div>
            <div
              style={{
                padding: 12,
                overflowY: 'auto',
                flex: 1,
                fontSize: 12,
                color: COLORS.textSecondary,
                whiteSpace: 'pre-wrap',
              }}
            >
              {isImprovement ? (card.detail || '（暂无说明）') : (card.content || '（暂无内容）')}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default PinnedCardsPanel
