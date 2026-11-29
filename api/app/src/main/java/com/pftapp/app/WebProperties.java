package com.pftapp.app;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/**
 * Settings for the web app that calls this API.
 *
 * @param allowedOrigins origins allowed to call the API from a browser, for example the Render static site
 */
@ConfigurationProperties("pft.web")
record WebProperties(List<String> allowedOrigins) {
}
