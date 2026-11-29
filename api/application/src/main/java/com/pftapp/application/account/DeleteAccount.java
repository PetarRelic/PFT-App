package com.pftapp.application.account;

import com.pftapp.application.session.RefreshTokens;

/** ACC-03: delete the account and all its data, and end every session. */
public class DeleteAccount {

    private final UserAccounts accounts;
    private final RefreshTokens refreshTokens;

    public DeleteAccount(UserAccounts accounts, RefreshTokens refreshTokens) {
        this.accounts = accounts;
        this.refreshTokens = refreshTokens;
    }

    public void delete(UserId id, String typedEmail) {
        UserAccount account = accounts.findById(id).orElseThrow(AccountNotFoundException::new);
        if (!account.email().isConfirmedBy(typedEmail)) {
            throw new ConfirmationMismatchException();
        }
        refreshTokens.deleteAllFor(id);
        accounts.delete(id);
    }
}
