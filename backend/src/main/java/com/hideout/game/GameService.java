package com.hideout.game;

import com.hideout.common.ApiException;
import com.hideout.couple.CoupleMember;
import com.hideout.security.CoupleAuthorizationService;
import com.hideout.user.User;
import com.hideout.user.UserRepository;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GameService {
    private static final Set<String> TYPES = Set.of(
            "TIC_TAC_TOE", "TRIVIA", "CHESS", "CONNECT_FOUR", "CHECKERS",
            "LUDO", "UNO_CLASSIC", "UNO_FLIP", "UNO_ALL_WILD"
    );

    private final CoupleAuthorizationService authService;
    private final GameRepository gameRepository;
    private final GameMoveRepository moveRepository;
    private final UserRepository userRepository;

    public GameService(CoupleAuthorizationService authService, GameRepository gameRepository,
                       GameMoveRepository moveRepository, UserRepository userRepository) {
        this.authService = authService;
        this.gameRepository = gameRepository;
        this.moveRepository = moveRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<GameDtos.GameResponse> list(UUID userId) {
        CoupleMember member = authService.requireActiveMembership(userId);
        return gameRepository.findAllByCoupleIdOrderByCreatedAtDesc(member.getCouple().getId())
                .stream().map(this::toResponse).toList();
    }

    @Transactional
    public GameDtos.GameResponse create(UUID userId, GameDtos.CreateGameRequest request) {
        CoupleMember member = authService.requireActiveMembership(userId);
        String type = request.gameType().trim().toUpperCase();
        if (!TYPES.contains(type)) throw ApiException.badRequest("INVALID_GAME", "Unsupported game type.");
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "User not found."));
        CoupleGame game = new CoupleGame();
        game.setCouple(member.getCouple());
        game.setCreatedBy(user);
        game.setGameType(type);
        game.setStateJson("{}");
        return toResponse(gameRepository.save(game));
    }

    @Transactional
    public GameDtos.GameResponse move(UUID userId, UUID gameId, GameDtos.MoveRequest request) {
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "User not found."));
        CoupleMember member = authService.requireActiveMembership(userId);
        CoupleGame game = gameRepository.findByIdAndCoupleId(gameId, member.getCouple().getId())
                .orElseThrow(() -> ApiException.notFound("GAME_NOT_FOUND", "Game not found."));
        GameMove move = new GameMove();
        move.setGame(game);
        move.setUser(user);
        move.setMoveText(request.move().trim());
        moveRepository.save(move);
        game.setStateJson("{\"lastMove\":\"" + request.move().replace("\"", "") + "\"}");
        return toResponse(gameRepository.save(game));
    }

    private GameDtos.GameResponse toResponse(CoupleGame game) {
        return new GameDtos.GameResponse(game.getId(), game.getGameType(), game.getStatus(),
                game.getStateJson(), game.getWinner() == null ? null : game.getWinner().getId(),
                game.getCreatedAt(), game.getUpdatedAt());
    }
}
