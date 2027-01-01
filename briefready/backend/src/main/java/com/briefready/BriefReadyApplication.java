package com.briefready;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class BriefReadyApplication {
    public static void main(String[] args) {
        SpringApplication.run(BriefReadyApplication.class, args);
    }

    @Bean
    DemoAi demoAi() {
        return new DemoAi();
    }

    @Bean
    Ai ai(ObjectMapper json, @Value("${gemini.key:}") String key, @Value("${gemini.model}") String model, DemoAi demoAi) {
        return key.isBlank() ? demoAi : new GeminiAi(json, key, model);
    }
}
