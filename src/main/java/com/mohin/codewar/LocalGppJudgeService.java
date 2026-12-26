package com.mohin.codewar;

import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// @Service registers this local implementation for injection through JudgeService.
@Service
public class LocalGppJudgeService implements JudgeService {
    private static final Duration COMPILE_LIMIT = Duration.ofSeconds(30);
    private static final Duration RUN_LIMIT = Duration.ofSeconds(5);
    private static final int MAX_CAPTURE = 64 * 1024;

    @Override
    public SampleRun runSample(String code, TestCase testCase) {
        Compiled compiled = compile(code);
        if (compiled.error != null) {
            deleteQuietly(compiled.directory);
            return new SampleRun("", "", compiled.timedOut, -1, 0, 0, compiled.error);
        }
        try {
            Execution execution = execute(compiled.executable, compiled.directory, testCase.input());
            return new SampleRun(execution.stdout, execution.stderr, execution.timedOut,
                    execution.exitCode, execution.runtimeMs, execution.memoryKb, "");
        } catch (Exception e) {
            return new SampleRun("", e.getMessage(), false, -1, 0, 0, "");
        } finally {
            deleteQuietly(compiled.directory);
        }
    }

    @Override
    public SubmissionResult submit(String code, List<TestCase> testCases) {
        if (testCases.isEmpty()) {
            return new SubmissionResult("RE", 0, 0, 0, 0,
                    new CaseFailure(0, "", "", "No tests are configured.", ""));
        }
        Compiled compiled = compile(code);
        if (compiled.error != null) {
            deleteQuietly(compiled.directory);
            TestCase first = testCases.getFirst();
            return new SubmissionResult(compiled.timedOut ? "TLE" : "CE", 0, testCases.size(), 0, 0,
                    new CaseFailure(1, first.input(), first.expected(), "", compiled.error));
        }

        int passed = 0;
        long slowestMs = 0;
        long memoryAtSlowest = 0;
        CaseFailure firstFailure = null;
        String verdict = "AC";
        try {
            for (int index = 0; index < testCases.size(); index++) {
                TestCase testCase = testCases.get(index);
                Execution execution = execute(compiled.executable, compiled.directory, testCase.input());
                if (execution.runtimeMs >= slowestMs) {
                    slowestMs = execution.runtimeMs;
                    memoryAtSlowest = execution.memoryKb;
                }
                if (execution.timedOut) {
                    verdict = "TLE";
                } else if (execution.exitCode != 0) {
                    verdict = "RE";
                } else if (!execution.stdout.trim().equals(testCase.expected().trim())) {
                    verdict = "WA";
                } else {
                    passed++;
                    continue;
                }
                firstFailure = new CaseFailure(index + 1, testCase.input(), testCase.expected(),
                        execution.stdout, execution.stderr);
                break;
            }
            return new SubmissionResult(verdict, passed, testCases.size(), slowestMs,
                    memoryAtSlowest, firstFailure);
        } catch (Exception e) {
            TestCase testCase = testCases.get(Math.min(passed, testCases.size() - 1));
            return new SubmissionResult("RE", passed, testCases.size(), slowestMs, memoryAtSlowest,
                    new CaseFailure(passed + 1, testCase.input(), testCase.expected(), "", e.getMessage()));
        } finally {
            deleteQuietly(compiled.directory);
        }
    }

    private static Compiled compile(String code) {
        Path directory = null;
        try {
            directory = Files.createTempDirectory("codewar-");
            Path source = directory.resolve("solution.cpp");
            Path executable = directory.resolve(isWindows() ? "solution.exe" : "solution");
            Path stdout = directory.resolve("compile.stdout");
            Path stderr = directory.resolve("compile.stderr");
            Files.writeString(source, code == null ? "" : code, StandardCharsets.UTF_8);

            ProcessBuilder builder = new ProcessBuilder("g++", "-O2", "-std=c++17",
                    source.toString(), "-o", executable.toString());
            builder.directory(directory.toFile());
            builder.redirectOutput(stdout.toFile());
            builder.redirectError(stderr.toFile());
            Process process = builder.start();
            if (!process.waitFor(COMPILE_LIMIT.toMillis(), TimeUnit.MILLISECONDS)) {
                terminate(process);
                return new Compiled(directory, executable, "Compilation exceeded 30 seconds.", true);
            }
            if (process.exitValue() != 0) {
                return new Compiled(directory, executable,
                        combine(readLimited(stdout), readLimited(stderr)), false);
            }
            return new Compiled(directory, executable, null, false);
        } catch (Exception e) {
            return new Compiled(directory, null, e.getMessage(), false);
        }
    }

