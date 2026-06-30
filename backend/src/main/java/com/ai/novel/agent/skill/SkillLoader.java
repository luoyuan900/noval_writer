package com.ai.novel.agent.skill;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.core.io.support.ResourcePatternResolver;
import org.springframework.stereotype.Component;
import org.yaml.snakeyaml.Yaml;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Skill 加载器：从文件系统扫描 .md 文件，解析 YAML frontmatter + Markdown 正文。
 *
 * 职责：
 *  - 启动时若 skill 文件夹不存在，创建并把 classpath:skills/*.md 复制过去
 *  - 扫描文件夹下所有 .md 文件，解析为 {@link SkillDefinition}
 *  - 校验必填字段 name/description/when_to_use，缺失则 warn 日志并跳过
 *  - 提供 {@link #load()} 与 {@link #reload()} 方法
 */
@Component
public class SkillLoader {

    private static final Logger log = LoggerFactory.getLogger(SkillLoader.class);

    private static final String CLASSPATH_SKILLS_PATTERN = "classpath:skills/*.md";

    private final ResourcePatternResolver resourceResolver = new PathMatchingResourcePatternResolver();

    /**
     * Skill 文件夹路径。默认 ${user.home}/.skills。
     */
    @Value("${novel.ai.skill.folder:${user.home}/.skills}")
    private String skillFolder;

    /**
     * 加载所有 Skill 定义。
     * 若文件夹不存在，先初始化（创建 + 复制 classpath 默认 Skill）。
     */
    public List<SkillDefinition> load() {
        Path folder = resolveFolder();
        ensureFolderInitialized(folder);

        List<SkillDefinition> skills = new ArrayList<>();
        File[] files = folder.toFile().listFiles((dir, name) -> name.endsWith(".md"));
        if (files == null || files.length == 0) {
            log.warn("Skill 文件夹下未找到任何 .md 文件: {}", folder);
            return skills;
        }

        for (File file : files) {
            try {
                SkillDefinition def = parseFile(file.toPath());
                if (def != null) {
                    skills.add(def);
                }
            } catch (Exception ex) {
                log.warn("解析 Skill 文件失败，跳过: file={}, error={}", file.getAbsolutePath(), ex.getMessage());
            }
        }
        log.info("Skill 加载完成: 共 {} 个, folder={}", skills.size(), folder);
        return skills;
    }

    /**
     * 重新加载所有 Skill 定义。
     */
    public List<SkillDefinition> reload() {
        log.info("重新加载 Skill...");
        return load();
    }

    // ============================================
    // 内部实现
    // ============================================

    private Path resolveFolder() {
        String expanded = skillFolder.replace("${user.home}", System.getProperty("user.home"));
        return Paths.get(expanded);
    }

    /**
     * 确保文件夹存在；不存在则创建并复制 classpath:skills/*.md 默认文件。
     */
    private void ensureFolderInitialized(Path folder) {
        if (Files.exists(folder) && Files.isDirectory(folder)) {
            return;
        }
        try {
            Files.createDirectories(folder);
            log.info("已创建 Skill 文件夹: {}", folder);
        } catch (IOException ex) {
            log.error("创建 Skill 文件夹失败: {}", folder, ex);
            return;
        }
        copyDefaultSkills(folder);
    }

    private void copyDefaultSkills(Path folder) {
        try {
            Resource[] resources = resourceResolver.getResources(CLASSPATH_SKILLS_PATTERN);
            int copied = 0;
            for (Resource res : resources) {
                String filename = res.getFilename();
                if (filename == null) {
                    continue;
                }
                Path target = folder.resolve(filename);
                if (Files.exists(target)) {
                    continue;
                }
                try (InputStream in = res.getInputStream()) {
                    Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
                    copied++;
                }
            }
            log.info("已复制 {} 个默认 Skill 文件到: {}", copied, folder);
        } catch (Exception ex) {
            log.warn("复制默认 Skill 文件失败: {}", ex.getMessage());
        }
    }

    /**
     * 解析单个 .md 文件为 SkillDefinition。
     * 文件格式：YAML frontmatter（--- 包裹）+ Markdown 正文。
     */
    @SuppressWarnings("unchecked")
    SkillDefinition parseFile(Path file) throws IOException {
        String content = Files.readString(file, StandardCharsets.UTF_8);
        String fileName = file.getFileName() != null ? file.getFileName().toString() : file.toString();

        FrontmatterSplit split = splitFrontmatter(content);
        Map<String, Object> meta;
        try {
            Yaml yaml = new Yaml();
            meta = split.frontmatter == null || split.frontmatter.isBlank()
                    ? Collections.emptyMap()
                    : yaml.load(split.frontmatter);
        } catch (Exception ex) {
            log.warn("Skill YAML frontmatter 解析失败: file={}, error={}", fileName, ex.getMessage());
            return null;
        }
        if (meta == null) {
            meta = Collections.emptyMap();
        }

        String name = asString(meta.get("name"));
        String description = asString(meta.get("description"));
        String whenToUse = asString(meta.get("when_to_use"));
        String outputFormat = asString(meta.get("output_format"));

        // 校验必填字段
        if (isBlank(name) || isBlank(description) || isBlank(whenToUse)) {
            log.warn("Skill 必填字段缺失(name/description/when_to_use)，跳过: file={}", fileName);
            return null;
        }

        Map<String, String> inputSchema = new LinkedHashMap<>();
        Object rawSchema = meta.get("input_schema");
        if (rawSchema instanceof Map) {
            for (Map.Entry<Object, Object> e : ((Map<Object, Object>) rawSchema).entrySet()) {
                inputSchema.put(String.valueOf(e.getKey()),
                        e.getValue() == null ? "string" : String.valueOf(e.getValue()));
            }
        }

        SkillDefinition def = new SkillDefinition();
        def.setName(name);
        def.setDescription(description);
        def.setWhenToUse(whenToUse);
        def.setOutputFormat(outputFormat);
        def.setInputSchema(inputSchema);
        def.setPromptTemplate(split.body);
        def.setFilePath(file.toAbsolutePath().toString());
        return def;
    }

    /**
     * 分割 YAML frontmatter 与 Markdown 正文。
     * frontmatter 以 --- 开头，到下一个 --- 结束；之后为正文。
     */
    private FrontmatterSplit splitFrontmatter(String content) {
        FrontmatterSplit result = new FrontmatterSplit();
        if (content == null || content.isBlank()) {
            return result;
        }
        String trimmed = content;
        // 去除行首空白以检测 ---
        int firstLineEnd = trimmed.indexOf('\n');
        String firstLine = firstLineEnd < 0 ? trimmed : trimmed.substring(0, firstLineEnd).trim();
        if (!"---".equals(firstLine)) {
            // 无 frontmatter，整体作为正文
            result.body = content.trim();
            return result;
        }
        // 找下一个 ---
        int startIdx = firstLineEnd < 0 ? trimmed.length() : firstLineEnd + 1;
        int endIdx = trimmed.indexOf("\n---", startIdx);
        if (endIdx < 0) {
            // 未闭合 frontmatter，整体作为正文
            result.body = content.trim();
            return result;
        }
        result.frontmatter = trimmed.substring(startIdx, endIdx);
        int bodyStart = endIdx + "\n---".length();
        String body = bodyStart < trimmed.length() ? trimmed.substring(bodyStart) : "";
        result.body = body.replaceFirst("^\\s*\\n", "").trim();
        return result;
    }

    private String asString(Object obj) {
        return obj == null ? null : String.valueOf(obj);
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    private static class FrontmatterSplit {
        String frontmatter;
        String body = "";
    }
}
