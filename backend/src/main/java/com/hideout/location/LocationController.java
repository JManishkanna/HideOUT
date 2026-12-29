package com.hideout.location;

import com.hideout.location.LocationDtos.PinRequest;
import com.hideout.location.LocationDtos.SessionResponse;
import com.hideout.location.LocationDtos.StartRequest;
import com.hideout.location.LocationDtos.UpdateRequest;
import com.hideout.security.CoupleAuthorizationService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/location-sessions")
@Tag(name = "Live location", description = "Explicit, time-limited location sharing with a couple partner")
public class LocationController {

    private final LocationService locationService;
    private final CoupleAuthorizationService authService;

    public LocationController(LocationService locationService, CoupleAuthorizationService authService) {
        this.locationService = locationService;
        this.authService = authService;
    }

    @GetMapping
    public List<SessionResponse> getActiveSessions() {
        return locationService.getActiveSessions(authService.currentUserId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SessionResponse start(@Valid @RequestBody StartRequest request) {
        return locationService.start(authService.currentUserId(), request);
    }

    @PutMapping("/{sessionId}/location")
    public SessionResponse updateLocation(@PathVariable UUID sessionId, @Valid @RequestBody UpdateRequest request) {
        return locationService.updateLocation(authService.currentUserId(), sessionId, request);
    }

    @PatchMapping("/{sessionId}/pin")
    public SessionResponse updatePin(@PathVariable UUID sessionId, @Valid @RequestBody PinRequest request) {
        return locationService.updatePin(authService.currentUserId(), sessionId, request);
    }

    @DeleteMapping("/{sessionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void stop(@PathVariable UUID sessionId) {
        locationService.stop(authService.currentUserId(), sessionId);
    }
}
