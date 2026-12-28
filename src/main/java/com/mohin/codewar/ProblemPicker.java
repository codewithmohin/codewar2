package com.mohin.codewar;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public final class ProblemPicker {
    private final DataSource dataSource;

    ProblemPicker(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    void createSession(UUID sessionId, String name) {
        try (Connection connection = dataSource.getConnection();
             PreparedStatement statement = connection.prepareStatement(
                     "INSERT INTO public.sessions (session_id, name) VALUES (?, ?)")) {
            statement.setObject(1, sessionId);
            statement.setString(2, name);
            statement.executeUpdate();
        } catch (SQLException e) {
            throw new IllegalStateException("Could not create practice session", e);
        }
    }

    Optional<Long> pick(UUID sessionId, String topic, String difficulty) {
        return pickWith("p.topic = ? AND p.difficulty = ?", statement -> {
            statement.setString(1, topic);
            statement.setString(2, difficulty);
            statement.setObject(3, sessionId);
        });
    }

    Optional<Long> pickTopic(UUID sessionId, String topic) {
        return pickWith("p.topic = ?", statement -> {
            statement.setString(1, topic);
            statement.setObject(2, sessionId);
        });
    }

    Optional<Long> pickAny(UUID sessionId) {
        return pickWith("TRUE", statement -> statement.setObject(1, sessionId));
    }

    Optional<Long> pickAny(UUID sessionId, long excludeProblemId) {
        return pickWith("p.id <> ?", statement -> {
            statement.setLong(1, excludeProblemId);
            statement.setObject(2, sessionId);
        });
    }

    Optional<Problem> findProblem(long id) {
        String sql = """
                SELECT id, slug, title, topic, difficulty, statement, input_format, output_format,
                       examples::text AS examples, constraints, starter_code,
                       array_to_string(company_tags, ', ') AS company_tags, ask_count
                FROM public.problems WHERE id = ?
                """;
        try (Connection connection = dataSource.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, id);
            try (ResultSet rows = statement.executeQuery()) {
                if (!rows.next()) return Optional.empty();
                return Optional.of(readProblem(rows));
            }
        } catch (SQLException e) {
            throw new IllegalStateException("Could not load problem", e);
        }
    }

    List<Problem> searchProblems(String query) {
        return searchProblems(query, null);
    }

    List<Problem> searchProblems(String query, String difficulty) {
        boolean titleFiltered = query != null && !query.isBlank();
        boolean difficultyFiltered = difficulty != null && !difficulty.isBlank();
        List<String> conditions = new ArrayList<>();
        if (titleFiltered) conditions.add("position(lower(?) in lower(title)) > 0");
        if (difficultyFiltered) conditions.add("difficulty = ?");
        String sql = """
                SELECT id, slug, title, topic, difficulty, statement, input_format, output_format,
                       examples::text AS examples, constraints, starter_code,
                       array_to_string(company_tags, ', ') AS company_tags, ask_count
                FROM public.problems
                %s
                ORDER BY id
                """.formatted(conditions.isEmpty() ? "" : "WHERE " + String.join(" AND ", conditions));
        List<Problem> problems = new ArrayList<>();
        try (Connection connection = dataSource.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            int parameter = 1;
            if (titleFiltered) statement.setString(parameter++, query.strip());
            if (difficultyFiltered) statement.setString(parameter, difficulty.strip());
            try (ResultSet rows = statement.executeQuery()) {
                while (rows.next()) problems.add(readProblem(rows));
            }
            return problems;
        } catch (SQLException e) {
            throw new IllegalStateException("Could not search problems", e);
        }
    }

    Optional<Problem> dailyProblem(LocalDate date) {
        String sql = """
                SELECT id, slug, title, topic, difficulty, statement, input_format, output_format,
                       examples::text AS examples, constraints, starter_code,
                       array_to_string(company_tags, ', ') AS company_tags, ask_count
                FROM public.problems
                ORDER BY id
                """;
        List<Problem> problems = new ArrayList<>();
        try (Connection connection = dataSource.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql);
             ResultSet rows = statement.executeQuery()) {
            while (rows.next()) problems.add(readProblem(rows));
        } catch (SQLException e) {
            throw new IllegalStateException("Could not choose the daily problem", e);
        }
        if (problems.isEmpty()) return Optional.empty();
        int index = (int) Math.floorMod(date.toEpochDay(), problems.size());
        return Optional.of(problems.get(index));
    }

    private Problem readProblem(ResultSet rows) throws SQLException {
        return new Problem(
                rows.getLong("id"), rows.getString("slug"), rows.getString("title"),
                rows.getString("topic"), rows.getString("difficulty"), rows.getString("statement"),
                rows.getString("input_format"), rows.getString("output_format"), rows.getString("examples"),
                rows.getString("constraints"), rows.getString("starter_code"),
                rows.getString("company_tags"), rows.getInt("ask_count"));
    }

    List<JudgeService.TestCase> tests(long problemId, boolean sampleOnly) {
        String sql = """
                SELECT input, expected, is_sample
                FROM public.problem_tests
                WHERE problem_id = ? AND (? = FALSE OR is_sample = TRUE)
                ORDER BY test_order
                """;
        List<JudgeService.TestCase> tests = new ArrayList<>();
        try (Connection connection = dataSource.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, problemId);
            statement.setBoolean(2, sampleOnly);
            try (ResultSet rows = statement.executeQuery()) {
                while (rows.next()) {
                    tests.add(new JudgeService.TestCase(
                            rows.getString("input"), rows.getString("expected"), rows.getBoolean("is_sample")));
                }
            }
            return tests;
        } catch (SQLException e) {
            throw new IllegalStateException("Could not load problem tests", e);
        }
    }

    void recordAttempt(UUID sessionId, long problemId, String verdict, long runtimeMs, long memoryKb) {
        String sql = """
                INSERT INTO public.attempts (session_id, problem_id, verdict, runtime_ms, memory_kb)
                VALUES (?, ?, ?, ?, ?)
                """;
        try (Connection connection = dataSource.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setObject(1, sessionId);
            statement.setLong(2, problemId);
            statement.setString(3, verdict);
            statement.setLong(4, Math.max(0, runtimeMs));
            statement.setLong(5, Math.max(0, memoryKb));
            statement.executeUpdate();
        } catch (SQLException e) {
            throw new IllegalStateException("Could not save attempt", e);
        }
    }

    private Optional<Long> pickWith(String condition, Binder binder) {
        String sql = """
                SELECT p.id
                FROM public.problems p
                WHERE %s AND NOT EXISTS (
                    SELECT 1 FROM public.attempts a
                    WHERE a.session_id = ? AND a.problem_id = p.id
                )
                ORDER BY random()
                LIMIT 1
                """.formatted(condition);
        try (Connection connection = dataSource.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            binder.bind(statement);
            try (ResultSet rows = statement.executeQuery()) {
                return rows.next() ? Optional.of(rows.getLong("id")) : Optional.empty();
            }
        } catch (SQLException e) {
            throw new IllegalStateException("Could not choose a problem", e);
        }
    }

    private interface Binder {
        void bind(PreparedStatement statement) throws SQLException;
    }

    public record Problem(long id, String slug, String title, String topic, String difficulty,
                          String statement, String inputFormat, String outputFormat, String examples,
                          String constraints, String starterCode, String companyTags, int askCount) { }
}
