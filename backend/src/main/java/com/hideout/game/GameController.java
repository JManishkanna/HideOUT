package com.hideout.game;

import com.hideout.security.CoupleAuthorizationService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/games")
public class GameController {
    private final GameService gameService;
    private final CoupleAuthorizationService authService;

    public GameController(GameService gameService, CoupleAuthorizationService authService) {
        this.gameService = gameService;
        this.authService = authService;
    }

    @GetMapping
    public List<GameDtos.GameResponse> list() {
        return gameService.list(authService.currentUserId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GameDtos.GameResponse create(@Valid @RequestBody GameDtos.CreateGameRequest request) {
        return gameService.create(authService.currentUserId(), request);
    }

    @PostMapping("/{gameId}/moves")
    public GameDtos.GameResponse move(@PathVariable UUID gameId,
                                      @Valid @RequestBody GameDtos.MoveRequest request) {
        return gameService.move(authService.currentUserId(), gameId, request);
    }
}
