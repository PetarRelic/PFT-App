package com.pftapp.app;

import com.pftapp.adapters.persistence.account.JdbcEntitlements;
import com.pftapp.adapters.persistence.account.JdbcLoginAttempts;
import com.pftapp.adapters.persistence.account.JdbcRefreshTokens;
import com.pftapp.adapters.persistence.account.JdbcUserAccounts;
import com.pftapp.adapters.persistence.onboarding.JdbcAnswersStore;
import com.pftapp.adapters.rest.account.AccountController;
import com.pftapp.adapters.rest.auth.AuthController;
import com.pftapp.adapters.rest.error.ApiExceptionHandler;
import com.pftapp.adapters.rest.profile.ProfileController;
import com.pftapp.adapters.security.Argon2PasswordHasher;
import com.pftapp.adapters.security.JwtAccessTokenIssuer;
import com.pftapp.adapters.security.SecureRandomTokenGenerator;
import com.pftapp.application.account.DeleteAccount;
import com.pftapp.application.account.Entitlements;
import com.pftapp.application.account.GetAccount;
import com.pftapp.application.account.LogIn;
import com.pftapp.application.account.LoginAttempts;
import com.pftapp.application.account.PasswordHasher;
import com.pftapp.application.account.SignUp;
import com.pftapp.application.account.UserAccounts;
import com.pftapp.application.gym.SaveTraining;
import com.pftapp.application.onboarding.AnswersStore;
import com.pftapp.application.onboarding.CalorieAdjustments;
import com.pftapp.application.onboarding.CompleteOnboarding;
import com.pftapp.application.onboarding.SaveAnswers;
import com.pftapp.application.onboarding.ShowTargets;
import com.pftapp.application.onboarding.WeightListener;
import com.pftapp.application.session.LogOut;
import com.pftapp.application.session.RefreshSession;
import com.pftapp.application.session.RefreshTokens;
import com.pftapp.application.session.SessionIssuer;
import com.pftapp.domain.food.FoodCatalogue;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.oauth2.jwt.JwtEncoder;

import java.time.Clock;

/** Wires the accounts, sessions and questionnaire use cases to their adapters (milestone 3). */
@Configuration(proxyBeanMethods = false)
class AccountsConfiguration {

    @Bean
    UserAccounts userAccounts(JdbcClient jdbc) {
        return new JdbcUserAccounts(jdbc);
    }

    @Bean
    RefreshTokens refreshTokens(JdbcClient jdbc) {
        return new JdbcRefreshTokens(jdbc);
    }

    @Bean
    LoginAttempts loginAttempts(JdbcClient jdbc) {
        return new JdbcLoginAttempts(jdbc);
    }

    @Bean
    AnswersStore answersStore(JdbcClient jdbc) {
        return new JdbcAnswersStore(jdbc);
    }

    @Bean
    PasswordHasher passwordHasher() {
        return new Argon2PasswordHasher();
    }

    @Bean
    SessionIssuer sessionIssuer(JwtEncoder jwtEncoder, RefreshTokens refreshTokens, Clock clock) {
        return new SessionIssuer(new JwtAccessTokenIssuer(jwtEncoder), new SecureRandomTokenGenerator(), refreshTokens, clock);
    }

    @Bean
    SignUp signUp(UserAccounts accounts, PasswordHasher hasher, SessionIssuer sessions, Clock clock) {
        return new SignUp(accounts, hasher, sessions, clock);
    }

    @Bean
    LogIn logIn(UserAccounts accounts, PasswordHasher hasher, LoginAttempts attempts, SessionIssuer sessions, Clock clock) {
        return new LogIn(accounts, hasher, attempts, sessions, clock);
    }

    @Bean
    RefreshSession refreshSession(RefreshTokens refreshTokens, SessionIssuer sessions, Clock clock) {
        return new RefreshSession(refreshTokens, sessions, clock);
    }

    @Bean
    LogOut logOut(RefreshTokens refreshTokens) {
        return new LogOut(refreshTokens);
    }

    @Bean
    DeleteAccount deleteAccount(UserAccounts accounts, RefreshTokens refreshTokens) {
        return new DeleteAccount(accounts, refreshTokens);
    }

    @Bean
    Entitlements entitlements(JdbcClient jdbc) {
        return new JdbcEntitlements(jdbc);
    }

    @Bean
    GetAccount getAccount(UserAccounts accounts, AnswersStore answers, Entitlements entitlements, Clock clock) {
        return new GetAccount(accounts, answers, entitlements, clock);
    }

    @Bean
    SaveAnswers saveAnswers(UserAccounts accounts, AnswersStore answers, WeightListener weightListener,
                            FoodCatalogue foodCatalogue, Clock clock) {
        return new SaveAnswers(accounts, answers, weightListener, foodCatalogue, clock);
    }

    @Bean
    ShowTargets showTargets(UserAccounts accounts, AnswersStore answers, CalorieAdjustments adjustments, Clock clock) {
        return new ShowTargets(accounts, answers, adjustments, clock);
    }

    @Bean
    CompleteOnboarding completeOnboarding(UserAccounts accounts, AnswersStore answers, WeightListener weightListener,
                                          Clock clock) {
        return new CompleteOnboarding(accounts, answers, weightListener, clock);
    }

    @Bean
    AuthController authController(SignUp signUp, LogIn logIn, RefreshSession refresh, LogOut logOut, Clock clock) {
        return new AuthController(signUp, logIn, refresh, logOut, clock);
    }

    @Bean
    AccountController accountController(GetAccount getAccount, DeleteAccount deleteAccount) {
        return new AccountController(getAccount, deleteAccount);
    }

    @Bean
    ProfileController profileController(SaveAnswers saveAnswers, SaveTraining saveTraining, ShowTargets showTargets,
                                        CompleteOnboarding completeOnboarding, GetAccount getAccount) {
        return new ProfileController(saveAnswers, saveTraining, showTargets, completeOnboarding, getAccount);
    }

    @Bean
    ApiExceptionHandler apiExceptionHandler() {
        return new ApiExceptionHandler();
    }
}
