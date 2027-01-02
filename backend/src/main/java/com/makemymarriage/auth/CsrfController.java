package com.makemymarriage.auth;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class CsrfController {
	@GetMapping("/api/v1/auth/csrf")
	ResponseEntity<CsrfResponse> csrf(CsrfToken token) {
		return ResponseEntity.ok()
			.cacheControl(CacheControl.noStore())
			.body(new CsrfResponse(new CsrfData(token.getToken(), token.getHeaderName())));
	}

	record CsrfResponse(CsrfData data) {}

	record CsrfData(String token, String headerName) {}
}
