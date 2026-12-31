package com.makemymarriage;

import javax.sql.DataSource;

import jakarta.persistence.EntityManagerFactory;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@ActiveProfiles("test")
class MakeMyMarriageApplicationTests {

	@Autowired
	private ApplicationContext context;

	@Test
	void contextLoadsWithoutDatabaseInfrastructure() {
		assertTrue(context.getBeansOfType(DataSource.class).isEmpty());
		assertTrue(context.getBeansOfType(EntityManagerFactory.class).isEmpty());
		assertTrue(context.getBeansOfType(Flyway.class).isEmpty());
	}

}
