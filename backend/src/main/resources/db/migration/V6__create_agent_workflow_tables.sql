-- V6: 创建多 Agent 全文分析所需的基础表
-- 包含：skill_state（Skill 启用状态）、agent_config（编排配置）、agent_run（运行记录）、novel_analysis（全文分析结果）

-- ============================================
-- skill_state: Skill 启用状态持久化
-- ============================================
CREATE TABLE IF NOT EXISTS skill_state (
    id          BIGSERIAL PRIMARY KEY,
    skill_name  VARCHAR(255) UNIQUE NOT NULL,
    is_enabled  BOOLEAN DEFAULT TRUE,
    file_path   TEXT,
    created_at  TIMESTAMP,
    updated_at  TIMESTAMP
);

-- ============================================
-- agent_config: 全文分析编排配置（单行表，id 固定为 1）
-- ============================================
CREATE TABLE IF NOT EXISTS agent_config (
    id                          BIGINT PRIMARY KEY DEFAULT 1,
    max_parallel                INTEGER DEFAULT 3,
    auto_distribute_improvements BOOLEAN DEFAULT TRUE,
    default_model               VARCHAR(255),
    created_at                  TIMESTAMP,
    updated_at                  TIMESTAMP,
    CONSTRAINT agent_config_single_row CHECK (id = 1)
);

-- 插入默认行（若不存在）
INSERT INTO agent_config (id, max_parallel, auto_distribute_improvements)
VALUES (1, 3, true)
ON CONFLICT DO NOTHING;

-- ============================================
-- agent_run: Agent 工作流运行记录
-- ============================================
CREATE TABLE IF NOT EXISTS agent_run (
    id              BIGSERIAL PRIMARY KEY,
    novel_id        BIGINT NOT NULL,
    run_type        VARCHAR(64),
    status          VARCHAR(32),
    stages          TEXT,
    started_at      TIMESTAMP,
    completed_at    TIMESTAMP,
    error_message   TEXT
);

CREATE INDEX IF NOT EXISTS idx_agent_run_novel_id ON agent_run(novel_id);

-- ============================================
-- novel_analysis: 全文分析结果（每个 novel 一条）
-- ============================================
CREATE TABLE IF NOT EXISTS novel_analysis (
    id                          BIGSERIAL PRIMARY KEY,
    novel_id                    BIGINT UNIQUE NOT NULL,
    analysis_result             TEXT,
    chapter_analyses_snapshot   TEXT,
    created_at                  TIMESTAMP,
    updated_at                  TIMESTAMP
);
