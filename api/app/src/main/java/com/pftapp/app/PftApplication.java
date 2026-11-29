package com.pftapp.app;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class PftApplication {

    public static void main(String[] args) {
        SpringApplication.run(PftApplication.class, args);
    }
}
