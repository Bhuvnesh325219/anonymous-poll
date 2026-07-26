package com.pollpulse.api.common;

/** Thrown when creating an owner with an email that is already registered. */
public class EmailAlreadyExistsException extends RuntimeException {

    public EmailAlreadyExistsException(String email) {
        super("An owner with email '" + email + "' already exists");
    }
}
