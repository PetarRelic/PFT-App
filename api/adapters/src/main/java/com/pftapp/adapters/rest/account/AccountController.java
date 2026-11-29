package com.pftapp.adapters.rest.account;

import com.pftapp.adapters.rest.CurrentUser;
import com.pftapp.adapters.rest.auth.RefreshCookie;
import com.pftapp.application.account.DeleteAccount;
import com.pftapp.application.account.GetAccount;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** PRF-00a, PRF-00c and ACC-03. */
@RestController
@RequestMapping("/api/me")
public class AccountController {

    private final GetAccount getAccount;
    private final DeleteAccount deleteAccount;

    public AccountController(GetAccount getAccount, DeleteAccount deleteAccount) {
        this.getAccount = getAccount;
        this.deleteAccount = deleteAccount;
    }

    @GetMapping
    AccountResponse account(@AuthenticationPrincipal Jwt accessToken) {
        return AccountResponse.from(getAccount.get(CurrentUser.of(accessToken)));
    }

    @PostMapping("/deletion")
    ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt accessToken, @RequestBody DeletionRequest request) {
        deleteAccount.delete(CurrentUser.of(accessToken), request.confirmEmail());
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, RefreshCookie.cleared()).build();
    }
}
