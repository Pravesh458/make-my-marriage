package com.makemymarriage.auth;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.csrf.CsrfException;
import tools.jackson.databind.ObjectMapper;

final class SecurityErrorResponses {
	private final ObjectMapper json;

	SecurityErrorResponses(ObjectMapper json) {
		this.json = json;
	}

	void authenticationRequired(HttpServletRequest request, HttpServletResponse response,
			AuthenticationException exception) throws IOException {
		writeError(response, HttpStatus.UNAUTHORIZED, "AUTHENTICATION_REQUIRED", "Authentication is required.");
	}

	void accessDenied(HttpServletRequest request, HttpServletResponse response,
			AccessDeniedException exception) throws IOException {
		if (exception instanceof CsrfException) {
			writeError(response, HttpStatus.FORBIDDEN, "INVALID_CSRF_TOKEN", "The CSRF token is missing or invalid.");
			return;
		}
		writeError(response, HttpStatus.FORBIDDEN, "ACCESS_DENIED", "You do not have permission to perform this action.");
	}

	private void writeError(HttpServletResponse response, HttpStatus status, String code, String message)
			throws IOException {
		response.setStatus(status.value());
		response.setContentType(MediaType.APPLICATION_JSON_VALUE);
		response.setHeader("Cache-Control", "no-store");
		json.writeValue(response.getOutputStream(), new ApiError(code, message, List.of(), UUID.randomUUID().toString()));
	}

	record ApiError(String code, String message, List<Object> fieldErrors, String requestId) {}
}
