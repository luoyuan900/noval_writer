import { useEffect, useState, useCallback } from 'react'
import { Button, Card, List, Space, Spin, Switch, Tooltip, Typography, message } from 'antd'
import { ReloadOutlined, FileTextOutlined } from '@ant-design/icons'
import { listSkills, reloadSkills, updateSkillEnabled, type SkillInfo } from '../utils/api'
import { showError } from '../utils/error'
import SkillContentModal from './SkillContentModal'

const { Text } = Typography

// 截断过长的 whenToUse 文本，保留摘要
const truncate = (text: string, max = 100) => {
  if (!text) return ''
  const single = text.replace(/\s+/g, ' ').trim()
  return single.length > max ? single.slice(0, max) + '…' : single
}

export default function SkillListPanel() {
  const [skills, setSkills] = useState<SkillInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [reloading, setReloading] = useState(false)
  const [togglingName, setTogglingName] = useState<string | null>(null)
  const [contentSkill, setContentSkill] = useState<SkillInfo | null>(null)

  const loadSkills = useCallback(async () => {
    setLoading(true)
    try {
      const data = await listSkills()
      setSkills(Array.isArray(data) ? data : [])
    } catch (error) {
      showError(error, '加载 Skill 列表失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSkills()
  }, [loadSkills])

  const handleReload = async () => {
    setReloading(true)
    try {
      const data = await reloadSkills()
      setSkills(Array.isArray(data) ? data : [])
      message.success('Skill 已重新加载')
    } catch (error) {
      showError(error, '重新加载 Skill 失败')
    } finally {
      setReloading(false)
    }
  }

  const handleToggleEnabled = async (skill: SkillInfo, checked: boolean) => {
    setTogglingName(skill.name)
    try {
      await updateSkillEnabled(skill.name, checked)
      message.success(checked ? `已启用 ${skill.name}` : `已禁用 ${skill.name}`)
      setSkills((prev) =>
        prev.map((s) => (s.name === skill.name ? { ...s, enabled: checked } : s)),
      )
    } catch (error) {
      showError(error, '更新启用状态失败')
    } finally {
      setTogglingName(null)
    }
  }

  return (
    <Card style={{ background: '#353849', borderColor: '#42454f' }} bodyStyle={{ padding: 16 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <Space>
          <FileTextOutlined style={{ color: '#e8e8ec' }} />
          <Text strong style={{ color: '#e8e8ec', fontSize: 15 }}>
            Skill 列表
          </Text>
        </Space>
        <Button
          type="primary"
          icon={<ReloadOutlined />}
          onClick={handleReload}
          loading={reloading}
        >
          重新加载 Skill
        </Button>
      </div>

      <Spin spinning={loading}>
        <List
          dataSource={skills}
          locale={{ emptyText: '暂无 Skill' }}
          renderItem={(skill) => (
            <List.Item
              style={{ borderColor: '#42454f' }}
              actions={[
                <Tooltip
                  key="switch"
                  title={skill.enabled ? '已启用，点击禁用' : '已禁用，点击启用'}
                >
                  <Switch
                    checked={skill.enabled}
                    size="small"
                    loading={togglingName === skill.name}
                    onChange={(checked) => handleToggleEnabled(skill, checked)}
                  />
                </Tooltip>,
                <Button
                  key="view"
                  size="small"
                  icon={<FileTextOutlined />}
                  onClick={() => setContentSkill(skill)}
                >
                  查看内容
                </Button>,
              ]}
            >
              <List.Item.Meta
                title={
                  <Text strong style={{ color: '#e8e8ec' }}>
                    {skill.name}
                  </Text>
                }
                description={
                  <div>
                    <Text
                      type="secondary"
                      style={{ display: 'block', fontSize: 13, color: '#9ca0b0' }}
                    >
                      {skill.description || '-'}
                    </Text>
                    {skill.whenToUse && (
                      <Tooltip title={skill.whenToUse}>
                        <Text
                          type="secondary"
                          style={{
                            display: 'block',
                            fontSize: 12,
                            color: '#9ca0b0',
                            marginTop: 4,
                          }}
                        >
                          使用时机：{truncate(skill.whenToUse)}
                        </Text>
                      </Tooltip>
                    )}
                  </div>
                }
              />
            </List.Item>
          )}
        />
      </Spin>

      <SkillContentModal
        skillName={contentSkill?.name ?? null}
        filePath={contentSkill?.filePath}
        onClose={() => setContentSkill(null)}
      />
    </Card>
  )
}
