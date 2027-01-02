package com.makemymarriage.auth;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestComponent;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(AuthenticationFoundationTests.ProtectedApi.class)
class AuthenticationFoundationTests {
	private static final String CSRF_ENDPOINT = "/api/v1/auth/csrf";
	private static final String CSRF_HEADER = "X-CSRF-TOKEN";
	private static final String PROTECTED_ENDPOINT = "/api/v1/auth/test-only";

	@Autowired
	private MockMvc mvc;

	@Autowired
	private ObjectMapper json;

	@Autowired
	private PasswordEncoder passwordEncoder;

	@Autowired
	private ApplicationContext context;

	@Test
	void protectsNewHandlersWithoutAddingThemToConfiguration() throws Exception {
		mvc.perform(get(PROTECTED_ENDPOINT))
			.andExpect(status().isUnauthorized())
			.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
			.andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"))
			.andExpect(jsonPath("$.message").isNotEmpty())
			.andExpect(jsonPath("$.fieldErrors").isEmpty())
			.andExpect(jsonPath("$.requestId").isNotEmpty());

		mvc.perform(get(PROTECTED_ENDPOINT).with(user("test-account")))
			.andExpect(status().isOk());
	}

	@Test
	void authenticatesUnknownApiRequestsBeforeResolvingTheRoute() throws Exception {
		String unknownEndpoint = "/api/v1/auth/unmapped";

		mvc.perform(get(unknownEndpoint))
			.andExpect(status().isUnauthorized())
			.andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));

		mvc.perform(get(unknownEndpoint).with(user("test-account")))
			.andExpect(status().isNotFound());
	}

	@Test
	void returnsContractTokenAndAcceptsItWithoutCreatingASession() throws Exception {
		var issued = mvc.perform(get(CSRF_ENDPOINT).secure(true))
			.andExpect(status().isOk())
			.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
			.andExpect(header().string("Cache-Control", "no-store"))
			.andExpect(jsonPath("$.data.headerName").value(CSRF_HEADER))
			.andExpect(jsonPath("$.data.token").isNotEmpty())
			.andReturn();

		var body = json.readTree(issued.getResponse().getContentAsString());
		assertThat(body.size()).isEqualTo(1);
		assertThat(body.path("data").size()).isEqualTo(2);
		String token = body.path("data").path("token").stringValue();
		Cookie cookie = issued.getResponse().getCookie("XSRF-TOKEN");
		assertThat(cookie).isNotNull();
		assertThat(cookie.isHttpOnly()).isTrue();
		assertThat(cookie.getSecure()).isTrue();
		assertThat(cookie.getPath()).isEqualTo("/api/v1");
		assertThat(cookie.getDomain()).isNull();
		assertThat(cookie.getAttribute("SameSite")).isEqualTo("Lax");
		assertThat(token).isNotEqualTo(cookie.getValue());
		assertThat(issued.getRequest().getSession(false)).isNull();
		assertThat(issued.getResponse().getCookie("JSESSIONID")).isNull();

		var accepted = mvc.perform(post(PROTECTED_ENDPOINT).with(user("test-account"))
				.secure(true).cookie(cookie).header(CSRF_HEADER, token))
			.andExpect(status().isNoContent())
			.andReturn();
		assertThat(accepted.getRequest().getSession(false)).isNull();

		mvc.perform(post(PROTECTED_ENDPOINT).secure(true).cookie(cookie).header(CSRF_HEADER, token))
			.andExpect(status().isUnauthorized());

		mvc.perform(post(PROTECTED_ENDPOINT).with(user("test-account"))
				.secure(true).cookie(cookie).header("X-XSRF-TOKEN", token))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("INVALID_CSRF_TOKEN"));

		mvc.perform(post(PROTECTED_ENDPOINT).with(user("test-account"))
				.secure(true).cookie(cookie).header(CSRF_HEADER, "invalid-token"))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("INVALID_CSRF_TOKEN"));

		mvc.perform(post(PROTECTED_ENDPOINT).with(user("test-account"))
				.secure(true).cookie(cookie).param("_csrf", token))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("INVALID_CSRF_TOKEN"));
	}

	@Test
	void rejectsMissingCsrfTokenWithoutCreatingASession() throws Exception {
		var denied = mvc.perform(post(PROTECTED_ENDPOINT).with(user("test-account")))
			.andExpect(status().isForbidden())
			.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
			.andExpect(jsonPath("$.code").value("INVALID_CSRF_TOKEN"))
			.andExpect(jsonPath("$.requestId").isNotEmpty())
			.andReturn();
		assertThat(denied.getRequest().getSession(false)).isNull();
	}

	@Test
	void returnsJsonWhenAnAuthenticatedRequestIsDenied() throws Exception {
		mvc.perform(get(PROTECTED_ENDPOINT + "/denied").with(user("test-account")))
			.andExpect(status().isForbidden())
			.andExpect(jsonPath("$.code").value("ACCESS_DENIED"));
	}

	@Test
	void configuresBCryptWithoutAddingADefaultUser() {
		String hash = passwordEncoder.encode("synthetic test password");
		assertThat(hash).startsWith("$2a$10$");
		assertThat(passwordEncoder.matches("synthetic test password", hash)).isTrue();
		assertThat(passwordEncoder.matches("different password", hash)).isFalse();
		assertThat(context.getBeansOfType(UserDetailsService.class)).isEmpty();
	}

	@TestComponent
	@RestController
	static class ProtectedApi {
		@GetMapping(PROTECTED_ENDPOINT)
		String read() {
			return "test";
		}

		@PostMapping(PROTECTED_ENDPOINT)
		ResponseEntity<Void> write() {
			return ResponseEntity.noContent().build();
		}

		@GetMapping(PROTECTED_ENDPOINT + "/denied")
		void denied() {
			throw new AccessDeniedException("test-only access denial");
		}
	}
}
