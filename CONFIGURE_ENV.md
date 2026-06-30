# 环境变量配置指南 - E:\devtools

## 安装路径确认

根据检测结果,你的安装路径为:

| 组件 | 安装路径 |
|------|----------|
| **JDK 21** | `E:\devtools\jdk-21.0.10` |
| **Maven 3.9.16** | `E:\devtools\apache-maven-3.9.16` |

---

## 手动配置环境变量步骤

### 步骤1: 打开环境变量设置

1. 按 `Win + R`,输入 `sysdm.cpl`,按回车
2. 点击 **高级** 标签
3. 点击 **环境变量** 按钮

或者:
1. 右键点击 **此电脑** → **属性**
2. 点击 **高级系统设置**
3. 点击 **环境变量**

---

### 步骤2: 配置 JAVA_HOME

在 **系统变量** 区域:

1. 点击 **新建**
2. 输入:
   ```
   变量名: JAVA_HOME
   变量值: E:\devtools\jdk-21.0.10
   ```
3. 点击 **确定**

---

### 步骤3: 配置 MAVEN_HOME

在 **系统变量** 区域:

1. 点击 **新建**
2. 输入:
   ```
   变量名: MAVEN_HOME
   变量值: E:\devtools\apache-maven-3.9.16
   ```
3. 点击 **确定**

---

### 步骤4: 配置 PATH

在 **系统变量** 区域:

1. 找到 **Path** 变量,点击 **编辑**
2. 点击 **新建**,添加以下两个路径:
   ```
   E:\devtools\jdk-21.0.10\bin
   E:\devtools\apache-maven-3.9.16\bin
   ```
3. **重要**: 将这两个路径移动到列表的最前面
4. 点击 **确定**

---

### 步骤5: 保存并关闭

1. 点击 **确定** 关闭环境变量窗口
2. 点击 **确定** 关闭系统属性窗口

---

## 验证配置

### 重要提示

**必须关闭当前所有命令行窗口,打开新窗口才能生效!**

### 验证步骤

1. 按 `Win + R`,输入 `cmd`,按回车(打开新的CMD窗口)
2. 运行以下命令:

```cmd
java -version
```

预期输出:
```
java version "21.0.10" 2025-01-18 LTS
Java(TM) SE Runtime Environment (build 21.0.10+9-LTS-238)
Java HotSpot(TM) 64-Bit Server VM (build 21.0.10+9-LTS-238, mixed mode, sharing)
```

3. 运行以下命令:

```cmd
mvn --version
```

预期输出:
```
Apache Maven 3.9.16 (2e2b9fddda4b155ebf8000e807eb73fd829a51d5)
Maven home: E:\devtools\apache-maven-3.9.16
Java version: 21.0.10, vendor: Oracle Corporation
Java home: E:\devtools\jdk-21.0.10
```

---

## 快速验证脚本

如果验证成功,可以运行以下脚本快速检查:

```cmd
scripts\check-env.bat
```

---

## 启动应用

环境配置完成后,运行以下命令启动应用:

```cmd
scripts\start-all.bat
```

---

## 常见问题

### Q1: 环境变量不生效

**解决方案**:
1. 确保关闭了所有旧的命令行窗口
2. 打开新的CMD或PowerShell窗口
3. 如果仍不生效,重启电脑

### Q2: java -version 显示旧版本

**解决方案**:
1. 检查 Path 变量中 `E:\devtools\jdk-21.0.10\bin` 是否在最前面
2. 删除或移动其他 Java 版本的路径
3. 重启命令行窗口

### Q3: mvn 命令找不到

**解决方案**:
1. 检查 MAVEN_HOME 是否正确设置为 `E:\devtools\apache-maven-3.9.16`
2. 检查 Path 是否包含 `E:\devtools\apache-maven-3.9.16\bin`
3. 重启命令行窗口

---

## 配置总结

配置完成后,你的环境变量应该如下:

