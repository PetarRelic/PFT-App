package com.pftapp.adapters.rest.health;

import com.pftapp.application.health.CheckHealth;
import com.pftapp.application.health.HealthReport;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final CheckHealth checkHealth;

    public HealthController(CheckHealth checkHealth) {
        this.checkHealth = checkHealth;
    }

    @GetMapping
    ResponseEntity<HealthResponse> health() {
        HealthReport report = checkHealth.check();
        HttpStatus httpStatus = report.isUp() ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE;
        return ResponseEntity.status(httpStatus).body(HealthResponse.from(report));
    }
}
