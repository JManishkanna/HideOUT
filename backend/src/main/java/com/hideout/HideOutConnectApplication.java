package com.hideout;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class HideOutConnectApplication {

    public static void main(String[] args) {
        SpringApplication.run(HideOutConnectApplication.class, args);
    }
}
