package com.pftapp.application.foodlog;

import com.pftapp.domain.food.Fingerprint;
import com.pftapp.domain.foodlog.MealText;

/** CCH-1: finds a phrase again without storing it; a new prompt or catalogue gives a new key (CCH-6). */
public record DraftCacheKey(String hash, String promptVersion, String catalogueVersion) {

    public static DraftCacheKey of(MealText text, AppLanguage language, String promptVersion, String catalogueVersion) {
        String hash = Fingerprint.of(String.join("\n", text.normalised(), language.name(), promptVersion, catalogueVersion));
        return new DraftCacheKey(hash, promptVersion, catalogueVersion);
    }
}
