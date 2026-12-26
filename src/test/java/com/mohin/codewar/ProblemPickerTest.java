package com.mohin.codewar;

import org.junit.jupiter.api.Test;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ProblemPickerTest {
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
