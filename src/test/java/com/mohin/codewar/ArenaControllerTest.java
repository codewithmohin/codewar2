package com.mohin.codewar;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.view;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;

@WebMvcTest(controllers = {StartController.class, ArenaController.class, ProblemApiController.class})
class ArenaControllerTest {
    @Autowired MockMvc mvc;

    @MockitoBean DataSource dataSource;
    @MockitoBean JudgeService judgeService;

    @Test
    void homePageReturnsOk() throws Exception {
        Connection connection = mock(Connection.class);
        PreparedStatement statement = mock(PreparedStatement.class);
        ResultSet rows = mock(ResultSet.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.prepareStatement(anyString())).thenReturn(statement);
        when(statement.executeQuery()).thenReturn(rows);
        when(rows.next()).thenReturn(false);
        mvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(view().name("home"));
    }

    @Test
    void homePageRendersEachProblemDifficultyBesideItsTitle() throws Exception {
        Connection connection = mock(Connection.class);
        PreparedStatement statement = mock(PreparedStatement.class);
        ResultSet rows = mock(ResultSet.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.prepareStatement(anyString())).thenReturn(statement);
        when(statement.executeQuery()).thenReturn(rows);
        when(rows.next()).thenReturn(true, true, false);
        org.mockito.Mockito.lenient().when(rows.getLong("id")).thenReturn(1L, 2L);
        org.mockito.Mockito.lenient().when(rows.getInt("ask_count")).thenReturn(0);
        when(rows.getString("title")).thenReturn("Array Sum", "Graph Paths");
        when(rows.getString("difficulty")).thenReturn("Easy", "Advanced");
        for (String column : new String[] {"slug", "topic", "statement", "input_format", "output_format",
                "examples", "constraints", "starter_code", "company_tags"}) {
            when(rows.getString(column)).thenReturn("");
        }

        mvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "<li class=\"problem-row\" data-difficulty=\"Easy\">")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "<span class=\"problem-status\" aria-hidden=\"true\"></span>")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "<a class=\"problem-title\" href=\"/daily\">Array Sum</a>")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "<span class=\"problem-topic\"></span>")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "<span class=\"problem-difficulty problem-difficulty-easy\">Easy</span>")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "<li class=\"problem-row\" data-difficulty=\"Advanced\">")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "<a class=\"problem-title\" href=\"/daily\">Graph Paths</a>")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "<span class=\"problem-difficulty problem-difficulty-advanced\">Advanced</span>")));
    }

    @Test
    void homePageRendersEditableLabeledProblemSearchInput() throws Exception {
        Connection connection = mock(Connection.class);
        PreparedStatement statement = mock(PreparedStatement.class);
        ResultSet rows = mock(ResultSet.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.prepareStatement(anyString())).thenReturn(statement);
        when(statement.executeQuery()).thenReturn(rows);
        when(rows.next()).thenReturn(false);

        mvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("for=\"problem-search-input\">Search problems")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "id=\"problem-search-input\" name=\"q\" type=\"search\" placeholder=\"Search problems...\" autocomplete=\"off\">")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "<select class=\"problem-filter\" id=\"problem-filter\" aria-label=\"Filter by difficulty\">")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "const problemRows = Array.from(document.querySelectorAll('.problem-row'));")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "searchInput.addEventListener('input', filterProblems);")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "difficultyFilter.addEventListener('change', filterProblems);")));
    }

    @Test
    void homePageRendersEmptyProblemMessageWhenThereAreNoProblems() throws Exception {
        Connection connection = mock(Connection.class);
        PreparedStatement statement = mock(PreparedStatement.class);
        ResultSet rows = mock(ResultSet.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.prepareStatement(anyString())).thenReturn(statement);
        when(statement.executeQuery()).thenReturn(rows);
        when(rows.next()).thenReturn(false);

        mvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "<p class=\"problem-empty\" id=\"problem-empty\" hidden>No problems found.</p>")));
    }

    @Test
    void problemSearchUsesBoundSubstringAndReturnsMatchingProblem() throws Exception {
        Connection connection = mock(Connection.class);
        PreparedStatement statement = mock(PreparedStatement.class);
        ResultSet rows = mock(ResultSet.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.prepareStatement(anyString())).thenReturn(statement);
        when(statement.executeQuery()).thenReturn(rows);
        when(rows.next()).thenReturn(true, false);
        stubProblemRow(rows);

        mvc.perform(get("/api/problems").param("q", "hash"))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$[0].title").value("Hash Table"));

        verify(connection).prepareStatement(org.mockito.ArgumentMatchers.argThat(sql ->
                sql.contains("position(lower(?) in lower(title)) > 0")));
        verify(statement).setString(1, "hash");
    }

    @Test
    void problemSearchFiltersByDifficulty() throws Exception {
        Connection connection = mock(Connection.class);
        PreparedStatement statement = mock(PreparedStatement.class);
        ResultSet rows = mock(ResultSet.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.prepareStatement(anyString())).thenReturn(statement);
        when(statement.executeQuery()).thenReturn(rows);
        when(rows.next()).thenReturn(true, false);
        stubProblemRow(rows);

        mvc.perform(get("/api/problems").param("difficulty", "Easy"))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$[0].difficulty").value("Easy"));

        verify(connection).prepareStatement(org.mockito.ArgumentMatchers.argThat(sql -> sql.contains("WHERE difficulty = ?")));
        verify(statement).setString(1, "Easy");
    }

    @Test
    void problemSearchCombinesTitleAndDifficultyFilters() throws Exception {
        Connection connection = mock(Connection.class);
        PreparedStatement statement = mock(PreparedStatement.class);
        ResultSet rows = mock(ResultSet.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.prepareStatement(anyString())).thenReturn(statement);
        when(statement.executeQuery()).thenReturn(rows);
        when(rows.next()).thenReturn(true, false);
        stubProblemRow(rows);

        mvc.perform(get("/api/problems").param("q", "hash").param("difficulty", "Easy"))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$[0].title").value("Hash Table"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$[0].difficulty").value("Easy"));

        verify(connection).prepareStatement(org.mockito.ArgumentMatchers.argThat(sql ->
                sql.contains("position(lower(?) in lower(title)) > 0 AND difficulty = ?")));
        verify(statement).setString(1, "hash");
        verify(statement).setString(2, "Easy");
    }

    @Test
    void problemSearchExposesDifficultyForEachProblem() throws Exception {
        Connection connection = mock(Connection.class);
        PreparedStatement statement = mock(PreparedStatement.class);
        ResultSet rows = mock(ResultSet.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.prepareStatement(anyString())).thenReturn(statement);
        when(statement.executeQuery()).thenReturn(rows);
        when(rows.next()).thenReturn(true, true, false);
        when(rows.getLong("id")).thenReturn(1L, 2L);
        when(rows.getString("slug")).thenReturn("hash-table", "tree-traversal");
        when(rows.getString("title")).thenReturn("Hash Table", "Tree Traversal");
        when(rows.getString("topic")).thenReturn("Hashing", "Trees");
        when(rows.getString("difficulty")).thenReturn("Easy", "Advanced");
        when(rows.getString("statement")).thenReturn("Find a value.");
        when(rows.getString("input_format")).thenReturn("Input");
        when(rows.getString("output_format")).thenReturn("Output");
        when(rows.getString("examples")).thenReturn("[]");
        when(rows.getString("constraints")).thenReturn("None");
        when(rows.getString("starter_code")).thenReturn("");
        when(rows.getString("company_tags")).thenReturn("");
        when(rows.getInt("ask_count")).thenReturn(0);

        mvc.perform(get("/api/problems"))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$[0].difficulty").value("Easy"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$[1].difficulty").value("Advanced"));
    }

    @Test
    void problemSearchReturnsEmptyForNonmatchingTitleAndLiteralWildcard() throws Exception {
        Connection connection = mock(Connection.class);
        java.util.List<PreparedStatement> statements = new java.util.ArrayList<>();
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.prepareStatement(anyString())).thenAnswer(invocation -> {
            String sql = invocation.getArgument(0);
            PreparedStatement statement = mock(PreparedStatement.class);
            ResultSet rows = mock(ResultSet.class);
            statements.add(statement);
            when(statement.executeQuery()).thenReturn(rows);
            when(rows.next()).thenReturn(false);
            return statement;
        });

        mvc.perform(get("/api/problems").param("q", "missing title"))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content().json("[]"));
        mvc.perform(get("/api/problems").param("q", "%"))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content().json("[]"));

        org.mockito.ArgumentCaptor<String> sqlCaptor = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(connection, times(2)).prepareStatement(sqlCaptor.capture());
        org.junit.jupiter.api.Assertions.assertTrue(sqlCaptor.getAllValues().stream()
                .allMatch(sql -> sql.contains("position(lower(?) in lower(title)) > 0")));
        verify(statements.get(0)).setString(1, "missing title");
        verify(statements.get(1)).setString(1, "%");
    }

    private static void stubProblemRow(ResultSet rows) throws Exception {
        when(rows.getLong("id")).thenReturn(1L);
        when(rows.getString("slug")).thenReturn("hash-table");
        when(rows.getString("title")).thenReturn("Hash Table");
        when(rows.getString("topic")).thenReturn("Hashing");
        when(rows.getString("difficulty")).thenReturn("Easy");
        when(rows.getString("statement")).thenReturn("Find a value.");
        when(rows.getString("input_format")).thenReturn("Input");
        when(rows.getString("output_format")).thenReturn("Output");
        when(rows.getString("examples")).thenReturn("[]");
        when(rows.getString("constraints")).thenReturn("None");
        when(rows.getString("starter_code")).thenReturn("");
        when(rows.getString("company_tags")).thenReturn("");
        when(rows.getInt("ask_count")).thenReturn(0);
    }

    @Test
    void submissionRedirectsToResultPage() throws Exception {
        UUID sessionId = UUID.randomUUID();
        Connection connection = mock(Connection.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.prepareStatement(anyString())).thenAnswer(invocation -> {
            String sql = invocation.getArgument(0);
            PreparedStatement statement = mock(PreparedStatement.class);
            ResultSet rows = mock(ResultSet.class);
            when(statement.executeQuery()).thenReturn(rows);
            if (sql.contains("problem_tests")) {
                when(rows.next()).thenReturn(true, false);
                when(rows.getString("input")).thenReturn("1");
                when(rows.getString("expected")).thenReturn("1");
                when(rows.getBoolean("is_sample")).thenReturn(false);
            } else if (sql.contains("FROM public.problems")) {
                when(rows.next()).thenReturn(true);
                when(rows.getLong("id")).thenReturn(1L);
                when(rows.getString("slug")).thenReturn("test-problem");
                when(rows.getString("title")).thenReturn("Test Problem");
                when(rows.getString("topic")).thenReturn("Arrays");
                when(rows.getString("difficulty")).thenReturn("Easy");
                when(rows.getString("statement")).thenReturn("Test statement");
                when(rows.getString("input_format")).thenReturn("Input");
                when(rows.getString("output_format")).thenReturn("Output");
                when(rows.getString("examples")).thenReturn("[]");
                when(rows.getString("constraints")).thenReturn("None");
                when(rows.getString("starter_code")).thenReturn("");
                when(rows.getString("company_tags")).thenReturn("");
                when(rows.getInt("ask_count")).thenReturn(0);
            }
            return statement;
        });
        when(judgeService.submit(anyString(), anyList()))
                .thenReturn(new JudgeService.SubmissionResult("AC", 1, 1, 1, 1, null));

        mvc.perform(post("/submit")
                        .cookie(new jakarta.servlet.http.Cookie("codewar_session", sessionId.toString()),
                                new jakarta.servlet.http.Cookie("codewar_problem", "1"))
                        .param("code", "int main() { return 0; }")
                        .param("elapsedSeconds", "12"))
                .andExpect(status().is3xxRedirection())
                .andExpect(view().name("redirect:/result"));

        verify(judgeService).submit(anyString(), anyList());
    }
}
