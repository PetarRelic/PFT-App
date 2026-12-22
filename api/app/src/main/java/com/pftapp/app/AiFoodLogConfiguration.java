package com.pftapp.app;

import com.pftapp.adapters.anthropic.AnthropicMealTextInterpreter;
import com.pftapp.adapters.anthropic.Slf4jAiRequestLog;
import com.pftapp.adapters.persistence.foodlog.JdbcAiDailyUsage;
import com.pftapp.adapters.persistence.foodlog.JdbcDraftCache;
import com.pftapp.adapters.rest.foodlog.AiFoodLogController;
import com.pftapp.application.account.Entitlements;
import com.pftapp.application.foodlog.AiDailyUsage;
import com.pftapp.application.foodlog.AllOrNothing;
import com.pftapp.application.foodlog.ConfirmDraft;
import com.pftapp.application.foodlog.DraftCache;
import com.pftapp.application.foodlog.DraftMealFromText;
import com.pftapp.application.foodlog.EstimateFoods;
import com.pftapp.application.foodlog.MealTextInterpreter;
import com.pftapp.application.meals.LogFood;
import com.pftapp.application.meals.MealData;
import com.pftapp.application.meals.MyFoodStore;
import com.pftapp.application.meals.MyFoods;
import com.pftapp.application.meals.UserFoods;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;

/** Wires AI food logging (milestone 13, docs/specs/ai-food-logging.md). */
@Configuration(proxyBeanMethods = false)
class AiFoodLogConfiguration {

    @Bean
    DraftCache draftCache(JdbcClient jdbc) {
        return new JdbcDraftCache(jdbc);
    }

    @Bean
    AiDailyUsage aiDailyUsage(JdbcClient jdbc) {
        return new JdbcAiDailyUsage(jdbc);
    }

    @Bean
    MealTextInterpreter mealTextInterpreter(AiFoodLogProperties properties) {
        return new AnthropicMealTextInterpreter(properties.toSettings());
    }

    @Bean
    AllOrNothing allOrNothing(PlatformTransactionManager transactions) {
        TransactionTemplate transaction = new TransactionTemplate(transactions);
        return work -> transaction.executeWithoutResult(status -> work.run());
    }

    @Bean
    DraftMealFromText draftMealFromText(Entitlements entitlements, MealData data, UserFoods foods, MyFoodStore myFoods,
                                        DraftCache cache, AiDailyUsage dailyUsage, MealTextInterpreter interpreter,
                                        Clock clock) {
        return new DraftMealFromText(entitlements, data, foods, myFoods, cache, dailyUsage,
                new EstimateFoods(interpreter, clock), new Slf4jAiRequestLog(), clock);
    }

    @Bean
    ConfirmDraft confirmDraft(MealData data, MyFoods myFoods, LogFood logFood, DraftCache cache,
                              MealTextInterpreter interpreter, AllOrNothing allOrNothing, Clock clock) {
        return new ConfirmDraft(data, myFoods, logFood, cache, interpreter, allOrNothing, clock);
    }

    @Bean
    AiFoodLogController aiFoodLogController(DraftMealFromText draftMealFromText, ConfirmDraft confirmDraft) {
        return new AiFoodLogController(draftMealFromText, confirmDraft);
    }
}
