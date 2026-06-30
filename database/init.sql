-- AI辅助小说写作工具 - 数据库初始化脚本
-- 注意: 此脚本必须与 JPA Entity 定义保持一致

-- ============================================
-- 创建表结构
-- ============================================

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 作品表
CREATE TABLE IF NOT EXISTS novels (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    genre VARCHAR(255),
    total_words INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 章节表
CREATE TABLE IF NOT EXISTS chapters (
    id BIGSERIAL PRIMARY KEY,
    novel_id BIGINT NOT NULL REFERENCES novels(id),
    title VARCHAR(255) NOT NULL,
    chapter_number INTEGER NOT NULL,
    content TEXT,
    word_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 世界观表
CREATE TABLE IF NOT EXISTS world_views (
    id BIGSERIAL PRIMARY KEY,
    novel_id BIGINT NOT NULL REFERENCES novels(id),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 角色表
CREATE TABLE IF NOT EXISTS characters (
    id BIGSERIAL PRIMARY KEY,
    world_view_id BIGINT NOT NULL REFERENCES world_views(id),
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50),
    attributes jsonb,
    biography TEXT,
    avatar_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 组织表
CREATE TABLE IF NOT EXISTS organizations (
    id BIGSERIAL PRIMARY KEY,
    world_view_id BIGINT NOT NULL REFERENCES world_views(id),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50),
    details jsonb,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 设定表
CREATE TABLE IF NOT EXISTS settings (
    id BIGSERIAL PRIMARY KEY,
    world_view_id BIGINT NOT NULL REFERENCES world_views(id),
    name VARCHAR(255) NOT NULL,
    category VARCHAR(50),
    content jsonb,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 大纲表
CREATE TABLE IF NOT EXISTS outlines (
    id BIGSERIAL PRIMARY KEY,
    novel_id BIGINT NOT NULL REFERENCES novels(id),
    arc_number INTEGER NOT NULL,
    arc_title VARCHAR(200),
    summary TEXT,
    plot_points jsonb,
    parent_id BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 主角表
CREATE TABLE IF NOT EXISTS protagonists (
    id BIGSERIAL PRIMARY KEY,
    world_view_id BIGINT NOT NULL REFERENCES world_views(id),
    name VARCHAR(255) NOT NULL,
    gender VARCHAR(50),
    age VARCHAR(50),
    attributes jsonb,
    background TEXT,
    personality TEXT,
    goals TEXT,
    avatar_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 道具表
CREATE TABLE IF NOT EXISTS items (
    id BIGSERIAL PRIMARY KEY,
    world_view_id BIGINT NOT NULL REFERENCES world_views(id),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50),
    rarity VARCHAR(50),
    attributes jsonb,
    description TEXT,
    effects TEXT,
    image_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 自定义卡片表
CREATE TABLE IF NOT EXISTS custom_cards (
    id BIGSERIAL PRIMARY KEY,
    world_view_id BIGINT NOT NULL REFERENCES world_views(id),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50),
    rarity VARCHAR(50),
    attributes jsonb,
    description TEXT,
    effects TEXT,
    image_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- 创建索引
-- ============================================
CREATE INDEX IF NOT EXISTS idx_novels_user_id ON novels(user_id);
CREATE INDEX IF NOT EXISTS idx_chapters_novel_id ON chapters(novel_id);
CREATE INDEX IF NOT EXISTS idx_world_views_novel_id ON world_views(novel_id);
CREATE INDEX IF NOT EXISTS idx_characters_world_view_id ON characters(world_view_id);
CREATE INDEX IF NOT EXISTS idx_organizations_world_view_id ON organizations(world_view_id);
CREATE INDEX IF NOT EXISTS idx_settings_world_view_id ON settings(world_view_id);
CREATE INDEX IF NOT EXISTS idx_outlines_novel_id ON outlines(novel_id);
CREATE INDEX IF NOT EXISTS idx_protagonists_world_view_id ON protagonists(world_view_id);
CREATE INDEX IF NOT EXISTS idx_items_world_view_id ON items(world_view_id);
CREATE INDEX IF NOT EXISTS idx_custom_cards_world_view_id ON custom_cards(world_view_id);

-- ============================================
-- 插入测试数据
-- ============================================

-- 测试用户 (密码: password123)
INSERT INTO users (username, email, password_hash)
VALUES ('testuser', 'test@example.com', '$2a$10$/cN5ImG6Wu6jfgSEtaEvnu3X/Cb7/hISs5Wf7oK771vdv1duTFD56')
ON CONFLICT (email) DO NOTHING;

-- 测试作品
INSERT INTO novels (user_id, title, description, genre, total_words)
VALUES (1, '测试小说', '这是一个用于测试的示例小说作品', '玄幻', 0)
ON CONFLICT DO NOTHING;

-- 测试章节
INSERT INTO chapters (novel_id, title, chapter_number, content, word_count)
VALUES
(1, '第一章', 1, '这是第一章的内容。主角站在山顶,望着远方的城市...', 50),
(1, '第二章', 2, '这是第二章的内容。主角走进城市,开始了他的冒险...', 50)
ON CONFLICT DO NOTHING;

-- 测试世界观
INSERT INTO world_views (novel_id, name, description)
VALUES (1, '玄幻世界', '一个充满魔法和武道的玄幻世界')
ON CONFLICT DO NOTHING;

-- 测试角色
INSERT INTO characters (world_view_id, name, role, attributes, biography)
VALUES
(1, '李明', '主角', '{"age": 20, "gender": "男", "power_level": "初级"}', '一个普通的山村少年,意外获得了神秘力量'),
(1, '王芳', '配角', '{"age": 18, "gender": "女", "power_level": "中级"}', '来自城市的天才少女,性格开朗')
ON CONFLICT DO NOTHING;

-- 测试组织
INSERT INTO organizations (world_view_id, name, type, details)
VALUES
(1, '青云门', '门派', '{"level": "顶级", "location": "青云山"}'),
(1, '帝国', '国家', '{"name": "大夏帝国", "capital": "京城"}')
ON CONFLICT DO NOTHING;

-- 测试设定
INSERT INTO settings (world_view_id, name, category, content, sort_order)
VALUES
(1, '武道体系', '规则设定', '{"levels": ["初级", "中级", "高级", "大师", "宗师"]}', 0),
(1, '魔法体系', '规则设定', '{"types": ["火系", "水系", "土系", "风系"]}', 1)
ON CONFLICT DO NOTHING;

-- 测试大纲
INSERT INTO outlines (novel_id, arc_number, arc_title, summary, plot_points)
VALUES
(1, 1, '第一卷:觉醒', '主角获得神秘力量,开始修炼之路', '[{"point": "山村生活", "chapter": 1}, {"point": "获得力量", "chapter": 3}]')
ON CONFLICT DO NOTHING;

-- 测试主角
INSERT INTO protagonists (world_view_id, name, gender, age, attributes, background, personality, goals)
VALUES
(1, '李明', '男', '20', '{"力量": 10, "敏捷": 8, "智力": 12}', '一个普通的山村少年,意外获得了神秘力量', '坚韧不拔,善良正直', '成为最强的武者,保护家人和朋友')
ON CONFLICT DO NOTHING;

-- 测试道具
INSERT INTO items (world_view_id, name, type, rarity, attributes, description, effects)
VALUES
(1, '新手剑', '武器', '普通', '{"攻击力": 10, "耐久度": 100}', '一把普通的新手用剑', '增加10点攻击力'),
(1, '修炼丹', '消耗品', '稀有', '{"效果": "增加修炼速度"}', '可以提升修炼速度的丹药', '使用后1小时内修炼速度提升50%')
ON CONFLICT DO NOTHING;

-- 测试自定义卡片
INSERT INTO custom_cards (world_view_id, name, type, rarity, attributes, description, effects)
VALUES
(1, '技能树', '技能', '普通', '{"type": "passive"}', '角色的技能发展路径', '解锁新的技能分支'),
(1, '神秘卷轴', '物品', '史诗', '{"value": 1000}', '一张古老的卷轴,记载着失传的秘术', '使用后可以学习一个随机的高级技能')
ON CONFLICT DO NOTHING;

-- 完成提示
SELECT '数据库初始化完成!' AS message;