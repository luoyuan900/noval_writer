interface EnergyBarProps {
  wordCount: number
}

/**
 * 聚气条：根据本次专注会话累计字数渲染进度条。
 * - 0-99 字：灰阶
 * - 100-999 字：从灰阶过渡到青绿（饱和度按比例 0→100%）
 * - ≥1000 字：彩色多色渐变
 * 进度条满 1000 字即满条，之后保持满条彩色。
 */
function EnergyBar({ wordCount }: EnergyBarProps) {
  const progress = Math.min(wordCount / 1000, 1) * 100

  let background: string
  if (wordCount >= 1000) {
    background = 'linear-gradient(90deg, #ff6b6b, #f7d046, #6bcf7f, #4d9de0, #b06bcf)'
  } else if (wordCount >= 100) {
    const saturation = ((wordCount - 100) / 900) * 100
    background = `linear-gradient(90deg, hsl(160, ${saturation}%, 45%), hsl(160, ${saturation}%, 58%))`
  } else {
    background = 'linear-gradient(90deg, #555, #888, #ccc)'
  }

  return (
    <div style={{ width: '100%', marginBottom: 16 }}>
      <div
        style={{
          width: '100%',
          height: 8,
          background: '#2a2c3a',
          borderRadius: 999,
          overflow: 'hidden',
          boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.4)',
        }}
      >
        <div
          className="energy-bar-fill"
          style={{
            width: `${progress}%`,
            height: '100%',
            background,
            borderRadius: 999,
            transition: 'width 0.3s ease, background 0.4s ease',
          }}
        />
      </div>
    </div>
  )
}

export default EnergyBar
