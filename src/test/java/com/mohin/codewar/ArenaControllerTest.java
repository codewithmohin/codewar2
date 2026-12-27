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
                        "id=\"problem-search-input\" name=\"q\" type=\"search\" placeholder=\"Search problems...\" autocomplete=\"off\">")));
    }

    @Test
    void homePageKeepsMultipleDifficultyLabelsBesideTitlesAtNarrowWidths() throws Exception {
        Connection connection = mock(Connection.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.prepareStatement(anyString())).thenAnswer(invocation -> {
            PreparedStatement statement = mock(PreparedStatement.class);
            ResultSet rows = mock(ResultSet.class);
            when(statement.executeQuery()).thenReturn(rows);
            String sql = invocation.getArgument(0);
            if (sql.contains("FROM public.problems")) {
                if (sql.contains("WHERE position")) {
                    when(rows.next()).thenReturn(false);
                } else {
                    when(rows.next()).thenReturn(true, true, false);
                    when(rows.getLong("id")).thenReturn(1L, 2L);
                    when(rows.getString("slug")).thenReturn("sum", "tree-walk");
                    when(rows.getString("title")).thenReturn("A very long problem title that wraps cleanly", "Tree Walk");
                    when(rows.getString("topic")).thenReturn("Arrays", "Trees");
                    when(rows.getString("difficulty")).thenReturn("Easy", "Advanced Challenge");
                    when(rows.getString("statement")).thenReturn("Statement");
                    when(rows.getString("input_format")).thenReturn("Input");
                    when(rows.getString("output_format")).thenReturn("Output");
                    when(rows.getString("examples")).thenReturn("[]");
                    when(rows.getString("constraints")).thenReturn("None");
                    when(rows.getString("starter_code")).thenReturn("");
                    when(rows.getString("company_tags")).thenReturn("");
                    when(rows.getInt("ask_count")).thenReturn(0);
                }
            }
            return statement;
        });

        mvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(view().name("home"))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Easy")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Advanced Challenge")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("class=\"problem-title\"")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("min-width:0")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("max-width:45%")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("overflow-wrap:anywhere")));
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
