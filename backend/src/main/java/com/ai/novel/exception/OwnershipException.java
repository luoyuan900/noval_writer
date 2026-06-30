package com.ai.novel.exception;

/**
 * 数据所有权校验失败时抛出，由 GlobalExceptionHandler 映射为 HTTP 403
 */
public class OwnershipException extends RuntimeException {
    public OwnershipException(String message) {
        super(message);
    }
}