| 变量名 | 变量值 |
|--------|--------|
| JAVA_HOME | E:\devtools\jdk-21.0.10 |
| MAVEN_HOME | E:\devtools\apache-maven-3.9.16 |
| Path (新增) | E:\devtools\jdk-21.0.10\bin |
| Path (新增) | E:\devtools\apache-maven-3.9.16\bin |

---

## 下一步

1. ✅ 配置环境变量(按上述步骤)
2. ✅ 验证安装(打开新CMD窗口运行 `java -version` 和 `mvn --version`)
3. ✅ 启动应用(运行 `scripts\start-all.bat`)
4. ✅ 访问 http://localhost:3000

---

## 时间估算

- 配置环境变量: 2-3分钟
- 验证安装: 1分钟
- 启动应用: 5分钟
- **总计**: 约10分钟

---

## 应用运行时环境变量

以下环境变量用于后端应用运行时配置,需在启动后端前设置(可在系统环境变量或启动脚本中配置)。

### DASHSCOPE_API_KEY

- **用途**: 阿里云 DashScope (通义千问) API Key,用于 Spring AI 调用云端大模型
- **必填**: 是(若需使用 OpenAI/DashScope 提供商)
- **获取方式**: 见 `AGENTS.md` 中"阿里云 DashScope (通义千问)"章节
  1. 访问 https://dashscope.console.aliyun.com/
  2. 开通 DashScope 服务
  3. 创建 API Key
- **配置位置**: `application.yml` 中 `spring.ai.openai.api-key` 通过 `${DASHSCOPE_API_KEY}` 引用
- **示例**:
  ```
  DASHSCOPE_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
  ```

### JWT_SECRET

- **用途**: JWT 签名密钥,用于用户认证 Token 的签发与校验
- **必填**: 生产环境必须设置;开发环境若未设置则使用 `application.yml` 中的默认占位值
- **要求**: 生产环境必须设置为足够长度的随机字符串(建议 32 字符以上),不要使用默认值
- **配置位置**: `application.yml` 中 `jwt.secret` 通过 `${JWT_SECRET:your-secret-key-change-this-in-production}` 引用
- **示例**:
  ```
  JWT_SECRET=your-random-secret-string-at-least-32-chars-long
  ```

### JWT 过期与自动续期（可选）

- **用途**: 控制 JWT Token 的过期时间与自动续期阈值,实现"滑动会话"效果（用户活跃使用期间不会过期）
- **配置位置**: `application.yml` 中 `jwt.expiration` 与 `jwt.refresh-threshold`
- **默认值**:
  - `jwt.expiration`: 86400000 (24 小时,毫秒)
  - `jwt.refresh-threshold`: 3600000 (1 小时,毫秒) — 剩余时间小于此值时,后端自动下发新 Token
- **工作原理**: 每次请求时,后端检查 Token 剩余有效期;若小于 `refresh-threshold`,则在响应头 `New-Token` 中返回新 Token,前端自动替换旧 Token
- **自定义示例** (`application.yml`):
  ```yaml
  jwt:
    expiration: 86400000        # 24 小时
    refresh-threshold: 7200000  # 2 小时 — 剩余不足 2 小时时自动续期
  ```

### NOVEL_CORS_ALLOWED_ORIGINS (可选)

- **用途**: CORS 跨域允许的前端来源地址,支持逗号分隔配置多个来源
- **必填**: 否,默认值为 `http://localhost:3000`
- **配置位置**: `application.yml` 中 `novel.cors.allowed-origins` 通过 `${NOVEL_CORS_ALLOWED_ORIGINS:http://localhost:3000}` 引用
- **示例**:
  ```
  # 单个来源
  NOVEL_CORS_ALLOWED_ORIGINS=http://localhost:3000

  # 多个来源(逗号分隔)
  NOVEL_CORS_ALLOWED_ORIGINS=http://localhost:3000,https://example.com,http://localhost:8080
  ```