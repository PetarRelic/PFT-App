package com.pftapp.adapters.rest.meals;

import com.pftapp.adapters.rest.CurrentUser;
import com.pftapp.application.meals.MyFoods;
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

/** The user's own foods (UFD-1 to UFD-8). */
@RestController
public class MyFoodsController {

    private final MyFoods myFoods;

    public MyFoodsController(MyFoods myFoods) {
        this.myFoods = myFoods;
    }

    @GetMapping("/api/my-foods")
    List<MyFoodResponse> list(@AuthenticationPrincipal Jwt accessToken) {
        return myFoods.list(CurrentUser.of(accessToken)).stream().map(MyFoodResponse::from).toList();
    }

    @PostMapping("/api/my-foods")
    ResponseEntity<MyFoodResponse> add(@AuthenticationPrincipal Jwt accessToken, @RequestBody MyFoodRequestDto request) {
        MyFoodResponse added = MyFoodResponse.from(myFoods.add(CurrentUser.of(accessToken), request.toApplication()));
        return ResponseEntity.status(HttpStatus.CREATED).body(added);
    }

    @PutMapping("/api/my-foods/{id}")
    MyFoodResponse change(@AuthenticationPrincipal Jwt accessToken, @PathVariable String id,
                          @RequestBody MyFoodRequestDto request) {
        return MyFoodResponse.from(myFoods.change(CurrentUser.of(accessToken), id, request.toApplication()));
    }

    @DeleteMapping("/api/my-foods/{id}")
    ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt accessToken, @PathVariable String id) {
        myFoods.delete(CurrentUser.of(accessToken), id);
        return ResponseEntity.noContent().build();
    }
}
