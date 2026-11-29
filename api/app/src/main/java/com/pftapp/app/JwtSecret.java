package com.pftapp.app;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;

/**
 * AUT-7: the HS256 key for access tokens. A configured secret must have at least 32 bytes, or the API does
 * not start. Without one (local runs), a random key is made at start, so logins end when the API restarts.
 */
final class JwtSecret {

    static final int MIN_BYTES = 32;
    private static final String ALGORITHM = "HmacSHA256";
    private static final Logger LOG = LoggerFactory.getLogger(JwtSecret.class);

    private JwtSecret() {
    }

    static SecretKey from(String configured) {
        if (configured == null || configured.isBlank()) {
            LOG.warn("JWT_SECRET is not set; using a random key, so logins end when the API restarts");
            return new SecretKeySpec(randomBytes(), ALGORITHM);
        }
        byte[] bytes = configured.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < MIN_BYTES) {
            throw new IllegalStateException("JWT_SECRET must have at least " + MIN_BYTES + " bytes");
        }
        return new SecretKeySpec(bytes, ALGORITHM);
    }

    private static byte[] randomBytes() {
        byte[] bytes = new byte[MIN_BYTES];
        new SecureRandom().nextBytes(bytes);
        return bytes;
    }
}
