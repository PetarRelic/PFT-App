package com.pftapp.adapters.rest.profile;

import com.pftapp.adapters.rest.CurrentUser;
import com.pftapp.application.account.GetAccount;
import com.pftapp.application.account.UserId;
import com.pftapp.application.gym.SaveTraining;
import com.pftapp.application.onboarding.CompleteOnboarding;
import com.pftapp.application.onboarding.SaveAnswers;
import com.pftapp.application.onboarding.ShowTargets;
import com.pftapp.domain.onboarding.Answers;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The questionnaire steps (PRF-00 to PRF-04, PRF-06), profile edits (PRF-05) and targets. */
@RestController
public class ProfileController {

    private final SaveAnswers saveAnswers;
    private final SaveTraining saveTraining;
    private final ShowTargets showTargets;
    private final CompleteOnboarding completeOnboarding;
    private final GetAccount getAccount;

    public ProfileController(SaveAnswers saveAnswers, SaveTraining saveTraining, ShowTargets showTargets,
                             CompleteOnboarding completeOnboarding, GetAccount getAccount) {
        this.saveAnswers = saveAnswers;
        this.saveTraining = saveTraining;
        this.showTargets = showTargets;
        this.completeOnboarding = completeOnboarding;
        this.getAccount = getAccount;
    }

    @GetMapping("/api/profile")
    ProfileAnswersResponse profile(@AuthenticationPrincipal Jwt accessToken) {
        UserId user = CurrentUser.of(accessToken);
        return respond(user, saveAnswers.load(user));
    }

    @PutMapping("/api/profile/body")
    ProfileAnswersResponse saveBody(@AuthenticationPrincipal Jwt accessToken, @RequestBody BodyDto body) {
        UserId user = CurrentUser.of(accessToken);
        return respond(user, saveAnswers.saveBody(user, body.toDomain()));
    }

    @PutMapping("/api/profile/goal")
    ProfileAnswersResponse saveGoal(@AuthenticationPrincipal Jwt accessToken, @RequestBody GoalDto goal) {
        UserId user = CurrentUser.of(accessToken);
        return respond(user, saveAnswers.saveGoal(user, goal.toDomain()));
    }

    @PutMapping("/api/profile/training")
    ProfileAnswersResponse saveTraining(@AuthenticationPrincipal Jwt accessToken, @RequestBody TrainingRequest request) {
        UserId user = CurrentUser.of(accessToken);
        return respond(user, saveTraining.save(user, request.training(), request.weekdays()));
    }

    @PutMapping("/api/profile/food")
    ProfileAnswersResponse saveFood(@AuthenticationPrincipal Jwt accessToken, @RequestBody FoodDto food) {
        UserId user = CurrentUser.of(accessToken);
        return respond(user, saveAnswers.saveFood(user, food.toDomain()));
    }

    @PutMapping("/api/profile/health")
    ProfileAnswersResponse saveHealth(@AuthenticationPrincipal Jwt accessToken, @RequestBody HealthDto health) {
        UserId user = CurrentUser.of(accessToken);
        return respond(user, saveAnswers.saveHealth(user, health.toAnswer()));
    }

    @PostMapping("/api/targets/preview")
    TargetsResponse preview(@AuthenticationPrincipal Jwt accessToken, @RequestBody GoalDto goal) {
        return TargetsResponse.from(showTargets.preview(CurrentUser.of(accessToken), goal.toDomain()));
    }

    @GetMapping("/api/targets")
    TargetsResponse targets(@AuthenticationPrincipal Jwt accessToken) {
        return TargetsResponse.from(showTargets.current(CurrentUser.of(accessToken)));
    }

    @PostMapping("/api/onboarding/completion")
    TargetsResponse complete(@AuthenticationPrincipal Jwt accessToken) {
        return TargetsResponse.from(completeOnboarding.complete(CurrentUser.of(accessToken)));
    }

    private ProfileAnswersResponse respond(UserId user, Answers answers) {
        return ProfileAnswersResponse.from(answers, getAccount.get(user).nextStep());
    }
}
