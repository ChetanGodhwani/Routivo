package in.coderarmy.gatekeeper.gateway.service;

import in.coderarmy.gatekeeper.gateway.dto.responsedto.GatewayRoute;
import org.springframework.stereotype.Service;
import org.springframework.util.AntPathMatcher;

import java.util.Optional;

@Service
public class RouteMatcherService {

    private final GatewayConfigurationLoader configurationLoader;
    private final AntPathMatcher pathMatcher = new AntPathMatcher();

    public RouteMatcherService(GatewayConfigurationLoader configurationLoader) {
        this.configurationLoader = configurationLoader;
    }

    // find the first route whose pattern matches the request path
    public Optional<GatewayRoute> findRoute(String requestPath) {
        for (GatewayRoute route : configurationLoader.getRoutes()) {
            if (pathMatcher.match(route.getPathPattern(), requestPath)) {
                return Optional.of(route);
            }
        }
        return Optional.empty();
    }

    // build the real URL on the target server
    public String buildTargetUrl(GatewayRoute route, String requestPath) {
        // "/fastfood/orders/**" -> "/fastfood/orders"
        String publicBase = route.getPathPattern().replace("/**", "");

        // "/fastfood/orders/5" -> "/5"
        String rest = requestPath.substring(publicBase.length());

        String prefix = route.getTargetPathPrefix();
        if (prefix == null || prefix.equals("/")) {
            prefix = "";
        }

        return route.getTargetBaseUrl() + prefix + rest;
    }
}
