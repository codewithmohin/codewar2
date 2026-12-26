package com.mohin.codewar;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class CodeQualityAnalyzer {
    private static final Pattern FUNCTION = Pattern.compile("^\\s*(?!if\\b|for\\b|while\\b|switch\\b|catch\\b)[\\w:<>,*&\\[\\]\\s]+?\\b([A-Za-z_]\\w*)\\s*\\([^;]*\\)\\s*\\{?");
    private static final Pattern MAGIC_NUMBER = Pattern.compile("(?<![\\w.])\\d{2,}(?![\\w.])");

    private CodeQualityAnalyzer() { }

    static Quality analyze(String code) {
        String source = code == null ? "" : code;
        String[] lines = source.split("\\R", -1);
        int lineCount = (int) source.lines().count();
        int nestingDepth = 0;
        int maxNesting = 0;
        int longestFunction = 0;
        int functionStart = -1;
        int functionBaseDepth = -1;
        int commentCount = 0;
        boolean inBlockComment = false;

        for (int i = 0; i < lines.length; i++) {
            String line = lines[i];
            if (line.contains("//") || line.contains("/*") || inBlockComment) commentCount++;
            if (line.contains("/*")) inBlockComment = true;
            if (line.contains("*/")) inBlockComment = false;

            if (functionStart < 0 && FUNCTION.matcher(line).find() && line.contains("(")) {
                functionStart = i;
                functionBaseDepth = nestingDepth;
            }
            for (int j = 0; j < line.length(); j++) {
                char c = line.charAt(j);
                if (c == '{') {
                    nestingDepth++;
                    maxNesting = Math.max(maxNesting, nestingDepth);
                } else if (c == '}') {
                    nestingDepth = Math.max(0, nestingDepth - 1);
                    if (functionStart >= 0 && nestingDepth <= functionBaseDepth) {
                        longestFunction = Math.max(longestFunction, i - functionStart + 1);
                        functionStart = -1;
                        functionBaseDepth = -1;
                    }
                }
            }
        }
        if (functionStart >= 0) longestFunction = Math.max(longestFunction, lines.length - functionStart);

        Matcher magicMatcher = MAGIC_NUMBER.matcher(source.replaceAll("(?m)^\\s*#.*$", ""));
        int magicNumbers = 0;
        while (magicMatcher.find()) magicNumbers++;

        List<String> suggestions = new ArrayList<>();
        int score = 10;
        if (longestFunction > 40) { score -= 2; suggestions.add("Split the long function into smaller helpers."); }
        if (maxNesting > 4) { score -= 2; suggestions.add("Reduce deeply nested control flow."); }
        if (commentCount == 0) { score--; suggestions.add("Add comments where they clarify intent."); }
        if (magicNumbers > 0) { score--; suggestions.add("Name repeated numeric constants instead of leaving magic numbers."); }
        return new Quality(lineCount, longestFunction, maxNesting, commentCount, magicNumbers,
                Math.max(0, score), List.copyOf(suggestions),
                "10 points; -2 if a function exceeds 40 lines; -2 if nesting exceeds 4; -1 with no comments; -1 with magic numbers.");
    }

    public record Quality(int lineCount, int longestFunctionLines, int nestingDepth,
                          int commentCount, int magicNumberCount, int score,
                          List<String> suggestions, String scoringRules) { }
}
