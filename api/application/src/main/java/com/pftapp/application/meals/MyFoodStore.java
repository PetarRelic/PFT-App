package com.pftapp.application.meals;

import com.pftapp.application.account.UserId;
import com.pftapp.domain.food.MyFood;
import com.pftapp.domain.scan.Barcode;

import java.util.List;
import java.util.Optional;

/** Port: each user's my foods (UFD-1, DAT-13). */
public interface MyFoodStore {

    void save(UserId userId, MyFood food);

    Optional<MyFood> find(UserId userId, String id);

    Optional<MyFood> findByBarcode(UserId userId, Barcode barcode);

    void delete(UserId userId, String id);

    List<MyFood> all(UserId userId);

    int count(UserId userId);
}
