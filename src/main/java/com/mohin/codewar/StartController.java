package com.mohin.codewar;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import javax.sql.DataSource;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

// @Controller exposes the MVC routes; mapping annotations bind each URL and form field.
@Controller
public class StartController {
    private static final List<String> TOPICS = List.of(
            "Arrays", "Strings", "Hashing", "Two Pointers", "Stack", "Trees", "Graphs", "DP", "Binary Search", "Sorting");
    private static final List<String> DIFFICULTIES = List.of("Easy", "Medium", "Advanced");

    private final ProblemPicker problemPicker;

    public StartController(DataSource dataSource) {
        this.problemPicker = new ProblemPicker(dataSource);
    }

    @GetMapping("/")
    public String home(Model model) {
        model.addAttribute("topics", TOPICS);
        model.addAttribute("difficulties", DIFFICULTIES);
        List<ProblemPicker.Problem> problems = problemPicker.searchProblems(null);
        model.addAttribute("problems", problems);
        ProblemPicker.Problem dailyProblem = problems.isEmpty() ? null
                : problems.get((int) Math.floorMod(LocalDate.now().toEpochDay(), problems.size()));
        model.addAttribute("dailyProblem", dailyProblem);
        return "home";
    }

    @GetMapping("/daily")
    public String daily(HttpServletRequest request, HttpServletResponse response, Model model) {
        var problem = problemPicker.dailyProblem(LocalDate.now());
        if (problem.isEmpty()) {
            model.addAttribute("error", "There are no problems available today.");
            return home(model);
        }
        UUID sessionId = UUID.randomUUID();
        problemPicker.createSession(sessionId, "Daily Challenger");
        addCookie(response, "codewar_session", sessionId.toString(), request);
        addCookie(response, "codewar_name",
                Base64.getUrlEncoder().withoutPadding().encodeToString("Daily Challenger".getBytes(StandardCharsets.UTF_8)), request);
        addCookie(response, "codewar_problem", Long.toString(problem.get().id()), request);
        return "redirect:/arena";
    }

    @PostMapping("/start")
    public String start(@RequestParam(name = "name", defaultValue = "") String submittedName,
                        @RequestParam(name = "topic", defaultValue = "") String topic,
                        @RequestParam(name = "difficulty", defaultValue = "") String difficulty,
                        HttpServletRequest request,
                        HttpServletResponse response,
                        Model model,
                        RedirectAttributes redirectAttributes) {
        String name = submittedName.strip();
        if (name.isEmpty() || name.length() > 60 || !TOPICS.contains(topic) || !DIFFICULTIES.contains(difficulty)) {
            model.addAttribute("error", "Enter a name and choose a valid topic and difficulty.");
            return home(model);
        }

        UUID sessionId = UUID.randomUUID();
        problemPicker.createSession(sessionId, name);
        var selected = problemPicker.pick(sessionId, topic, difficulty);
        boolean fallback = selected.isEmpty();
        if (fallback) selected = problemPicker.pickTopic(sessionId, topic);
        if (selected.isEmpty()) {
            model.addAttribute("error", "There are no unattempted " + topic + " problems available. Choose another topic.");
            return home(model);
        }

        addCookie(response, "codewar_session", sessionId.toString(), request);
        addCookie(response, "codewar_name",
                Base64.getUrlEncoder().withoutPadding().encodeToString(name.getBytes(StandardCharsets.UTF_8)), request);
        addCookie(response, "codewar_problem", Long.toString(selected.get()), request);
        if (fallback) {
            redirectAttributes.addFlashAttribute("pickerMessage",
                    "No unattempted " + difficulty + " problems remain in " + topic + "; showing another unattempted problem from that topic.");
        }
        return "redirect:/arena";
    }

    @GetMapping("/next")
    public String next(@CookieValue(name = "codewar_session", required = false) String sessionValue,
                       @CookieValue(name = "codewar_problem", required = false) String problemValue,
                       HttpServletRequest request,
                       HttpServletResponse response,
                       RedirectAttributes redirectAttributes) {
        UUID sessionId = parseSession(sessionValue);
        if (sessionId == null) return "redirect:/";
        Long currentProblem = parseProblem(problemValue);
        var selected = problemPicker.pickAny(sessionId);
        if (selected.isEmpty() || selected.get().equals(currentProblem)) {
            if (selected.isPresent()) selected = problemPicker.pickAny(sessionId, selected.get());
        }
        if (selected.isEmpty() || selected.get().equals(currentProblem)) {
            redirectAttributes.addFlashAttribute("error", "You have attempted every available problem in this session.");
            return "redirect:/";
        }
        addCookie(response, "codewar_problem", Long.toString(selected.get()), request);
        return "redirect:/arena";
    }

    private static UUID parseSession(String value) {
        try {
            return value == null ? null : UUID.fromString(value);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static Long parseProblem(String value) {
        try {
            return value == null ? null : Long.valueOf(value);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static void addCookie(HttpServletResponse response, String name, String value, HttpServletRequest request) {
        ResponseCookie cookie = ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(request.isSecure())
                .sameSite("Lax")
                .path("/")
                .maxAge(Duration.ofDays(30))
                .build();
        response.addHeader("Set-Cookie", cookie.toString());
    }
}
