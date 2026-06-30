-- V2: 创建章节分析结果表（对应 ChapterAnalysis 实体）
-- 使用 IF NOT EXISTS 兼容已由 Hibernate 自动建表的环境与新环境
CREATE TABLE IF NOT EXISTS chapter_analysis (
    id              BIGSERIAL PRIMARY KEY,
    chapter_id      BIGINT       NOT NULL UNIQUE,
    analysis_result TEXT,
    created_at      TIMESTAMP,
    updated_at      TIMESTAMP
);

-- 若表已存在但缺 created_at/updated_at 列（Hibernate 自动建表可能未生成时间戳列），补充
ALTER TABLE chapter_analysis ADD COLUMN IF NOT EXISTS created_at TIMESTAMP;
ALTER TABLE chapter_analysis ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP;

-- chapter_id 唯一约束（若不存在则创建）
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'uk_chapter_analysis_chapter_id'
    ) THEN
        ALTER TABLE chapter_analysis ADD CONSTRAINT uk_chapter_analysis_chapter_id UNIQUE (chapter_id);
    END IF;
END $$;
