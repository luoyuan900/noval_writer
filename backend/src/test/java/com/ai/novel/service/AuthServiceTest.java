package com.ai.novel.service;

import com.ai.novel.config.JwtTokenUtil;
import com.ai.novel.dto.AuthResponse;
import com.ai.novel.dto.LoginRequest;
import com.ai.novel.dto.RegisterRequest;
import com.ai.novel.entity.User;
import com.ai.novel.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

/**
 * AuthService 单元测试。
 * 使用纯 Mockito，不加载 Spring Context，避免 Spring AI 自动配置导致的上下文加载失败。
 */
@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private JwtTokenUtil jwtTokenUtil;

    @Mock
    private UserDetailsServiceImpl userDetailsService;

    @InjectMocks
    private AuthService authService;

    private static final String EMAIL = "test@example.com";
    private static final String USERNAME = "testuser";
    private static final String RAW_PASSWORD = "password123";
    private static final String ENCODED_PASSWORD = "encoded-password-hash";
    private static final String JWT_TOKEN = "jwt-token-value";

    @BeforeEach
    void setUp() {
        // 重置 mock 状态，确保测试之间互不影响
        reset(userRepository, passwordEncoder, authenticationManager, jwtTokenUtil, userDetailsService);
    }

    @Test
    void register_success_returnsAuthResponseWithToken() {
        // Arrange
        RegisterRequest request = new RegisterRequest();
        request.setUsername(USERNAME);
        request.setEmail(EMAIL);
        request.setPassword(RAW_PASSWORD);

        when(userRepository.existsByEmail(EMAIL)).thenReturn(false);
        when(userRepository.existsByUsername(USERNAME)).thenReturn(false);
        when(passwordEncoder.encode(RAW_PASSWORD)).thenReturn(ENCODED_PASSWORD);

        // 模拟 save 后给 user 分配 id（模拟 JPA @GeneratedValue 行为）
        doAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(1L);
            return saved;
        }).when(userRepository).save(any(User.class));

        UserDetails mockUserDetails = mock(UserDetails.class);
        when(userDetailsService.loadUserByUsername(EMAIL)).thenReturn(mockUserDetails);
        when(jwtTokenUtil.generateToken(mockUserDetails)).thenReturn(JWT_TOKEN);

        // Act
        AuthResponse response = authService.register(request);

        // Assert
        assertNotNull(response);
        assertNotNull(response.getUser());
        assertEquals(1L, response.getUser().getId());
        assertEquals(USERNAME, response.getUser().getUsername());
        assertEquals(EMAIL, response.getUser().getEmail());
        assertEquals(JWT_TOKEN, response.getToken());

        // Verify
        verify(userRepository).existsByEmail(EMAIL);
        verify(userRepository).existsByUsername(USERNAME);
        verify(passwordEncoder).encode(RAW_PASSWORD);
        verify(userRepository).save(argThat(u ->
                USERNAME.equals(u.getUsername()) &&
                EMAIL.equals(u.getEmail()) &&
                ENCODED_PASSWORD.equals(u.getPasswordHash())
        ));
        verify(userDetailsService).loadUserByUsername(EMAIL);
        verify(jwtTokenUtil).generateToken(mockUserDetails);
    }

    @Test
    void register_emailAlreadyExists_throwsRuntimeException() {
        // Arrange
        RegisterRequest request = new RegisterRequest();
        request.setUsername(USERNAME);
        request.setEmail(EMAIL);
        request.setPassword(RAW_PASSWORD);

        when(userRepository.existsByEmail(EMAIL)).thenReturn(true);

        // Act & Assert
        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> authService.register(request));
        assertEquals("邮箱已被注册", ex.getMessage());

        // Verify：邮箱已存在时应立即抛出，不应继续后续流程
        verify(userRepository).existsByEmail(EMAIL);
        verify(userRepository, never()).existsByUsername(anyString());
        verify(passwordEncoder, never()).encode(anyString());
        verify(userRepository, never()).save(any(User.class));
        verify(userDetailsService, never()).loadUserByUsername(anyString());
        verify(jwtTokenUtil, never()).generateToken(any());
    }

    @Test
    void register_usernameAlreadyExists_throwsRuntimeException() {
        // Arrange
        RegisterRequest request = new RegisterRequest();
        request.setUsername(USERNAME);
        request.setEmail(EMAIL);
        request.setPassword(RAW_PASSWORD);

        when(userRepository.existsByEmail(EMAIL)).thenReturn(false);
        when(userRepository.existsByUsername(USERNAME)).thenReturn(true);

        // Act & Assert
        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> authService.register(request));
        assertEquals("用户名已被使用", ex.getMessage());

        // Verify
        verify(userRepository).existsByEmail(EMAIL);
        verify(userRepository).existsByUsername(USERNAME);
        verify(passwordEncoder, never()).encode(anyString());
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void login_success_returnsAuthResponseWithToken() {
        // Arrange
        LoginRequest request = new LoginRequest();
        request.setEmail(EMAIL);
        request.setPassword(RAW_PASSWORD);

        // authenticationManager.authenticate(...) 在成功场景下返回一个 Authentication 对象（这里不关心具体内容）
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenReturn(mock(UsernamePasswordAuthenticationToken.class));

        UserDetails mockUserDetails = mock(UserDetails.class);
        when(userDetailsService.loadUserByUsername(EMAIL)).thenReturn(mockUserDetails);

        User user = new User();
        user.setId(1L);
        user.setUsername(USERNAME);
        user.setEmail(EMAIL);
        user.setPasswordHash(ENCODED_PASSWORD);
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user));

        when(jwtTokenUtil.generateToken(mockUserDetails)).thenReturn(JWT_TOKEN);

        // Act
        AuthResponse response = authService.login(request);

        // Assert
        assertNotNull(response);
        assertNotNull(response.getUser());
        assertEquals(1L, response.getUser().getId());
        assertEquals(USERNAME, response.getUser().getUsername());
        assertEquals(EMAIL, response.getUser().getEmail());
        assertEquals(JWT_TOKEN, response.getToken());

        // Verify
        verify(authenticationManager).authenticate(any(UsernamePasswordAuthenticationToken.class));
        verify(userDetailsService).loadUserByUsername(EMAIL);
        verify(userRepository).findByEmail(EMAIL);
        verify(jwtTokenUtil).generateToken(mockUserDetails);
    }

    @Test
    void login_userNotFoundAfterAuth_throwsRuntimeException() {
        // Arrange：极端场景——认证通过但数据库查不到用户（理论上不应发生，但代码有防御性处理）
        LoginRequest request = new LoginRequest();
        request.setEmail(EMAIL);
        request.setPassword(RAW_PASSWORD);

        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenReturn(mock(UsernamePasswordAuthenticationToken.class));
        when(userDetailsService.loadUserByUsername(EMAIL)).thenReturn(mock(UserDetails.class));
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.empty());

        // Act & Assert
        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> authService.login(request));
        assertEquals("用户不存在", ex.getMessage());

        // Verify：未找到用户时不应生成 token
        verify(jwtTokenUtil, never()).generateToken(any());
    }
}
