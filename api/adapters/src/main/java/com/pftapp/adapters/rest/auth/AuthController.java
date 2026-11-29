package com.pftapp.adapters.rest.auth;

import com.pftapp.application.account.LogIn;
import com.pftapp.application.account.SignUp;
import com.pftapp.application.session.LogOut;
import com.pftapp.application.session.RefreshSession;
import com.pftapp.application.session.Session;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Clock;

/** ACC-01, ACC-02, AUT-2 to AUT-4. */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final SignUp signUp;
    private final LogIn logIn;
    private final RefreshSession refreshSession;
    private final LogOut logOut;
    private final Clock clock;

    public AuthController(SignUp signUp, LogIn logIn, RefreshSession refreshSession, LogOut logOut, Clock clock) {
        this.signUp = signUp;
        this.logIn = logIn;
        this.refreshSession = refreshSession;
        this.logOut = logOut;
        this.clock = clock;
    }

    @PostMapping("/sign-up")
    ResponseEntity<SessionResponse> signUp(@RequestBody CredentialsRequest credentials) {
        return withCookie(HttpStatus.CREATED, signUp.signUp(credentials.email(), credentials.password()));
    }

    @PostMapping("/login")
    ResponseEntity<SessionResponse> logIn(@RequestBody CredentialsRequest credentials) {
        return withCookie(HttpStatus.OK, logIn.logIn(credentials.email(), credentials.password()));
    }

    @PostMapping("/refresh")
    ResponseEntity<SessionResponse> refresh(@CookieValue(name = RefreshCookie.NAME, required = false) String refreshToken) {
        return withCookie(HttpStatus.OK, refreshSession.refresh(refreshToken));
    }

    @PostMapping("/logout")
    ResponseEntity<Void> logOut(@CookieValue(name = RefreshCookie.NAME, required = false) String refreshToken) {
        logOut.logOut(refreshToken);
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, RefreshCookie.cleared()).build();
    }

    private ResponseEntity<SessionResponse> withCookie(HttpStatus status, Session session) {
        return ResponseEntity.status(status)
                .header(HttpHeaders.SET_COOKIE, RefreshCookie.carrying(session, clock))
                .body(SessionResponse.from(session));
    }
}
