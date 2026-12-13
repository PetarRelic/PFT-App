package com.pftapp.adapters.rest.scan;

import com.pftapp.adapters.rest.CurrentUser;
import com.pftapp.adapters.rest.RequiredFields;
import com.pftapp.adapters.rest.meals.FoodValuesDto;
import com.pftapp.application.scan.LookUpBarcode;
import com.pftapp.application.scan.ParseLabel;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Barcode lookup (BAR-2) and label parsing (SCN-3). */
@RestController
public class ScanController {

    private final LookUpBarcode lookUpBarcode;
    private final ParseLabel parseLabel;

    public ScanController(LookUpBarcode lookUpBarcode, ParseLabel parseLabel) {
        this.lookUpBarcode = lookUpBarcode;
        this.parseLabel = parseLabel;
    }

    @GetMapping("/api/barcodes/{code}")
    BarcodeLookupResponse lookUp(@AuthenticationPrincipal Jwt accessToken, @PathVariable String code) {
        return BarcodeLookupResponse.from(code, lookUpBarcode.lookUp(CurrentUser.of(accessToken), code));
    }

    @PostMapping("/api/foods/label-parse")
    LabelParseResponse parse(@RequestBody LabelTextRequest request) {
        new RequiredFields().check(request.text(), "text").throwIfMissing();
        return new LabelParseResponse(FoodValuesDto.from(parseLabel.parse(request.text()).values()));
    }

    record LabelTextRequest(String text) {
    }

    record LabelParseResponse(FoodValuesDto per100g) {
    }
}
