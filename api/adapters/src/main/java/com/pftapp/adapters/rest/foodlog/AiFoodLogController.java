package com.pftapp.adapters.rest.foodlog;

import com.pftapp.adapters.rest.CurrentUser;
import com.pftapp.adapters.rest.meals.FoodEntryResponse;
import com.pftapp.application.foodlog.ConfirmDraft;
import com.pftapp.application.foodlog.DraftMealFromText;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** AI food logging (docs/specs/ai-food-logging.md): a draft from a sentence, and its confirmation. */
@RestController
public class AiFoodLogController {

    private final DraftMealFromText draftMealFromText;
    private final ConfirmDraft confirmDraft;

    public AiFoodLogController(DraftMealFromText draftMealFromText, ConfirmDraft confirmDraft) {
        this.draftMealFromText = draftMealFromText;
        this.confirmDraft = confirmDraft;
    }

    @PostMapping("/api/food-log/ai-draft")
    AiDraftResponse draft(@AuthenticationPrincipal Jwt accessToken, @RequestBody AiDraftRequestDto request) {
        return AiDraftResponse.from(draftMealFromText.draft(CurrentUser.of(accessToken), request.toApplication()));
    }

    @PostMapping("/api/food-log/ai-draft/confirmation")
    ResponseEntity<List<FoodEntryResponse>> confirm(@AuthenticationPrincipal Jwt accessToken,
                                                    @RequestBody AiDraftConfirmationDto request) {
        List<FoodEntryResponse> entries = confirmDraft.confirm(CurrentUser.of(accessToken), request.toApplication())
                .stream().map(FoodEntryResponse::from).toList();
        return ResponseEntity.status(HttpStatus.CREATED).body(entries);
    }
}
