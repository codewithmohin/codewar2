package com.mohin.codewar;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import javax.sql.DataSource;
import java.time.Duration;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

// @Controller maps the arena, run, submit, and report routes and binds their request values.
@Controller
public class ArenaController {
    private static final long SESSION_SECONDS = 20 * 60;

    private final ProblemPicker problemPicker;
    private final JudgeService judgeService;

    public ArenaController(DataSource dataSource, JudgeService judgeService) {
        this.problemPicker = new ProblemPicker(dataSource);
        this.judgeService = judgeService;
    }

    @GetMapping("/arena")
    public String arena(@CookieValue(name = "codewar_problem", required = false) String problemValue,
                        @CookieValue(name = "codewar_name", required = false) String nameValue,
                        Model model) {
        Long problemId = parseProblem(problemValue);
        if (problemId == null) return "redirect:/";
        var problem = problemPicker.findProblem(problemId);
        if (problem.isEmpty()) return "redirect:/";
        List<JudgeService.TestCase> samples = problemPicker.tests(problemId, true);
        if (samples.isEmpty()) return "redirect:/";
        model.addAttribute("problem", problem.get());
        model.addAttribute("sample", samples.getFirst());
        model.addAttribute("playerName", decodeName(nameValue));
        return "arena";
    }

    @PostMapping("/run")
    public String run(@CookieValue(name = "codewar_problem", required = false) String problemValue,
                      @RequestParam(name = "code", defaultValue = "") String code,
                      Model model) {
        Long problemId = parseProblem(problemValue);
        if (problemId == null) {
            model.addAttribute("runMessage", "Start a problem before running code.");
            return "fragments/run-output :: output";
        }
        List<JudgeService.TestCase> samples = problemPicker.tests(problemId, true);
        if (samples.isEmpty()) {
            model.addAttribute("runMessage", "This problem has no sample test configured.");
            return "fragments/run-output :: output";
        }
        model.addAttribute("run", judgeService.runSample(code, samples.getFirst()));
        return "fragments/run-output :: output";
    }

    @PostMapping("/submit")
    public String submit(@CookieValue(name = "codewar_session", required = false) String sessionValue,
                         @CookieValue(name = "codewar_problem", required = false) String problemValue,
                         @RequestParam(name = "elapsedSeconds", defaultValue = "0") long elapsedSeconds,
                         @RequestParam(name = "code", defaultValue = "") String code,
                         RedirectAttributes redirectAttributes) {
        UUID sessionId = parseSession(sessionValue);
        Long problemId = parseProblem(problemValue);
        if (sessionId == null || problemId == null) return "redirect:/";

        var tests = problemPicker.tests(problemId, false);
        JudgeService.SubmissionResult result = judgeService.submit(code, tests);
        problemPicker.recordAttempt(sessionId, problemId, result.verdict(), result.runtimeMs(), result.memoryKb());

        long elapsed = Math.max(0, Math.min(elapsedSeconds, SESSION_SECONDS));
        redirectAttributes.addFlashAttribute("problem", problemPicker.findProblem(problemId).orElseThrow());
        redirectAttributes.addFlashAttribute("result", result);
        redirectAttributes.addFlashAttribute("quality", CodeQualityAnalyzer.analyze(code));
        redirectAttributes.addFlashAttribute("timeTaken", String.format("%02d:%02d", elapsed / 60, elapsed % 60));
        return "redirect:/result";
    }

    @GetMapping("/result")
    public String result(Model model) {
        if (!model.containsAttribute("result")) return "redirect:/";
        return "result";
    }

    private static UUID parseSession(String value) {
        try { return value == null ? null : UUID.fromString(value); }
        catch (IllegalArgumentException e) { return null; }
    }

    private static Long parseProblem(String value) {
        try { return value == null ? null : Long.valueOf(value); }
        catch (NumberFormatException e) { return null; }
    }

    private static String decodeName(String value) {
        try { return value == null ? "" : new String(Base64.getUrlDecoder().decode(value), java.nio.charset.StandardCharsets.UTF_8); }
        catch (IllegalArgumentException e) { return ""; }
    }
}
