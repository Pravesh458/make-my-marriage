package com.makemymarriage.auth;

import java.util.function.Supplier;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRequestHandler;
import org.springframework.security.web.csrf.XorCsrfTokenRequestAttributeHandler;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.AndRequestMatcher;
import org.springframework.security.web.util.matcher.DispatcherTypeRequestMatcher;
import tools.jackson.databind.ObjectMapper;

@Configuration(proxyBeanMethods = false)
public class SecurityConfiguration {
	private static final String[] PUBLIC_PAGES = {"/", "/index.html", "/login", "/register", "/assets/**"};
	private static final String CSRF_HEADER = "X-CSRF-TOKEN";

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http, ObjectMapper json) throws Exception {
		var errors = new SecurityErrorResponses(json);
		var csrfTokens = new CookieCsrfTokenRepository();
		csrfTokens.setHeaderName(CSRF_HEADER);
		csrfTokens.setCookiePath("/api/v1");
		csrfTokens.setCookieCustomizer(cookie -> cookie.sameSite("Lax"));

		return http
			.authorizeHttpRequests(access -> access
				.requestMatchers(new AndRequestMatcher(new DispatcherTypeRequestMatcher(DispatcherType.ERROR),
						PathPatternRequestMatcher.withDefaults().matcher("/error"))).permitAll()
				.requestMatchers(HttpMethod.GET, PUBLIC_PAGES).permitAll()
				.requestMatchers(HttpMethod.HEAD, PUBLIC_PAGES).permitAll()
				.requestMatchers(HttpMethod.GET, "/api/v1/connectivity", "/api/v1/auth/csrf").permitAll()
				.anyRequest().authenticated())
			.sessionManagement(sessions -> sessions.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
			.requestCache(AbstractHttpConfigurer::disable)
			.formLogin(AbstractHttpConfigurer::disable)
			.httpBasic(AbstractHttpConfigurer::disable)
			.logout(AbstractHttpConfigurer::disable)
			.exceptionHandling(exceptions -> exceptions
				.authenticationEntryPoint(errors::authenticationRequired)
				.accessDeniedHandler(errors::accessDenied))
			.csrf(csrf -> csrf.csrfTokenRepository(csrfTokens)
				.csrfTokenRequestHandler(new HeaderCsrfTokenHandler()))
			.build();
	}

	@Bean
	PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder();
	}

	private static final class HeaderCsrfTokenHandler implements CsrfTokenRequestHandler {
		private final XorCsrfTokenRequestAttributeHandler maskedTokens = new XorCsrfTokenRequestAttributeHandler();

		@Override
		public void handle(HttpServletRequest request, HttpServletResponse response, Supplier<CsrfToken> token) {
			maskedTokens.handle(request, response, token);
		}

		@Override
		public String resolveCsrfTokenValue(HttpServletRequest request, CsrfToken token) {
			if (request.getHeader(token.getHeaderName()) == null) {
				return null;
			}
			return maskedTokens.resolveCsrfTokenValue(request, token);
		}
	}
}
