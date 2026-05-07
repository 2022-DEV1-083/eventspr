package org.eventapp.eventspr;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class EventsprApplication {

    public static void main(String[] args) {
        SpringApplication.run(EventsprApplication.class, args);
    }

}