    private static Execution execute(Path executable, Path directory, String input) throws Exception {
        Path stdoutFile = Files.createTempFile(directory, "run-", ".stdout");
        Path stderrFile = Files.createTempFile(directory, "run-", ".stderr");
        ProcessBuilder builder = new ProcessBuilder(executable.toString());
        builder.directory(directory.toFile());
        builder.redirectOutput(stdoutFile.toFile());
        builder.redirectError(stderrFile.toFile());
        long start = System.nanoTime();
        Process process = builder.start();
        PeakMemorySampler sampler = new PeakMemorySampler(process);
        sampler.capture();
        Thread monitor = new Thread(sampler, "codewar-memory-sampler");
        monitor.setDaemon(true);
        monitor.start();
        boolean timedOut;
        try {
            process.getOutputStream().write((input == null ? "" : input).getBytes(StandardCharsets.UTF_8));
            process.getOutputStream().close();
            timedOut = !process.waitFor(RUN_LIMIT.toMillis(), TimeUnit.MILLISECONDS);
            if (timedOut) terminate(process);
        } finally {
            sampler.stop();
            monitor.join(500);
        }
        long runtimeMs = Duration.ofNanos(System.nanoTime() - start).toMillis();
        int exitCode = process.isAlive() ? -1 : process.exitValue();
        return new Execution(readLimited(stdoutFile), readLimited(stderrFile), timedOut,
                exitCode, runtimeMs, sampler.peakKb());
    }

    private static String readLimited(Path path) throws IOException {
        if (path == null || !Files.exists(path)) return "";
        byte[] bytes;
        try (var input = Files.newInputStream(path)) {
            bytes = input.readNBytes(MAX_CAPTURE + 1);
        }
        String text = new String(bytes, 0, Math.min(bytes.length, MAX_CAPTURE), StandardCharsets.UTF_8);
        return bytes.length > MAX_CAPTURE ? text + "\n[output truncated]" : text;
    }

    private static String combine(String stdout, String stderr) {
        if (stdout.isBlank()) return stderr;
        if (stderr.isBlank()) return stdout;
        return stdout + System.lineSeparator() + stderr;
    }

    private static void terminate(Process process) {
        process.descendants().forEach(child -> {
            try { child.destroyForcibly(); } catch (Exception ignored) { }
        });
        process.destroyForcibly();
        try { process.waitFor(1, TimeUnit.SECONDS); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }

    private static void deleteQuietly(Path directory) {
        if (directory == null || !Files.exists(directory)) return;
        try (var paths = Files.walk(directory)) {
            paths.sorted(Comparator.reverseOrder()).forEach(path -> {
                try { Files.deleteIfExists(path); } catch (IOException ignored) { }
            });
        } catch (IOException ignored) { }
    }

    private static boolean isWindows() {
        return System.getProperty("os.name", "").toLowerCase(Locale.ROOT).contains("win");
    }

    private record Compiled(Path directory, Path executable, String error, boolean timedOut) { }
    private record Execution(String stdout, String stderr, boolean timedOut, int exitCode,
                             long runtimeMs, long memoryKb) { }

    private static final class PeakMemorySampler implements Runnable {
        private final Process process;
        private final AtomicLong peak = new AtomicLong();
        private volatile boolean running = true;

        private PeakMemorySampler(Process process) { this.process = process; }

        @Override
        public void run() {
            capture();
            while (running && process.isAlive()) {
                capture();
                try { Thread.sleep(100); } catch (InterruptedException e) { Thread.currentThread().interrupt(); break; }
            }
            capture();
        }

        private void capture() { peak.accumulateAndGet(sampleKb(process.pid()), Math::max); }
        private void stop() { running = false; }
        private long peakKb() { return peak.get(); }

        private static long sampleKb(long pid) {
            if (System.getProperty("os.name", "").toLowerCase(Locale.ROOT).contains("win")) {
                return sampleWindows(pid);
            }
            Path status = Path.of("/proc", Long.toString(pid), "status");
            if (Files.isReadable(status)) {
                try {
                    for (String line : Files.readAllLines(status)) {
                        if (line.startsWith("VmHWM:")) return parseKb(line);
                        if (line.startsWith("VmRSS:")) return parseKb(line);
                    }
                } catch (IOException ignored) { }
                return 0;
            }
            return samplePs(pid);
        }

        private static long sampleWindows(long pid) {
            try {
                Process process = new ProcessBuilder("tasklist", "/FI", "PID eq " + pid, "/FO", "CSV", "/NH").start();
                if (!process.waitFor(1, TimeUnit.SECONDS)) { process.destroyForcibly(); return 0; }
                String text = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
                Matcher matcher = Pattern.compile("\\\"([0-9,]+) K\\\"").matcher(text);
                long peak = 0;
                while (matcher.find()) peak = Math.max(peak, Long.parseLong(matcher.group(1).replace(",", "")));
                return peak;
            } catch (Exception ignored) { return 0; }
        }

        private static long samplePs(long pid) {
            try {
                Process process = new ProcessBuilder("ps", "-o", "rss=", "-p", Long.toString(pid)).start();
                if (!process.waitFor(1, TimeUnit.SECONDS)) { process.destroyForcibly(); return 0; }
                String text = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8).trim();
                return text.isEmpty() ? 0 : Long.parseLong(text.split("\\s+")[0]);
            } catch (Exception ignored) { return 0; }
        }

        private static long parseKb(String line) {
            Matcher matcher = Pattern.compile("(\\d+)").matcher(line);
            return matcher.find() ? Long.parseLong(matcher.group(1)) : 0;
        }
    }
}
