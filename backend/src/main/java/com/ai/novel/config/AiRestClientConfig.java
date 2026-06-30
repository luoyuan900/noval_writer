package com.ai.novel.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpRequest;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.client.ClientHttpRequestExecution;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.http.client.ClientHttpResponse;
import org.springframework.web.client.RestClient;

import java.io.IOException;
import java.io.InputStream;

/**
 * AI服务专用RestClient配置。
 *
 * 修复DashScope兼容接口返回 Content-Type: application/octet-stream
 * 导致Spring AI OpenAiApi反序列化失败的问题
 * （org.springframework.web.client.RestClientException: Error while extracting
 * response for type [org.springframework.ai.openai.api.OpenAiApi$ChatCompletion]
 * and content type [application/octet-stream]）。
 *
 * 通过拦截器将响应的Content-Type强制改为 application/json。
 */
@Configuration
public class AiRestClientConfig {

    @Bean("aiRestClientBuilder")
    public RestClient.Builder aiRestClientBuilder() {
        return RestClient.builder()
                .requestInterceptor(new ContentTypeFixInterceptor());
    }

    /**
     * 拦截响应，将 application/octet-stream 改为 application/json。
     */
    static class ContentTypeFixInterceptor implements ClientHttpRequestInterceptor {
        @Override
        public ClientHttpResponse intercept(HttpRequest request, byte[] body,
                                            ClientHttpRequestExecution execution) throws IOException {
            ClientHttpResponse response = execution.execute(request, body);
            MediaType contentType = response.getHeaders().getContentType();
            if (contentType != null && MediaType.APPLICATION_OCTET_STREAM.includes(contentType)) {
                return new ContentTypeOverrideResponse(response, MediaType.APPLICATION_JSON);
            }
            return response;
        }
    }

    /**
     * 包装响应，覆盖Content-Type头，确保Spring AI能正确反序列化JSON响应体。
     */
    static class ContentTypeOverrideResponse implements ClientHttpResponse {
        private final ClientHttpResponse delegate;
        private final HttpHeaders headers;

        ContentTypeOverrideResponse(ClientHttpResponse delegate, MediaType contentType) {
            this.delegate = delegate;
            this.headers = new HttpHeaders();
            this.headers.putAll(delegate.getHeaders());
            this.headers.setContentType(contentType);
        }

        @Override
        public HttpHeaders getHeaders() {
            return headers;
        }

        @Override
        public InputStream getBody() throws IOException {
            return delegate.getBody();
        }

        @Override
        public HttpStatusCode getStatusCode() throws IOException {
            return delegate.getStatusCode();
        }

        @Override
        public String getStatusText() throws IOException {
            return delegate.getStatusText();
        }

        @Override
        public void close() {
            delegate.close();
        }
    }
}
