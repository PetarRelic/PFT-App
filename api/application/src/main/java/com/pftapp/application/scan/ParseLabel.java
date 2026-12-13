package com.pftapp.application.scan;

import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.domain.scan.LabelParser;
import com.pftapp.domain.scan.LabelReading;

import java.util.List;

/** SCN-3: the text read from a label on the phone, turned into values per 100 g. The photo never comes here. */
public class ParseLabel {

    static final int MAX_TEXT_LENGTH = 5000;

    public LabelReading parse(String text) {
        if (text == null || text.length() > MAX_TEXT_LENGTH) {
            throw new InvalidInputException(List.of(InputProblem.length("text", 0, MAX_TEXT_LENGTH)));
        }
        return LabelParser.parse(text);
    }
}
