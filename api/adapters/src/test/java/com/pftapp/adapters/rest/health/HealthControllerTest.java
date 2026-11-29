package com.pftapp.adapters.rest.health;

import com.pftapp.application.health.CheckHealth;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class HealthControllerTest {

    @Test
    @DisplayName("SKL-01: GET /api/health answers 200 UP when the database answers")
    void answersOkWhenDatabaseAnswers() throws Exception {
        MockMvc mockMvc = mockMvcWithDatabaseReachable(true);

        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        {"status":"UP","database":"UP"}
                        """, true));
    }

    @Test
    @DisplayName("SKL-02: GET /api/health answers 503 DOWN when the database does not answer")
    void answersServiceUnavailableWhenDatabaseDoesNotAnswer() throws Exception {
        MockMvc mockMvc = mockMvcWithDatabaseReachable(false);

        mockMvc.perform(get("/api/health"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(content().json("""
                        {"status":"DOWN","database":"DOWN"}
                        """, true));
    }

    private static MockMvc mockMvcWithDatabaseReachable(boolean reachable) {
        HealthController controller = new HealthController(new CheckHealth(() -> reachable));
        return MockMvcBuilders.standaloneSetup(controller).build();
    }
}
