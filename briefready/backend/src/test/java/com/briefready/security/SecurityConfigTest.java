package com.briefready.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.DefaultCsrfToken;

import jakarta.servlet.http.Cookie;

class SecurityConfigTest {
    @Test
    void csrfCookieSupportsCrossSiteSecureRequestsWhenConfigured() {
        CookieCsrfTokenRepository repository = new SecurityConfig().csrfTokenRepository("None", true);
        MockHttpServletResponse response = new MockHttpServletResponse();

        repository.saveToken(
            new DefaultCsrfToken("X-XSRF-TOKEN", "_csrf", "test-token"),
            new MockHttpServletRequest(),
            response
        );

        Cookie cookie = response.getCookies()[0];
        assertNotNull(cookie);
        assertEquals("None", cookie.getAttribute("SameSite"));
        assertTrue(cookie.getSecure());
    }
}
