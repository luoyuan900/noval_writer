# 数据库增量 SQL 脚本自动执行 Spec

## Why
当前项目使用 `spring.jpa.hibernate.ddl-auto: update`，仅能根据实体变更自动建表/加列，无法处理数据修改、列重命名、类型变更、索引调整、种子数据等增量变更。开发者只能手动执行 SQL 或重启时清库重建，导致数据库结构变更难以追踪、难以在多环境同步。需要一套增量 SQL 脚本机制：每次有数据库或数据改动时新增一个脚本，应用启动时自动检测并执行未运行的脚本，保证数据库 schema 与数据按版本顺序演进。

## What Changes
- 引入 **Flyway** 数据库迁移框架（Spring Boot 官方推荐，零代码集成）
- 在 `pom.xml` 添加 `flyway-core` 依赖
- 在 `application.yml` 配置 Flyway：启用、指定脚本目录、配置 baseline（因现有数据库已有表，需 baseline 让 Flyway 从当前状态开始）
- 新建脚本目录 `backend/src/main/resources/db/migration/`，放置增量 SQL 脚本
- 脚本命名遵循 Flyway 约定：`V{版本号}__{描述}.sql`（如 `V1__init_baseline.sql`、`V2__add_chapter_analysis_table.sql`）
- 配置 Flyway `baseline-on-migrate: true` + `baseline-version: 0`，使首次运行时对已有数据库建立基线，不破坏现有数据
- 调整 Hibernate `ddl-auto` 为 `validate`（由 Flyway 接管 schema 管理），但保留可配置开关以便开发期回退
- 提供一份初始基线脚本 `V1__init_baseline.sql`（可由现有数据库导出，或留空仅作基线标记，后续变更从 V2 开始）

## Impact
- Affected specs: 无直接影响其他业务 spec，但后续所有涉及数据库变更的 spec 都应通过新增迁移脚本实现
- Affected code:
  - `backend/pom.xml`：新增 flyway-core 依赖
  - `backend/src/main/resources/application.yml`：新增 spring.flyway 配置块；调整 spring.jpa.hibernate.ddl-auto
  - `backend/src/main/resources/db/migration/`：新建目录与初始脚本
- 数据库：新增 `flyway_schema_history` 表（Flyway 自动创建，记录已执行脚本版本）
- 运行时：应用启动时 Flyway 在 Hibernate 初始化之前执行迁移

## ADDED Requirements

### Requirement: 增量 SQL 脚本自动执行
系统 SHALL 在应用启动时自动检测并执行未运行的增量 SQL 脚本，按版本号顺序应用。

#### Scenario: 首次启动已有数据库
- **WHEN** 应用首次启动且数据库已存在表（无 flyway_schema_history 表）
- **THEN** Flyway 对当前数据库建立基线（baseline-version=0）
- **AND** 执行所有版本 > 0 的未运行脚本
- **AND** 不破坏现有数据

#### Scenario: 后续启动无新脚本
- **WHEN** 应用启动且无新增 SQL 脚本
- **THEN** Flyway 检测后跳过，正常启动应用

#### Scenario: 新增增量脚本后启动
- **WHEN** 开发者在 `db/migration/` 新增一个 `V{N}__desc.sql` 脚本后启动应用
- **THEN** Flyway 自动检测并执行该脚本
- **AND** 在 `flyway_schema_history` 表记录执行结果
- **AND** 应用正常启动

#### Scenario: 脚本执行失败
- **WHEN** 某个迁移脚本执行失败（SQL 语法错误等）
- **THEN** 应用启动中止，日志输出失败原因
- **AND** 已执行的脚本不受影响（Flyway 事务保证）

### Requirement: 脚本命名约定
增量 SQL 脚本 SHALL 遵循 Flyway 命名约定：`V{版本号}__{描述}.sql`，版本号全局唯一且递增。

#### Scenario: 命名格式
- **WHEN** 开发者新增脚本
- **THEN** 文件名格式为 `V{数字}__{下划线分隔的描述}.sql`
- **AND** 版本号大于当前最大版本号
- **AND** 描述部分用下划线分隔单词（如 `V2__add_user_avatar_column.sql`）

### Requirement: 基线脚本
系统 SHALL 提供一个初始基线脚本 `V1__init_baseline.sql`，作为迁移历史的起点。

#### Scenario: 基线脚本内容
- **WHEN** 应用首次运行 Flyway
- **THEN** V1 脚本被执行（若数据库已有表，可选择留空或包含 CREATE TABLE IF NOT EXISTS 语句）
- **AND** 后续变更从 V2 开始递增

## MODIFIED Requirements

### Requirement: 数据库 Schema 管理
原由 Hibernate `ddl-auto: update` 管理 schema，现 SHALL 改为 Flyway 管理。Hibernate `ddl-auto` 调整为 `validate`（启动时校验实体与数据库一致性，不自动修改 schema）。开发期可通过配置回退为 `update`，但生产环境必须使用 Flyway。

### Requirement: 数据库变更流程
开发者修改实体或需要数据变更时，SHALL 新增一个 Flyway 迁移脚本而非依赖 Hibernate 自动更新。新增实体字段时需同时：① 修改实体类 ② 新增迁移脚本添加对应列。
