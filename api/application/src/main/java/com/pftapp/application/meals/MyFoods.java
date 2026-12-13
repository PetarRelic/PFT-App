package com.pftapp.application.meals;

import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.food.MyFood;
import com.pftapp.domain.scan.Barcode;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

/** The user's own foods (UFD-1 to UFD-8). */
public class MyFoods {

    static final int MAX_FOODS = 500;

    private final MealData data;
    private final MyFoodStore store;
    private final MyMealStore myMeals;

    public MyFoods(MealData data, MyFoodStore store, MyMealStore myMeals) {
        this.data = data;
        this.store = store;
        this.myMeals = myMeals;
    }

    /** UFD-7: sorted by name. */
    public List<MyFood> list(UserId userId) {
        data.load(userId);
        return store.all(userId).stream()
                .sorted(Comparator.comparing((MyFood food) -> food.name().toLowerCase(Locale.ROOT)))
                .toList();
    }

    public MyFood add(UserId userId, MyFoodRequest request) {
        data.load(userId);
        if (store.count(userId) >= MAX_FOODS) {
            throw new MyFoodsLimitException();
        }
        return save(userId, UUID.randomUUID().toString(), request);
    }

    /** UFD-4: logged days keep their values (DAY-4). */
    public MyFood change(UserId userId, String id, MyFoodRequest request) {
        data.load(userId);
        store.find(userId, id).orElseThrow(MealItemNotFoundException::new);
        return save(userId, id, request);
    }

    /** UFD-4a: refused while one of the user's meals uses it; logged days keep their entries. */
    public void delete(UserId userId, String id) {
        MyFood food = store.find(userId, id).orElseThrow(MealItemNotFoundException::new);
        List<String> usedIn = myMeals.all(userId).stream()
                .filter(meal -> meal.ingredients().stream().anyMatch(ingredient -> ingredient.foodId().equals(food.foodId())))
                .map(StoredMyMeal::name)
                .toList();
        if (!usedIn.isEmpty()) {
            throw new MyFoodInUseException(usedIn);
        }
        store.delete(userId, id);
    }

    private MyFood save(UserId userId, String id, MyFoodRequest request) {
        Optional<Barcode> barcode = request.barcode().filter(code -> !code.isBlank()).map(Barcode::parse)
                .map(parsed -> parsed.orElseThrow(() -> new InvalidInputException(List.of(InputProblem.format("barcode")))));
        requireValid(request);
        if (!request.confirmedOdd() && !request.per100g().energyAddsUp()) {
            throw new FoodEnergyMismatchException();
        }
        barcode.flatMap(code -> store.findByBarcode(userId, code))
                .filter(other -> !other.id().equals(id))
                .ifPresent(other -> {
                    throw new BarcodeTakenException();
                });
        MyFood food = new MyFood(id, request.name().strip(), request.per100g(), request.servingG(), barcode,
                request.group(), request.allergens(), request.source());
        store.save(userId, food);
        return food;
    }

    private static void requireValid(MyFoodRequest request) {
        List<InputProblem> problems = new ArrayList<>();
        MyFood.problems(request.name(), request.per100g(), request.servingG())
                .forEach(field -> problems.add(InputProblem.format(field)));
        if (!problems.isEmpty()) {
            throw new InvalidInputException(problems);
        }
    }
}
