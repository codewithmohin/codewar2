package com.mohin.codewar;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class LocalGppJudgeServiceTest {
    private final JudgeService judge = new LocalGppJudgeService();

    @Test
    void correctAnswerIsAccepted() {
        String code = "#include <iostream>\nint main(){ int n; std::cin >> n; std::cout << n * 2; }";

        JudgeService.SubmissionResult result = judge.submit(code,
                List.of(new JudgeService.TestCase("4", "8", false)));

        assertEquals("AC", result.verdict());
    }

    @Test
    void wrongAnswerIsRejected() {
        String code = "#include <iostream>\nint main(){ int n; std::cin >> n; std::cout << n; }";

        JudgeService.SubmissionResult result = judge.submit(code,
                List.of(new JudgeService.TestCase("4", "8", false)));

        assertEquals("WA", result.verdict());
    }
}
