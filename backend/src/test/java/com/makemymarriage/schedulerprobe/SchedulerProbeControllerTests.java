package com.makemymarriage.schedulerprobe;

import java.time.Instant;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(SchedulerProbeController.class)
class SchedulerProbeControllerTests {

	private static final String PATH = "/api/internal/scheduler-probe";
	private static final String TEST_SECRET = UUID.randomUUID().toString();
	private final MockMvc mvc;

	@Autowired
	SchedulerProbeControllerTests(MockMvc mvc) {
		this.mvc = mvc;
	}

	@DynamicPropertySource
	static void configureProbe(DynamicPropertyRegistry properties) {
		properties.add("CRON_SECRET", () -> TEST_SECRET);
		properties.add("SCHEDULER_PROBE_EXPIRES_AT", () -> Instant.now().plusSeconds(600).toString());
	}

	@Test
	void acceptsConfiguredBearer() throws Exception {
		mvc.perform(post(PATH).header(AUTHORIZATION, "Bearer " + TEST_SECRET))
			.andExpect(status().isNoContent());
	}

	@Test
	void rejectsMissingBearer() throws Exception {
		mvc.perform(post(PATH)).andExpect(status().isUnauthorized());
	}

	@Test
	void rejectsIncorrectBearer() throws Exception {
		mvc.perform(post(PATH).header(AUTHORIZATION, "Bearer " + UUID.randomUUID()))
			.andExpect(status().isUnauthorized());
	}

	@Test
	void rejectsRequestsWithoutAConfiguredSecret() {
		var controller = new SchedulerProbeController("", Instant.now().plusSeconds(600).toString());
		assertEquals(HttpStatus.UNAUTHORIZED, controller.probe("Bearer " + TEST_SECRET).getStatusCode());
	}

	@Test
	void rejectsTheBearerAfterTheProbeWindowEnds() {
		var controller = new SchedulerProbeController(TEST_SECRET, Instant.EPOCH.toString());
		assertEquals(HttpStatus.UNAUTHORIZED, controller.probe("Bearer " + TEST_SECRET).getStatusCode());
	}
}
