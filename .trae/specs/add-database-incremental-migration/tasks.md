# Tasks

- [x] Task 1: 添加 Flyway 依赖与配置
  - [x] SubTask 1.1: 在 `backend/pom.xml` 的 dependencies 中添加 `flyway-core` 依赖（Spring Boot 会自动管理版本，无需指定 version）
  - [x] SubTask 1.2: ~~在 `backend/pom.xml` 添加 `flyway-database-postgresql` 依赖~~（注：Spring Boot 3.2.0 自带 Flyway 9.22.3，PostgreSQL 支持内置于 flyway-core，无需额外模块）
  - [x] SubTask 1.3: 在 `backend/src/main/resources/application.yml` 的 `spring:` 下新增 `flyway:` 配置块：
    - `enabled: true`
    - `locations: classpath:db/migration`
    - `baseline-on-migrate: true`（对已有数据库建立基线）
    - `baseline-version: 0`
    - `validate-on-migrate: true`（校验已执行脚本一致性）
  - [x] SubTask 1.4: 将 `spring.jpa.hibernate.ddl-auto` 从 `update` 改为 `validate`
  - 验证：`mvn compile` 通过，依赖正确解析

- [x] Task 2: 创建迁移脚本目录与基线脚本
  - [x] SubTask 2.1: 新建目录 `backend/src/main/resources/db/migration/`
  - [x] SubTask 2.2: 新建 `V1__init_baseline.sql`：基线脚本，仅含注释说明
  - [x] SubTask 2.3: 新建 `V2__create_chapter_analysis_table.sql`：CREATE TABLE IF NOT EXISTS + ALTER COLUMN IF NOT EXISTS + 唯一约束
  - 验证：脚本文件存在，命名符合 V{N}__{desc}.sql 约定

- [x] Task 3: 验证启动与迁移执行
  - [x] SubTask 3.1: 启动后端应用，日志确认 Flyway baseline + 执行 V1、V2（首次启动已验证）
  - [x] SubTask 3.2: 再次启动，日志显示 "Schema is up to date. No migration necessary."（已验证）
  - [x] SubTask 3.3: Hibernate validate 模式通过（无 SchemaManagementException，已验证）
  - [x] SubTask 3.4: 新增增量脚本后启动能自动执行（V3 已验证，最终保留为正式索引迁移脚本）
  - 验证：启动日志正常，flyway_schema_history 表记录正确

# Task Dependencies
- Task 2 依赖 Task 1（需要配置好 Flyway 才能放脚本）
- Task 3 依赖 Task 1 + Task 2
