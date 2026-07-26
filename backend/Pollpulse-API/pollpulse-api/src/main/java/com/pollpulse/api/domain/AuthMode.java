package com.pollpulse.api.domain;

/** How participants may respond to a survey. */
public enum AuthMode {
    ANON,  // anyone with the link can respond anonymously
    AUTH   // participants must authenticate before responding
}
