package com.pftapp.adapters.rest.stepsync;

import com.pftapp.adapters.rest.CurrentUser;
import com.pftapp.application.account.UserId;
import com.pftapp.application.stepsync.ManageStepSyncKey;
import com.pftapp.application.stepsync.StepSyncKeyView;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/** SYNC-01 to SYNC-04, UI-11: my step sync key in Profile. */
@RestController
public class StepSyncKeyController {

    private static final String PATH = "/api/me/step-sync-key";

    private final ManageStepSyncKey manageKey;

    public StepSyncKeyController(ManageStepSyncKey manageKey) {
        this.manageKey = manageKey;
    }

    @GetMapping(PATH)
    StepSyncKeyResponse status(@AuthenticationPrincipal Jwt accessToken) {
        return StepSyncKeyResponse.from(manageKey.status(CurrentUser.of(accessToken)));
    }

    @PostMapping(PATH)
    ResponseEntity<NewStepSyncKeyResponse> create(@AuthenticationPrincipal Jwt accessToken) {
        UserId user = CurrentUser.of(accessToken);
        String key = manageKey.create(user);
        StepSyncKeyView created = manageKey.status(user).orElseThrow();
        return ResponseEntity.status(HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore())
                .body(new NewStepSyncKeyResponse(key, created.createdAt()));
    }

    @DeleteMapping(PATH)
    ResponseEntity<Void> revoke(@AuthenticationPrincipal Jwt accessToken) {
        manageKey.revoke(CurrentUser.of(accessToken));
        return ResponseEntity.noContent().build();
    }
}
