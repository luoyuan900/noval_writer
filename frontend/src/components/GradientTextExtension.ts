import { Mark } from '@tiptap/core'

export interface GradientColorOptions {
  /** 附加到 span 上的额外 HTML 属性 */
  HTMLAttributes: Record<string, any>
}

/**
 * 渐变文字 Mark 扩展。
 * 用 `group`（第几组 100 字）区分颜色区间，
 * 渲染为 `<span data-gradient-group="{group}" style="color: hsl(...)">`。
 * hue = group * 30 % 360，使每 100 字颜色平滑渐变。
 */
export const GradientColor = Mark.create<GradientColorOptions>({
  name: 'gradientColor',

  inclusive: true,

  addOptions() {
    return {
      HTMLAttributes: {},
    }
  },

  addAttributes() {
    return {
      group: {
        default: 0,
        parseHTML: (element) => {
          const v = Number((element as HTMLElement).getAttribute('data-gradient-group'))
          return Number.isFinite(v) ? v : 0
        },
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-gradient-group]',
      },
    ]
  },

  renderHTML({ mark }) {
    const group = (mark.attrs.group as number) ?? 0
    const hue = (group * 30) % 360
    return [
      'span',
      {
        'data-gradient-group': String(group),
        style: `color: hsl(${hue}, 70%, 65%)`,
      },
      0,
    ]
  },
})

export default GradientColor
