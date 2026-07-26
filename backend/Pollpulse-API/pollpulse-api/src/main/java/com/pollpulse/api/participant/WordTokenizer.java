package com.pollpulse.api.participant;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/** Splits free text into normalized word-cloud tokens (lowercased, stop-words removed). */
public final class WordTokenizer {

    private static final Set<String> STOP_WORDS =
            Set.of(
                    "the", "a", "an", "and", "or", "but", "is", "are", "was", "were", "be", "been",
                    "to", "of", "in", "on", "at", "for", "with", "as", "by", "it", "its", "this",
                    "that", "these", "those", "i", "you", "he", "she", "we", "they", "my", "our",
                    "your", "so", "if", "then", "than", "too", "very", "just", "not", "no", "yes",
                    "do", "did", "does", "have", "has", "had", "will", "would", "can", "could");

    private WordTokenizer() {}

    public static List<String> tokenize(String text) {
        List<String> words = new ArrayList<>();
        if (text == null || text.isBlank()) {
            return words;
        }
        for (String raw : text.toLowerCase().split("[^a-z0-9]+")) {
            if (raw.length() >= 2 && !STOP_WORDS.contains(raw)) {
                words.add(raw);
            }
        }
        return words;
    }
}
