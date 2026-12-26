package in.coderarmy.gatekeeper.gateway.service;

import in.coderarmy.gatekeeper.gateway.dto.responsedto.GatewayRoute;
import in.coderarmy.gatekeeper.gateway.dto.responsedto.HeaderRule;   // ADDED
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

import java.net.URI;
import java.util.Collections;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;                                                // ADDED

@Service
public class ProxyService {

    private static final Set<String> SKIP_HEADERS =
            Set.of("host", "content-length", "connection", "transfer-encoding");

    private final RouteMatcherService routeMatcherService;

    public ProxyService(RouteMatcherService routeMatcherService) {
        this.routeMatcherService = routeMatcherService;
    }

    public ResponseEntity<byte[]> forward(HttpServletRequest request, byte[] body) {
        String path = request.getRequestURI();

        // 1. find the route
        Optional<GatewayRoute> match = routeMatcherService.findRoute(path);
        if (match.isEmpty()) {
            return message(404, "No route found for " + path);
        }
        GatewayRoute route = match.get();

        // ADDED: correlation ID (reuse the client's, otherwise create one)
        String correlationId = request.getHeader("X-Correlation-ID");
        if (correlationId == null || correlationId.isBlank()) {
            correlationId = UUID.randomUUID().toString();
        }
        final String finalCorrelationId = correlationId;

        // 2. is this HTTP method allowed on the route?
        Set<String> allowed = route.getAllowedMethods();              // CHANGED: Set, not List
        if (allowed != null && !allowed.contains(request.getMethod())) {
            return message(405, "Method " + request.getMethod() + " is not allowed on this route");
        }

        // 3. build the target URL
        String url = routeMatcherService.buildTargetUrl(route, path);
        if (request.getQueryString() != null) {
            url = url + "?" + request.getQueryString();
        }

        // 4. client with the route's timeout
        int timeout = route.getResponseTimeoutMs() != null            // CHANGED: handles null
                ? route.getResponseTimeoutMs() : 3000;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(timeout);
        factory.setReadTimeout(timeout);
        RestClient client = RestClient.builder().requestFactory(factory).build();

        // 5. send the request to the target server
        try {
            RestClient.RequestBodySpec spec = client
                    .method(HttpMethod.valueOf(request.getMethod()))
                    .uri(URI.create(url))
                    .headers(headers -> {                             // CHANGED: now a block
                        copyRequestHeaders(request, headers);
                        headers.set("X-Correlation-ID", finalCorrelationId);   // ADDED
                        applyHeaderRules(route, "REQUEST", headers);           // ADDED
                    });

            if (body != null && body.length > 0) {
                spec.body(body);
            }

            ResponseEntity<byte[]> response = spec
                    .retrieve()
                    .onStatus(status -> true, (req, res) -> { })   // do not throw on 4xx/5xx
                    .toEntity(byte[].class);

            HttpHeaders responseHeaders = cleanResponseHeaders(response.getHeaders());   // CHANGED
            applyHeaderRules(route, "RESPONSE", responseHeaders);                        // ADDED
            responseHeaders.set("X-Correlation-ID", finalCorrelationId);                 // ADDED

            return ResponseEntity
                    .status(response.getStatusCode())
                    .headers(responseHeaders)                                            // CHANGED
                    .body(response.getBody());

        } catch (ResourceAccessException e) {
            return message(504, "Target server did not respond in time");
        }
    }

    private void copyRequestHeaders(HttpServletRequest request, HttpHeaders headers) {
        for (String name : Collections.list(request.getHeaderNames())) {
            if (!SKIP_HEADERS.contains(name.toLowerCase())) {
                headers.addAll(name, Collections.list(request.getHeaders(name)));
            }
        }
    }

    private HttpHeaders cleanResponseHeaders(HttpHeaders original) {
        HttpHeaders cleaned = new HttpHeaders();
        original.forEach((name, values) -> {
            if (!SKIP_HEADERS.contains(name.toLowerCase())) {
                cleaned.addAll(name, values);
            }
        });
        return cleaned;
    }

    // ADDED: add or remove headers as the route says
    private void applyHeaderRules(GatewayRoute route, String direction, HttpHeaders headers) {
        if (route.getHeaderRules() == null) {
            return;
        }
        for (HeaderRule rule : route.getHeaderRules()) {
            if (!direction.equals(String.valueOf(rule.getDirection()))) {
                continue;
            }
            if ("REMOVE".equals(String.valueOf(rule.getAction()))) {
                headers.remove(rule.getHeaderName());
            } else {
                headers.set(rule.getHeaderName(), rule.getHeaderValue());
            }
        }
    }

    private ResponseEntity<byte[]> message(int status, String text) {
        return ResponseEntity.status(status).body(text.getBytes());
    }
}