package com.mohin.codewar;

import java.util.List;

// This interface lets a container-backed runner replace the local g++ implementation.
public interface JudgeService {
    record TestCase(String input, String expected, boolean sample) { }
    record CaseFailure(int testNumber, String input, String expected, String got, String stderr) { }
    record SampleRun(String output, String stderr, boolean timedOut, int exitCode,
                     long runtimeMs, long memoryKb, String compileError) { }
    record SubmissionResult(String verdict, int casesPassed, int totalCases, long runtimeMs,
                            long memoryKb, CaseFailure firstFailure) { }

    SampleRun runSample(String code, TestCase testCase);

    SubmissionResult submit(String code, List<TestCase> testCases);
}
