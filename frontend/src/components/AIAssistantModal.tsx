import { Modal } from 'antd'
import { RobotOutlined } from '@ant-design/icons'
import AIPanel from './AIPanel'

interface AIAssistantModalProps {
  open: boolean
  onClose: () => void
  novelId: number
  chapterId: number
  selectedText: string
  chapterContext?: string
  chapterPosition?: string
  genre?: string
  onInsertText: (text: string, replaceSelected?: boolean) => void
}

/**
 * AI 辅助半透明弹窗：用 antd Modal 包裹 AIPanel，
 * mask 与 body 均使用半透明深色背景 + 毛玻璃（backdrop-filter: blur）。
 */
function AIAssistantModal({
  open,
  onClose,
  novelId,
  chapterId,
  selectedText,
  chapterContext,
  chapterPosition,
  genre,
  onInsertText,
}: AIAssistantModalProps) {
  return (
    <Modal
      open={open}
      onCancel={onClose}
      centered
      footer={null}
      width={720}
      destroyOnClose
      styles={{
        mask: {
          background: 'rgba(20, 22, 35, 0.6)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        },
        content: {
          background: 'rgba(40, 42, 60, 0.85)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 12,
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.5)',
        },
        header: {
          background: 'transparent',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          padding: '16px 24px',
        },
        body: {
          padding: '16px 24px 24px',
        },
      }}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#e8e8ec' }}>
          <RobotOutlined style={{ color: '#eb35d0' }} />
          <span>AI 辅助</span>
        </div>
      }
    >
      <AIPanel
        novelId={novelId}
        chapterId={chapterId}
        selectedText={selectedText}
        chapterContext={chapterContext}
        chapterPosition={chapterPosition}
        genre={genre}
        onInsertText={onInsertText}
      />
    </Modal>
  )
}

export default AIAssistantModal
