-- V3: 为 chapter_analysis 表的 created_at 添加索引（提升按时间排序查询性能）
-- 同时作为 Flyway 自动执行机制的验证示例
CREATE INDEX IF NOT EXISTS idx_chapter_analysis_created_at ON chapter_analysis(created_at);
