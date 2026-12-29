package com.makemymarriage.connectivity;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class ConnectivityController {

	// Temporary scaffold endpoint for verifying local frontend-backend connectivity.
	@GetMapping("/api/v1/connectivity")
	Map<String, String> connectivity() {
		return Map.of("status", "ok");
	}
}
