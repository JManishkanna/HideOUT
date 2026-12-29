package com.hideout.call;

import com.hideout.call.CallDtos.CallResponse;
import com.hideout.call.CallDtos.IceServerResponse;
import com.hideout.call.CallDtos.SignalRequest;
import com.hideout.call.CallDtos.SignalResponse;
import com.hideout.call.CallDtos.StartRequest;
import com.hideout.security.CoupleAuthorizationService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/calls")
@Tag(name = "Calls", description = "Ephemeral authenticated peer-to-peer audio and video call signaling")
public class CallController {

    private final CallService callService;
    private final CoupleAuthorizationService authService;

    public CallController(CallService callService, CoupleAuthorizationService authService) {
        this.callService = callService;
        this.authService = authService;
    }

    @GetMapping("/ice-servers")
    public List<IceServerResponse> getIceServers() {
        return callService.getIceServers(authService.currentUserId());
    }

    @GetMapping("/incoming")
    public List<CallResponse> getIncomingCalls() {
        return callService.getIncomingCalls(authService.currentUserId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CallResponse start(@Valid @RequestBody StartRequest request) {
        return callService.start(authService.currentUserId(), request);
    }

    @GetMapping("/{callId}")
    public CallResponse getCall(@PathVariable UUID callId) {
        return callService.getCall(authService.currentUserId(), callId);
    }

    @PostMapping("/{callId}/accept")
    public CallResponse accept(@PathVariable UUID callId) {
        return callService.accept(authService.currentUserId(), callId);
    }

    @PostMapping("/{callId}/decline")
    public CallResponse decline(@PathVariable UUID callId) {
        return callService.decline(authService.currentUserId(), callId);
    }

    @PostMapping("/{callId}/end")
    public CallResponse end(@PathVariable UUID callId) {
        return callService.end(authService.currentUserId(), callId);
    }

    @PostMapping("/{callId}/heartbeat")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void heartbeat(@PathVariable UUID callId) {
        callService.heartbeat(authService.currentUserId(), callId);
    }

    @PostMapping("/{callId}/signals")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void sendSignal(@PathVariable UUID callId, @Valid @RequestBody SignalRequest request) {
        callService.sendSignal(authService.currentUserId(), callId, request);
    }

    @GetMapping("/{callId}/signals")
    public List<SignalResponse> getSignals(
            @PathVariable UUID callId,
            @RequestParam(defaultValue = "0") long after
    ) {
        return callService.getSignals(authService.currentUserId(), callId, after);
    }
}
