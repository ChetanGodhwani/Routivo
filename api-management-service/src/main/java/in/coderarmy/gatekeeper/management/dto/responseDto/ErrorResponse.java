package in.coderarmy.gatekeeper.management.dto.responseDto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.Map;

@Getter
@AllArgsConstructor
public class ErrorResponse {
    private int Status;
    private String message;
    private Map<String, String> errors;
    private LocalDateTime timestamp;
}
