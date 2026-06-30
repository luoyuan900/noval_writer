import { useEffect, useState } from 'react'
import { Modal, Spin, Typography } from 'antd'
import { getSkillContent } from '../utils/api'
import { showError } from '../utils/error'

const { Text } = Typography

interface SkillContentModalProps {
  skillName: string | null
  filePath?: string
  onClose: () => void
}

export default function SkillContentModal({
  skillName,
  filePath,
  onClose,
}: SkillContentModalProps) {
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!skillName) {
      setContent('')
      return
    }
    let cancelled = false
    setLoading(true)
    setContent('')
    getSkillContent(skillName)
      .then((data) => {
        if (!cancelled) setContent(data || '')
      })
      .catch((error) => {
        if (!cancelled) showError(error, '加载 Skill 内容失败')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [skillName])

  return (
    <Modal
      title={skillName ? `Skill: ${skillName}` : 'Skill'}
      open={skillName !== null}
      onCancel={onClose}
      onOk={onClose}
      okText="关闭"
      cancelButtonProps={{ style: { display: 'none' } }}
      width={800}
    >
      <Spin spinning={loading}>
        <pre
          style={{
            background: '#2a2c3a',
            border: '1px solid #42454f',
            borderRadius: 4,
            padding: '12px 16px',
            fontFamily: 'monospace',
            fontSize: 13,
            color: '#e8e8ec',
            maxHeight: 500,
            overflow: 'auto',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            margin: 0,
          }}
        >
          {content || '(无内容)'}
        </pre>
        {filePath && (
          <div style={{ marginTop: 12 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              文件路径：
            </Text>
            <Text
              code
              style={{
                fontSize: 12,
                color: '#9ca0b0',
                background: '#2a2c3a',
                borderColor: '#42454f',
              }}
            >
              {filePath}
            </Text>
          </div>
        )}
      </Spin>
    </Modal>
  )
}
