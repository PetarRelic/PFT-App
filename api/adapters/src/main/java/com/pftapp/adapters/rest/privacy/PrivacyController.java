package com.pftapp.adapters.rest.privacy;

import com.pftapp.adapters.rest.CurrentUser;
import com.pftapp.application.privacy.ExportUserData;
import com.pftapp.application.privacy.UserDataExport;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** PRIV-01, DAT-11: download my data as one JSON file. */
@RestController
public class PrivacyController {

    private final ExportUserData exportUserData;

    public PrivacyController(ExportUserData exportUserData) {
        this.exportUserData = exportUserData;
    }

    @GetMapping("/api/me/export")
    ResponseEntity<ExportResponse> export(@AuthenticationPrincipal Jwt accessToken) {
        UserDataExport export = exportUserData.export(CurrentUser.of(accessToken));
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_JSON)
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, attachment(export))
                .body(ExportResponse.from(export));
    }

    private static String attachment(UserDataExport export) {
        return ContentDisposition.attachment().filename("pft-export-" + export.date() + ".json").build().toString();
    }
}
