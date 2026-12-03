package com.travelsplit.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AccountController {
    private final AccountService accounts;

    public AccountController(AccountService accounts) {
        this.accounts = accounts;
    }

    record Credentials(String identifier, String password) {
        @Override public String toString() { return "Credentials[redacted]"; }
    }
    record LinkCode(String code) {
        @Override public String toString() { return "LinkCode[redacted]"; }
    }
    record ErrorResponse(String message) {}

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    AccountService.Profile register(@RequestBody AccountService.Registration input, HttpServletRequest request) {
        return signIn(accounts.register(input), request);
    }

    @PostMapping("/login")
    AccountService.Profile login(@RequestBody Credentials input, HttpServletRequest request) {
        return signIn(accounts.login(input.identifier(), input.password()), request);
    }

    @GetMapping("/me")
    ResponseEntity<AccountService.Profile> me(HttpServletRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(requireProfile(request));
    }

    @PostMapping(path = "/demo", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<AccountService.Profile> demo(HttpServletRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(signIn(accounts.demoProfile(), request));
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) session.invalidate();
    }

    @PostMapping("/telegram-link")
    LinkCode link(HttpServletRequest request) {
        return new LinkCode(accounts.createLinkCode(requireProfile(request)));
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<ErrorResponse> handle(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).body(new ErrorResponse(error.getReason()));
    }

    public static AccountService.Profile currentProfile(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        return session == null ? null : (AccountService.Profile) session.getAttribute("account");
    }

    public static AccountService.Profile requireProfile(HttpServletRequest request) {
        var profile = currentProfile(request);
        if (profile == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Войдите в аккаунт.");
        return profile;
    }

    private AccountService.Profile signIn(AccountService.Profile profile, HttpServletRequest request) {
        HttpSession session = request.getSession(true);
        request.changeSessionId();
        session.setAttribute("account", profile);
        return profile;
    }
}
