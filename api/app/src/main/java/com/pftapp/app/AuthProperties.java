package com.pftapp.app;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * @param jwtSecret secret that signs access tokens (AUT-1, AUT-7), from the JWT_SECRET environment variable
 */
@ConfigurationProperties("pft.auth")
record AuthProperties(String jwtSecret) {
}
