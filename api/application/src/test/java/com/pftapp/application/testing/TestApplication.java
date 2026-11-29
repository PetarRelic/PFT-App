package com.pftapp.application.testing;

import com.pftapp.application.account.DeleteAccount;
import com.pftapp.application.account.GetAccount;
import com.pftapp.application.account.LogIn;
import com.pftapp.application.account.SignUp;
import com.pftapp.application.onboarding.CompleteOnboarding;
import com.pftapp.application.onboarding.SaveAnswers;
import com.pftapp.application.onboarding.ShowTargets;
import com.pftapp.application.session.LogOut;
import com.pftapp.application.session.RefreshSession;
import com.pftapp.application.session.SessionIssuer;

import java.time.Instant;

/** All use cases wired to in-memory adapters, as the Spring wiring does with real ones. */
public class TestApplication {

    public static final Instant START = Instant.parse("2026-12-01T08:00:00Z");

    public final MutableClock clock = new MutableClock(START);
    public final InMemoryUserAccounts accounts = new InMemoryUserAccounts();
    public final PlainTextHasher hasher = new PlainTextHasher();
    public final InMemoryLoginAttempts attempts = new InMemoryLoginAttempts();
    public final InMemoryRefreshTokens refreshTokens = new InMemoryRefreshTokens();
    public final InMemoryAnswersStore answers = new InMemoryAnswersStore();
    public final SequentialTokens tokens = new SequentialTokens();

    public final SessionIssuer sessions = new SessionIssuer(tokens, tokens, refreshTokens, clock);
    public final SignUp signUp = new SignUp(accounts, hasher, sessions, clock);
    public final LogIn logIn = new LogIn(accounts, hasher, attempts, sessions, clock);
    public final RefreshSession refresh = new RefreshSession(refreshTokens, sessions, clock);
    public final LogOut logOut = new LogOut(refreshTokens);
    public final DeleteAccount deleteAccount = new DeleteAccount(accounts, refreshTokens);
    public final GetAccount getAccount = new GetAccount(accounts, answers, clock);
    public final SaveAnswers saveAnswers = new SaveAnswers(accounts, answers, clock);
    public final ShowTargets showTargets = new ShowTargets(accounts, answers, clock);
    public final CompleteOnboarding completeOnboarding = new CompleteOnboarding(accounts, answers, clock);
}
