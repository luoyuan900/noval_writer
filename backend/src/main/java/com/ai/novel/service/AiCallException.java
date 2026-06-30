package com.ai.novel.service;

/**
 * AI 调用异常。
 *
 * 包含以下信息：
 * - userMessage: 面向用户的友好错误信息
 * - modelName: 出错的模型名
 * - cause: 原始异常
 */
public class AiCallException extends RuntimeException {

    private final String modelName;

    public AiCallException(String userMessage, String modelName, Throwable cause) {
        super(userMessage, cause);
        this.modelName = modelName;
    }

    public String getModelName() {
        return modelName;
    }

    public String getUserMessage() {
        return getMessage();
    }
}
