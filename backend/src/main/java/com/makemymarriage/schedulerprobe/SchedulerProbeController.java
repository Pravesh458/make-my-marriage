package com.makemymarriage.schedulerprobe;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
class SchedulerProbeController {

	private static final Logger LOG = LoggerFactory.getLogger(SchedulerProbeController.class);
	private final byte[] expectedAuthorization;
	private final Instant expiresAt;

	SchedulerProbeController(@Value("${CRON_SECRET:}") String secret,
			@Value("${SCHEDULER_PROBE_EXPIRES_AT:1970-01-01T00:00:00Z}") String expiresAt) {
		expectedAuthorization = secret.isBlank() ? null : ("Bearer " + secret).getBytes(StandardCharsets.UTF_8);
		this.expiresAt = Instant.parse(expiresAt);
	}

	@PostMapping("/api/internal/scheduler-probe")
	ResponseEntity<Void> probe(
			@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
		if (expectedAuthorization == null || authorization == null || !Instant.now().isBefore(expiresAt)
				|| !MessageDigest.isEqual(
				expectedAuthorization, authorization.getBytes(StandardCharsets.UTF_8))) {
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
		}

		// Vercel attaches its request ID and receipt timestamp to this log entry.
		LOG.info("Scheduler probe accepted");
		return ResponseEntity.noContent().build();
	}
}
