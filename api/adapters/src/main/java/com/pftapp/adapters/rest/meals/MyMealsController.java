package com.pftapp.adapters.rest.meals;

import com.pftapp.adapters.rest.CurrentUser;
import com.pftapp.application.meals.DayKind;
import com.pftapp.application.meals.MealTemplates;
import com.pftapp.application.meals.MyMeals;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** The user's own meals and day templates (MEAL-9, MEAL-10, UI-8). */
@RestController
public class MyMealsController {

    private final MyMeals myMeals;
    private final MealTemplates templates;

    public MyMealsController(MyMeals myMeals, MealTemplates templates) {
        this.myMeals = myMeals;
        this.templates = templates;
    }

    @GetMapping("/api/my-meals")
    List<MyMealResponse> list(@AuthenticationPrincipal Jwt accessToken) {
        return myMeals.list(CurrentUser.of(accessToken)).stream().map(MyMealResponse::from).toList();
    }

    @PostMapping("/api/my-meals")
    ResponseEntity<MyMealResponse> add(@AuthenticationPrincipal Jwt accessToken, @RequestBody MyMealRequestDto request) {
        MyMealResponse added = MyMealResponse.from(myMeals.add(CurrentUser.of(accessToken), request.toApplication()));
        return ResponseEntity.status(HttpStatus.CREATED).body(added);
    }

    @PutMapping("/api/my-meals/{mealId}")
    MyMealResponse change(@AuthenticationPrincipal Jwt accessToken, @PathVariable String mealId,
                          @RequestBody MyMealRequestDto request) {
        return MyMealResponse.from(myMeals.change(CurrentUser.of(accessToken), mealId, request.toApplication()));
    }

    @DeleteMapping("/api/my-meals/{mealId}")
    ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt accessToken, @PathVariable String mealId) {
        myMeals.delete(CurrentUser.of(accessToken), mealId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/meal-templates")
    List<MealTemplateResponse> templates(@AuthenticationPrincipal Jwt accessToken) {
        return templates.all(CurrentUser.of(accessToken)).values().stream().map(MealTemplateResponse::from).toList();
    }

    @PutMapping("/api/meal-templates/{dayKind}")
    MealTemplateResponse saveTemplate(@AuthenticationPrincipal Jwt accessToken, @PathVariable DayKind dayKind,
                                      @RequestBody TemplateRequestDto request) {
        return MealTemplateResponse.from(templates.saveFromDay(CurrentUser.of(accessToken), dayKind, request.checked()));
    }

    @DeleteMapping("/api/meal-templates/{dayKind}")
    ResponseEntity<Void> deleteTemplate(@AuthenticationPrincipal Jwt accessToken, @PathVariable DayKind dayKind) {
        templates.delete(CurrentUser.of(accessToken), dayKind);
        return ResponseEntity.noContent().build();
    }
}
