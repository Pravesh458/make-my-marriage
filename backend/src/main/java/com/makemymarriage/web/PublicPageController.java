package com.makemymarriage.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
class PublicPageController {

	@GetMapping({"/login", "/register"})
	String accountPage() {
		return "forward:/index.html";
	}
}
