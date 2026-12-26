package com.mohin.codewar;

import org.junit.jupiter.api.Test;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ProblemPickerTest {
    @Test
    void dailyProblemIsStableAndDoesNotRepeatAcrossSevenDays() throws Exception {
        DataSource dataSource = mock(DataSource.class);
        Connection connection = mock(Connection.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.prepareStatement(anyString())).thenAnswer(invocation -> {
            String sql = invocation.getArgument(0);
            PreparedStatement statement = mock(PreparedStatement.class);
            ResultSet rows = mock(ResultSet.class);
            when(statement.executeQuery()).thenReturn(rows);
            if (sql.contains("WHERE id = ?")) {
                when(rows.next()).thenReturn(true);
                when(rows.getLong("id")).thenReturn(1L);
                when(rows.getString("slug")).thenReturn("daily");
                when(rows.getString("title")).thenReturn("Daily");
            } else {
                when(rows.next()).thenReturn(true, true, true, true, true, true, true, true, false);
                when(rows.getLong("id")).thenReturn(10L, 11L, 12L, 13L, 14L, 15L, 16L, 17L);
            }
            return statement;
        });
        ProblemPicker picker = new ProblemPicker(dataSource);
        LocalDate start = LocalDate.of(2026, 12, 26);

        long first = picker.dailyProblem(start).orElseThrow().id();
        assertEquals(first, picker.dailyProblem(start).orElseThrow().id());
        Set<Long> week = new HashSet<>();
        for (int day = 0; day < 7; day++) week.add(picker.dailyProblem(start.plusDays(day)).orElseThrow().id());
        assertEquals(7, week.size());
    }

    @Test
    void findsProblemForKnownId() throws Exception {
        DataSource dataSource = mock(DataSource.class);
        Connection connection = mock(Connection.class);
        PreparedStatement statement = mock(PreparedStatement.class);
        ResultSet rows = mock(ResultSet.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.prepareStatement(anyString())).thenReturn(statement);
        when(statement.executeQuery()).thenReturn(rows);
        when(rows.next()).thenReturn(true);
        when(rows.getLong("id")).thenReturn(42L);
        when(rows.getString("slug")).thenReturn("known-problem");
        when(rows.getString("title")).thenReturn("Known Problem");

        ProblemPicker.Problem problem = new ProblemPicker(dataSource).findProblem(42).orElse(null);

        assertNotNull(problem);
        assertEquals(42L, problem.id());
        assertEquals("known-problem", problem.slug());
    }
}
