package com.pftapp.application.progress;

import com.pftapp.domain.progress.TopSet;

/** A top set with the exercise's names (PROG-03d). */
public record TopSetView(TopSet set, String nameEn, String nameSr, boolean bodyweight) {
}
