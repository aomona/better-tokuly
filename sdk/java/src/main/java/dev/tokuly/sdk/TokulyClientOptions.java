package dev.tokuly.sdk;

import java.time.Duration;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Supplier;

/**
 * Configuration for {@link TokulyClient}.
 *
 * <p>Obtain an instance via {@link Builder}; the access token may be a fixed
 * string or a provider called before each request.
 */
public final class TokulyClientOptions {
    /** Returns an access token, or null/empty when unauthenticated. */
    public interface AccessTokenProvider {
        String get();
    }

    private final String baseUrl;
    private final String fixedAccessToken;
    private final AccessTokenProvider accessTokenProvider;
    private final Duration timeout;
    private final String clientPlatform;
    private final Map<String, String> headers;
    private final boolean useBinaryFormat;

    private TokulyClientOptions(Builder b) {
        this.baseUrl = b.baseUrl;
        this.fixedAccessToken = b.fixedAccessToken;
        this.accessTokenProvider = b.accessTokenProvider;
        this.timeout = b.timeout;
        this.clientPlatform = b.clientPlatform;
        this.headers = Collections.unmodifiableMap(new LinkedHashMap<>(b.headers));
        this.useBinaryFormat = b.useBinaryFormat;
    }

    /** Base URL of the Tokuly API, e.g. {@code https://api.tokuly.example}. */
    public String baseUrl() {
        return baseUrl;
    }

    /** Resolves the bearer token for one request, or null when unauthenticated. */
    public String resolveAccessToken() {
        if (accessTokenProvider != null) {
            try {
                return accessTokenProvider.get();
            } catch (RuntimeException e) {
                return null;
            }
        }
        return fixedAccessToken;
    }

    /** Per-call timeout applied to connect, request and streaming reads. */
    public Duration timeout() {
        return timeout;
    }

    /** Value sent as the {@code x-tokuly-client} header, or null. */
    public String clientPlatform() {
        return clientPlatform;
    }

    /** Extra headers added to every request. */
    public Map<String, String> headers() {
        return headers;
    }

    /** True (default) for Connect binary protobuf; false for Connect JSON. */
    public boolean useBinaryFormat() {
        return useBinaryFormat;
    }

    /** Creates a builder with {@code baseUrl} set. */
    public static Builder baseUrl(String baseUrl) {
        return new Builder(baseUrl);
    }

    /** Builder for {@link TokulyClientOptions}. */
    public static final class Builder {
        private final String baseUrl;
        private String fixedAccessToken;
        private AccessTokenProvider accessTokenProvider;
        private Duration timeout = Duration.ofSeconds(30);
        private String clientPlatform;
        private final Map<String, String> headers = new LinkedHashMap<>();
        private boolean useBinaryFormat = true;

        private Builder(String baseUrl) {
            if (baseUrl == null || baseUrl.isBlank()) {
                throw new IllegalArgumentException("baseUrl is required");
            }
            this.baseUrl = baseUrl.replaceAll("/+$", "");
        }

        /** Fixed bearer token. */
        public Builder accessToken(String token) {
            this.fixedAccessToken = token;
            return this;
        }

        /** Token provider (e.g. refreshing credentials); also accepts lambdas. */
        public Builder accessTokenProvider(AccessTokenProvider provider) {
            this.accessTokenProvider = provider;
            return this;
        }

        /** Token provider from a {@link Supplier}. */
        public Builder accessTokenSupplier(Supplier<String> supplier) {
            this.accessTokenProvider = supplier == null ? null : supplier::get;
            return this;
        }

        /** Per-call timeout; defaults to 30 seconds. */
        public Builder timeout(Duration timeout) {
            if (timeout != null) {
                this.timeout = timeout;
            }
            return this;
        }

        /** Platform label sent as {@code x-tokuly-client}. */
        public Builder clientPlatform(String clientPlatform) {
            this.clientPlatform = clientPlatform;
            return this;
        }

        /** Adds one extra header sent with every request. */
        public Builder header(String name, String value) {
            this.headers.put(name, value);
            return this;
        }

        /** False selects Connect JSON (protoJSON, lowerCamelCase) instead of binary. */
        public Builder useBinaryFormat(boolean useBinaryFormat) {
            this.useBinaryFormat = useBinaryFormat;
            return this;
        }

        /** Builds the options. */
        public TokulyClientOptions build() {
            return new TokulyClientOptions(this);
        }

        /** Builds a {@link TokulyClient} directly. */
        public TokulyClient buildClient() {
            return new TokulyClient(build());
        }
    }
}
