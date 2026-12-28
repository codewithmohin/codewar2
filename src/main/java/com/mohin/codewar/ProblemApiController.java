package com.mohin.codewar;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.util.List;

@RestController
public class ProblemApiController {
    private final ProblemPicker problemPicker;

    public ProblemApiController(DataSource dataSource) {
        this.problemPicker = new ProblemPicker(dataSource);
    }

    @GetMapping("/api/problems")
    public List<ProblemPicker.Problem> problems(@RequestParam(name = "q", required = false) String query,
                                                @RequestParam(name = "difficulty", required = false) String difficulty) {
        return problemPicker.searchProblems(query, difficulty);
    }
}
