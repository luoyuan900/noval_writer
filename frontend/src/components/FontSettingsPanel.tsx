import { useState } from 'react'
import { Popover, Select, Slider, Button } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import { COLORS } from '../theme/colors'

// 字体设置接口
export interface FontSettings {
  fontFamily: string
  fontSize: number      // 12-24
  lineHeight: number    // 1.2-2.5
  letterSpacing: number // -2 到 8 (px)
}

// 默认字体设置
export const DEFAULT_FONT_SETTINGS: FontSettings = {
  fontFamily: 'system-ui, -apple-system, sans-serif',
  fontSize: 16,
  lineHeight: 1.8,
  letterSpacing: 0,
}

interface FontSettingsPanelProps {
  settings: FontSettings
  onChange: (settings: FontSettings) => void
  children?: React.ReactNode  // 触发按钮
}

// 字体选项
const FONT_OPTIONS = [
  { label: '系统默认', value: 'system-ui, -apple-system, sans-serif' },
  { label: '思源宋体', value: "'Noto Serif SC', serif" },
  { label: '思源黑体', value: "'Noto Sans SC', sans-serif" },
  { label: '仿宋', value: "'FangSong', 'STFangsong', serif" },
  { label: '楷体', value: "'KaiTi', 'STKaiti', serif" },
  { label: '黑体', value: "'SimHei', 'STHeiti', sans-serif" },
  { label: '宋体', value: "'SimSun', 'STSong', serif" },
  { label: '等宽', value: "'Consolas', 'Monaco', monospace" },
]

function FontSettingsPanel({ settings, onChange, children }: FontSettingsPanelProps) {
  const [open, setOpen] = useState(false)

  // 更新单个字段
  const update = (patch: Partial<FontSettings>) => {
    onChange({ ...settings, ...patch })
  }

  // 重置为默认设置
  const handleReset = () => {
    onChange({ ...DEFAULT_FONT_SETTINGS })
  }

  // Popover 内容
  const content = (
    <div style={{ width: 280, padding: '4px 0' }}>
      {/* 字体选择 */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ color: COLORS.textSecondary, fontSize: 12, marginBottom: 6 }}>字体</div>
        <Select
          value={settings.fontFamily}
          onChange={(value) => update({ fontFamily: value })}
          options={FONT_OPTIONS}
          style={{ width: '100%' }}
          size="small"
        />
      </div>
      {/* 字号 */}
      <div style={{ marginBottom: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            color: COLORS.textSecondary,
            fontSize: 12,
            marginBottom: 6,
          }}
        >
          <span>字号</span>
          <span style={{ color: COLORS.textPrimary, fontVariantNumeric: 'tabular-nums' }}>
            {settings.fontSize}px
          </span>
        </div>
        <Slider
          className="font-settings-slider"
          min={12}
          max={24}
          step={1}
          value={settings.fontSize}
          onChange={(value) => update({ fontSize: value as number })}
        />
      </div>
      {/* 行距 */}
      <div style={{ marginBottom: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            color: COLORS.textSecondary,
            fontSize: 12,
            marginBottom: 6,
          }}
        >
          <span>行距</span>
          <span style={{ color: COLORS.textPrimary, fontVariantNumeric: 'tabular-nums' }}>
            {settings.lineHeight.toFixed(1)}
          </span>
        </div>
        <Slider
          className="font-settings-slider"
          min={1.2}
          max={2.5}
          step={0.1}
          value={settings.lineHeight}
          onChange={(value) => update({ lineHeight: value as number })}
        />
      </div>
      {/* 字间距 */}
      <div style={{ marginBottom: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            color: COLORS.textSecondary,
            fontSize: 12,
            marginBottom: 6,
          }}
        >
          <span>字间距</span>
          <span style={{ color: COLORS.textPrimary, fontVariantNumeric: 'tabular-nums' }}>
            {settings.letterSpacing}px
          </span>
        </div>
        <Slider
          className="font-settings-slider"
          min={-2}
          max={8}
          step={0.5}
          value={settings.letterSpacing}
          onChange={(value) => update({ letterSpacing: value as number })}
        />
      </div>
      {/* 重置按钮 */}
      <div style={{ textAlign: 'right', borderTop: `1px solid ${COLORS.border}`, paddingTop: 12 }}>
        <Button size="small" icon={<ReloadOutlined />} onClick={handleReset}>
          重置默认
        </Button>
      </div>
    </div>
  )

  return (
    <>
      {/* 深色主题样式：Popover 箭头与内容背景、Slider 轨道与手柄 */}
      <style>{`
        .font-settings-popover .ant-popover-arrow::before {
          background: ${COLORS.bg} !important;
        }
        .font-settings-popover .ant-popover-inner {
          background: ${COLORS.bg} !important;
        }
        .font-settings-slider .ant-slider-rail {
          background: ${COLORS.border} !important;
        }
        .font-settings-slider .ant-slider-track {
          background: ${COLORS.primary} !important;
        }
        .font-settings-slider .ant-slider-handle::after {
          background: ${COLORS.primary} !important;
          box-shadow: 0 0 0 2px ${COLORS.primary} !important;
        }
        .font-settings-slider .ant-slider-handle:hover::after {
          box-shadow: 0 0 0 4px ${COLORS.primary} !important;
        }
      `}</style>
      <Popover
        content={content}
        trigger="click"
        placement="bottom"
        open={open}
        onOpenChange={setOpen}
        overlayClassName="font-settings-popover"
        overlayInnerStyle={{
          background: COLORS.bg,
          color: COLORS.textPrimary,
          borderRadius: 6,
        }}
      >
        {children}
      </Popover>
    </>
  )
}

export default FontSettingsPanel
