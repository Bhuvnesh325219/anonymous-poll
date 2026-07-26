package com.pollpulse.api.survey;

import java.security.SecureRandom;
import org.springframework.stereotype.Component;

/** Generates short, URL-safe, unambiguous share slugs (no 0/O/1/l/I). */
@Component
public class SlugGenerator {

    private static final char[] ALPHABET =
            "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789".toCharArray();

    private final SecureRandom random = new SecureRandom();

    public String generate(int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(ALPHABET[random.nextInt(ALPHABET.length)]);
        }
        return sb.toString();
    }
}
