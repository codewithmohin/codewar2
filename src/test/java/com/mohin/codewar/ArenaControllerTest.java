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
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.view;

@WebMvcTest(controllers = {StartController.class, ArenaController.class})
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
