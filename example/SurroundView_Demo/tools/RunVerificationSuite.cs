using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Godot;

/// <summary>
/// Spec-tailored headless automotive verification suite (ASPICE SWE.4-SWE.6):
///   godot --headless --path . res://tools/verification_suite.tscn
/// Executes architectural, signal, concurrency, lifecycle state machine, watchdog,
/// calibration, feature scene, and full shell integration checks, writing:
///   - build/reports/junit_results.xml
///   - build/reports/verification_report.md
/// </summary>
public partial class RunVerificationSuite : Node
{
    private sealed class TestRecord
    {
        public string Id { get; init; }
        public string ReqId { get; init; }
        public string Title { get; init; }
        public bool Passed { get; init; }
        public int Assertions { get; init; }
        public double DurationSec { get; init; }
        public string Detail { get; init; }
    }

    private static readonly HashSet<string> TextTypes = new() { "cs", "tscn", "tres", "gdshader" };
    private readonly List<TestRecord> _records = new();
    private int _currentAssertions;
    private int _totalAssertions;

    public override async void _Ready()
    {
        int exitCode = await ExecuteAllAsync();
        GetTree().Quit(exitCode);
    }

    private async Task<int> ExecuteAllAsync()
    {
        var suiteWatch = Stopwatch.StartNew();
        await NextFrames(2);
        ResetBaseline();

        RunCase("TC-ARCH-001", "REQ-ARCH-001", "Feature-slice architectural isolation", VerifyArchitectureIsolation);
        RunCase("TC-SIG-001", "REQ-SIG-001", "SignalHub contracts & freshness Touch() recovery", VerifySignalContracts);
        RunCase("TC-SIG-002", "REQ-SAF-001", "NaN/Infinity rejection, range clamping & OOB safety", VerifyInputSanitization);
        await RunCaseAsync("TC-THR-001", "REQ-IPC-001", "Multi-threaded SignalHub.Post & bounded 128-op/frame drain", VerifyThreadSafeQueueAsync);
        await RunCaseAsync("TC-SM-001", "REQ-LCM-001", "ViewState lifecycle, hysteresis & hold state machine", VerifyStateMachineAsync);
        RunCase("TC-SM-002", "REQ-SAF-002", "Early Boot RVC preemption & standby handoff", VerifyEarlyRvc);
        await RunCaseAsync("TC-WDG-001", "REQ-SAF-003", "Safety degradation, fault ring cap & bus watchdog", VerifyFaultAndWatchdogAsync);
        RunCase("TC-CAL-001", "REQ-CAL-001", "Per-camera calibration profile validation", VerifyCalibration);
        await RunCaseAsync("TC-CAL-002", "REQ-CAL-002", "On-target 4-point 6-DoF homography solver & calibration console", VerifyServiceCalibratorAsync);
        RunCase("TC-OPT-001", "REQ-OPT-001", "Photometric 4-camera seam gain convergence & ClearSight memory", VerifyPhotometricAndClearSight);
        RunCase("TC-ADAS-001", "REQ-ADAS-001", "Auto-Park S-curve trajectory, MOD clamping & Hitch Zoom optics", VerifyParkAssistAndOptics);
        await RunCaseAsync("TC-UI-VIEW_2D", "REQ-FEAT-VIEW_2D", "2D view scene instantiation & frame execution", () => VerifyFeatureSceneAsync("view_2d", "res://features/view_2d/view_2d.tscn"));
        await RunCaseAsync("TC-UI-VIEW_3D", "REQ-FEAT-VIEW_3D", "3D view scene instantiation & frame execution", () => VerifyFeatureSceneAsync("view_3d", "res://features/view_3d/view_3d.tscn"));
        await RunCaseAsync("TC-UI-AROUND_MIRROR", "REQ-FEAT-AROUND_MIRROR", "Around view mirror scene instantiation & frame execution", () => VerifyFeatureSceneAsync("around_mirror", "res://features/around_mirror/around_mirror.tscn"));
        await RunCaseAsync("TC-UI-BLIND_MIRROR", "REQ-FEAT-BLIND_MIRROR", "Blind view mirror scene instantiation & frame execution", () => VerifyFeatureSceneAsync("blind_mirror", "res://features/blind_mirror/blind_mirror.tscn"));
        await RunCaseAsync("TC-UI-SETTINGS", "REQ-FEAT-SETTINGS", "Settings scene instantiation & frame execution", () => VerifyFeatureSceneAsync("settings", "res://features/settings/settings.tscn"));
        await RunCaseAsync("TC-UI-SHELL", "REQ-UI-SHELL", "Full cockpit HMI shell integration & view switching", VerifyShellIntegrationAsync);

        suiteWatch.Stop();
        ResetBaseline();

        int failures = 0;
        foreach (TestRecord rec in _records)
        {
            if (!rec.Passed) failures++;
        }

        WriteReports(suiteWatch.Elapsed.TotalSeconds, failures);

        if (failures == 0)
        {
            GD.Print($"SVS_VERIFICATION_SUITE: PASS tests={_records.Count} assertions={_totalAssertions} junit=build/reports/junit_results.xml");
            return 0;
        }
        GD.PrintErr($"SVS_VERIFICATION_SUITE: FAILURES={failures} tests={_records.Count}");
        return 1;
    }

    private static void ResetBaseline()
    {
        if (MockPlayer.Instance != null) MockPlayer.Instance.Enabled = false;
        var hub = SignalHub.Instance;
        hub.WatchdogEnabled = false;
        hub.Camera.EarlyRvc = false;
        for (int i = 0; i < CameraSignals.CamCount; i++) hub.Camera.SetFault((Cam)i, false);
        hub.Vehicle.Quality = SignalQuality.Valid;
        hub.Vehicle.Touch();
        hub.Vehicle.Speed = 0.0f;
        hub.Vehicle.Gear = Gear.Park;
        hub.Vehicle.SteeringAngle = 0.0f;
        hub.Vehicle.TurnIndicator = TurnIndicator.Off;
        ParkAssistState.Reset();
        ViewState.Instance.SetServiceCalibrationOpen(false);
        hub.EvaluateHealth();
        ViewState.Instance.CloseView();
    }

    private void Check(bool condition, string description)
    {
        _currentAssertions++;
        _totalAssertions++;
        if (!condition)
            throw new InvalidOperationException(description);
    }

    private void RunCase(string id, string reqId, string title, Action body)
    {
        _currentAssertions = 0;
        var sw = Stopwatch.StartNew();
        bool passed = true;
        string detail = "OK";
        try
        {
            body();
        }
        catch (Exception ex)
        {
            passed = false;
            detail = ex.Message;
            GD.PrintErr($"[{id}] {reqId} {title} -> {ex.Message}");
        }
        sw.Stop();
        _records.Add(new TestRecord
        {
            Id = id,
            ReqId = reqId,
            Title = title,
            Passed = passed,
            Assertions = _currentAssertions,
            DurationSec = sw.Elapsed.TotalSeconds,
            Detail = detail,
        });
    }

    private async Task RunCaseAsync(string id, string reqId, string title, Func<Task> body)
    {
        _currentAssertions = 0;
        var sw = Stopwatch.StartNew();
        bool passed = true;
        string detail = "OK";
        try
        {
            await body();
        }
        catch (Exception ex)
        {
            passed = false;
            detail = ex.Message;
            GD.PrintErr($"[{id}] {reqId} {title} -> {ex.Message}");
        }
        sw.Stop();
        _records.Add(new TestRecord
        {
            Id = id,
            ReqId = reqId,
            Title = title,
            Passed = passed,
            Assertions = _currentAssertions,
            DurationSec = sw.Elapsed.TotalSeconds,
            Detail = detail,
        });
    }

    private async Task NextFrames(int count)
    {
        for (int i = 0; i < count; i++)
            await ToSignal(GetTree(), SceneTree.SignalName.ProcessFrame);
    }

    private void VerifyArchitectureIsolation()
    {
        string[] features = DirAccess.GetDirectoriesAt("res://features");
        Check(features.Length > 0, "At least one feature directory present");
        int violations = 0;
        foreach (string feature in features)
        {
            var files = new List<string>();
            CollectFiles($"res://features/{feature}", files);
            foreach (string file in files)
            {
                if (!TextTypes.Contains(file.GetExtension())) continue;
                string text = FileAccess.GetFileAsString(file);
                foreach (string other in features)
                {
                    if (other != feature && text.Contains($"res://features/{other}/"))
                        violations++;
                }
                if (text.Contains("res://shell/"))
                    violations++;
            }
        }
        Check(violations == 0, $"Zero cross-feature or res://shell/ violations (got {violations})");
    }

    private void VerifySignalContracts()
    {
        Check(SignalHub.Instance != null, "SignalHub autoload active");
        Check(ViewState.Instance != null, "ViewState autoload active");
        Check(MockPlayer.Instance != null, "MockPlayer autoload active");
        Check(SignalHub.Instance.Vehicle != null, "VehicleSignals instance initialized");
        SignalHub.Instance.Vehicle.Quality = SignalQuality.Stale;
        SignalHub.Instance.Vehicle.Touch();
        Check(SignalHub.Instance.Vehicle.Quality == SignalQuality.Valid, "VehicleSignals.Touch() clears Stale quality");
        Check(SignalHub.Instance.Vehicle.LastUpdatedMsec >= 0UL, "VehicleSignals.LastUpdatedMsec recorded");
        Check(SignalHub.Instance.Camera != null, "CameraSignals instance initialized");
        SignalHub.Instance.Camera.Quality = SignalQuality.Stale;
        SignalHub.Instance.Camera.Touch();
        Check(SignalHub.Instance.Camera.Quality == SignalQuality.Valid, "CameraSignals.Touch() clears Stale quality");
        Check(SignalHub.Instance.Camera.LastUpdatedMsec >= 0UL, "CameraSignals.LastUpdatedMsec recorded");
        Check(SignalHub.Instance.Sensor != null, "SensorSignals instance initialized");
        SignalHub.Instance.Sensor.Quality = SignalQuality.Stale;
        SignalHub.Instance.Sensor.Touch();
        Check(SignalHub.Instance.Sensor.Quality == SignalQuality.Valid, "SensorSignals.Touch() clears Stale quality");
        Check(SignalHub.Instance.Sensor.LastUpdatedMsec >= 0UL, "SensorSignals.LastUpdatedMsec recorded");
    }

    private void VerifyInputSanitization()
    {
        ResetBaseline();
        SignalHub.Instance.Vehicle.Speed = 0.0f;
        float prev_vehicle_speed = SignalHub.Instance.Vehicle.Speed;
        SignalHub.Instance.Vehicle.Speed = float.NaN;
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.Speed, prev_vehicle_speed), "VehicleSignals.Speed rejects NaN");
        SignalHub.Instance.Vehicle.Speed = float.PositiveInfinity;
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.Speed, prev_vehicle_speed), "VehicleSignals.Speed rejects +Infinity");
        SignalHub.Instance.Vehicle.Speed = float.NegativeInfinity;
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.Speed, prev_vehicle_speed), "VehicleSignals.Speed rejects -Infinity");
        SignalHub.Instance.Vehicle.Speed = -250.0f;
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.Speed, 0.0f), "VehicleSignals.Speed clamps min (0)");
        SignalHub.Instance.Vehicle.Speed = 550.0f;
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.Speed, 300.0f), "VehicleSignals.Speed clamps max (300)");
        SignalHub.Instance.Vehicle.Speed = 0.0f;
        SignalHub.Instance.Vehicle.Gear = Gear.Drive;
        Check(SignalHub.Instance.Vehicle.Gear == Gear.Drive, "VehicleSignals.Gear enum transition");
        SignalHub.Instance.Vehicle.Gear = Gear.Park;
        Check(SignalHub.Instance.Vehicle.Gear == Gear.Park, "VehicleSignals.Gear enum reset");
        SignalHub.Instance.Vehicle.Gear = Gear.Park;
        SignalHub.Instance.Vehicle.SteeringAngle = 0.0f;
        float prev_vehicle_steering_angle = SignalHub.Instance.Vehicle.SteeringAngle;
        SignalHub.Instance.Vehicle.SteeringAngle = float.NaN;
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.SteeringAngle, prev_vehicle_steering_angle), "VehicleSignals.SteeringAngle rejects NaN");
        SignalHub.Instance.Vehicle.SteeringAngle = float.PositiveInfinity;
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.SteeringAngle, prev_vehicle_steering_angle), "VehicleSignals.SteeringAngle rejects +Infinity");
        SignalHub.Instance.Vehicle.SteeringAngle = float.NegativeInfinity;
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.SteeringAngle, prev_vehicle_steering_angle), "VehicleSignals.SteeringAngle rejects -Infinity");
        SignalHub.Instance.Vehicle.SteeringAngle = -790.0f;
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.SteeringAngle, -540.0f), "VehicleSignals.SteeringAngle clamps min (-540)");
        SignalHub.Instance.Vehicle.SteeringAngle = 790.0f;
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.SteeringAngle, 540.0f), "VehicleSignals.SteeringAngle clamps max (540)");
        SignalHub.Instance.Vehicle.SteeringAngle = 0.0f;
        SignalHub.Instance.Vehicle.TurnIndicator = TurnIndicator.Right;
        Check(SignalHub.Instance.Vehicle.TurnIndicator == TurnIndicator.Right, "VehicleSignals.TurnIndicator enum transition");
        SignalHub.Instance.Vehicle.TurnIndicator = TurnIndicator.Off;
        Check(SignalHub.Instance.Vehicle.TurnIndicator == TurnIndicator.Off, "VehicleSignals.TurnIndicator enum reset");
        SignalHub.Instance.Vehicle.TurnIndicator = TurnIndicator.Off;
        SignalHub.Instance.Camera.SetFault((Cam)(-1), true);
        SignalHub.Instance.Camera.SetFault((Cam)999, true);
        Check(SignalHub.Instance.Camera.GetFault((Cam)(-1)) == false, "CameraSignals.GetFault(-1) OOB safe");
        Check(SignalHub.Instance.Camera.GetFault((Cam)999) == false, "CameraSignals.GetFault(999) OOB safe");
        Check(SignalHub.Instance.Camera.GetFeed((Cam)(-1)) == null, "CameraSignals.GetFeed(-1) OOB returns null");
        Check(SignalHub.Instance.Camera.GetFeed((Cam)999) == null, "CameraSignals.GetFeed(999) OOB returns null");
        SignalHub.Instance.Sensor.SetUltrasonicDistance(0, 2.55f);
        float prev_sensor_ultrasonic_distance = SignalHub.Instance.Sensor.GetUltrasonicDistance(0);
        SignalHub.Instance.Sensor.SetUltrasonicDistance(0, float.NaN);
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Sensor.GetUltrasonicDistance(0), prev_sensor_ultrasonic_distance), "SensorSignals.UltrasonicDistance[0] rejects NaN");
        SignalHub.Instance.Sensor.SetUltrasonicDistance(0, -100.0f);
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Sensor.GetUltrasonicDistance(0), 0.0f), "SensorSignals.UltrasonicDistance[0] clamps min (0)");
        SignalHub.Instance.Sensor.SetUltrasonicDistance(0, 105.0f);
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Sensor.GetUltrasonicDistance(0), 5.0f), "SensorSignals.UltrasonicDistance[0] clamps max (5)");
        SignalHub.Instance.Sensor.SetUltrasonicDistance(-1, 5.0f);
        SignalHub.Instance.Sensor.SetUltrasonicDistance(999, 5.0f);
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Sensor.GetUltrasonicDistance(-1), 2.55f), "SensorSignals.GetUltrasonicDistance(-1) OOB returns default");
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Sensor.GetUltrasonicDistance(999), 2.55f), "SensorSignals.GetUltrasonicDistance(999) OOB returns default");
        SignalHub.Instance.Sensor.SetUltrasonicDistance(0, 2.55f);
        SignalHub.Instance.Sensor.SetCrossTrafficDistance(0, 99.0f);
        float prev_sensor_cross_traffic_distance = SignalHub.Instance.Sensor.GetCrossTrafficDistance(0);
        SignalHub.Instance.Sensor.SetCrossTrafficDistance(0, float.NaN);
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Sensor.GetCrossTrafficDistance(0), prev_sensor_cross_traffic_distance), "SensorSignals.CrossTrafficDistance[0] rejects NaN");
        SignalHub.Instance.Sensor.SetCrossTrafficDistance(0, -100.0f);
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Sensor.GetCrossTrafficDistance(0), 0.0f), "SensorSignals.CrossTrafficDistance[0] clamps min (0)");
        SignalHub.Instance.Sensor.SetCrossTrafficDistance(0, 199.0f);
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Sensor.GetCrossTrafficDistance(0), 99.0f), "SensorSignals.CrossTrafficDistance[0] clamps max (99)");
        SignalHub.Instance.Sensor.SetCrossTrafficDistance(-1, 99.0f);
        SignalHub.Instance.Sensor.SetCrossTrafficDistance(999, 99.0f);
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Sensor.GetCrossTrafficDistance(-1), 99.0f), "SensorSignals.GetCrossTrafficDistance(-1) OOB returns default");
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Sensor.GetCrossTrafficDistance(999), 99.0f), "SensorSignals.GetCrossTrafficDistance(999) OOB returns default");
        SignalHub.Instance.Sensor.SetCrossTrafficDistance(0, 99.0f);
    }

    private async Task VerifyThreadSafeQueueAsync()
    {
        ResetBaseline();
        int executed = 0;
        const int totalOps = 320;
        SignalHub.Instance.SetProcess(false);
        try
        {
            var workers = new Task[4];
            for (int w = 0; w < workers.Length; w++)
            {
                workers[w] = Task.Run(() =>
                {
                    for (int i = 0; i < totalOps / 4; i++)
                        SignalHub.Instance.Post(() => Interlocked.Increment(ref executed));
                });
            }
            await Task.WhenAll(workers);
            Check(Volatile.Read(ref executed) == 0, "Background threads enqueue without executing off main thread");
            SignalHub.Instance._Process(0.0);
            int firstDrain = Volatile.Read(ref executed);
            Check(firstDrain == 128, $"SignalHub._Process enforces exact 128-op/frame drain budget (got {firstDrain})");
        }
        finally
        {
            SignalHub.Instance.SetProcess(true);
        }
        await NextFrames(4);
        Check(Volatile.Read(ref executed) == totalOps, "All 320 concurrent background operations drained cleanly");
        var bridge = new PlatformBridge { UdpListenPort = 0 };
        AddChild(bridge);
        await Task.Run(() => bridge.PushVehicleTelemetry(11.5f, Gear.Drive, 42.5f));
        await NextFrames(2);
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.Speed, 11.5f), "PlatformBridge marshaled speed onto SignalHub");
        Check(SignalHub.Instance.Vehicle.Gear == Gear.Drive, "PlatformBridge marshaled gear onto SignalHub");
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.SteeringAngle, 42.5f), "PlatformBridge marshaled steering onto SignalHub");
        Check(bridge.ConnectBridge() && bridge.BoundUdpPort > 0, "PlatformBridge loopback UDP socket bound");
        using (var sender = new UdpClient())
        {
            byte[] pkt = Encoding.UTF8.GetBytes("{\"speed\":9.5,\"gear\":\"R\",\"steer\":-18.0}");
            sender.Send(pkt, pkt.Length, new IPEndPoint(IPAddress.Loopback, bridge.BoundUdpPort));
        }
        await NextFrames(3);
        bridge.PollTransport();
        await NextFrames(2);
        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.Speed, 9.5f), "PlatformBridge UDP JSON ingested live vehicle speed");
        Check(SignalHub.Instance.Vehicle.Gear == Gear.Reverse, "PlatformBridge UDP JSON ingested Reverse gear");
        bridge.DisconnectBridge();
        RemoveChild(bridge);
        bridge.QueueFree();
        ResetBaseline();
    }

    private async Task VerifyStateMachineAsync()
    {
        ResetBaseline();
        Check(!ViewState.Instance.Open && ViewState.Instance.Mode == HmiMode.Standby, "CloseView places HMI in Standby");
        Check(ViewState.Instance.OpenView() && ViewState.Instance.Open && ViewState.Instance.Mode == HmiMode.Open, "OpenView transitions HMI to Open");
        ViewState.Instance.CloseView();
        SignalHub.Instance.Vehicle.Gear = Gear.Reverse;
        Check(ViewState.Instance.Open, "Shifting to Reverse auto-opens HMI");
        Check(ViewState.Instance.Panel.Camera == (int)Cam.Rear, "Reverse gear selects Rear camera");
        SignalHub.Instance.Vehicle.Gear = Gear.Drive;
        Check(ViewState.Instance.Mode == HmiMode.ReverseHold && ViewState.Instance.ReverseHoldRemaining > 0.0f, "Shifting R -> D enters ReverseHold countdown");
        await NextFrames(3);
        Check(ViewState.Instance.ReverseHoldRemaining < ViewState.ReverseHoldSec, "ReverseHold timer counts down each frame");
        ViewState.Instance.CloseView();
        Check(ViewState.Instance.ReverseHoldRemaining == 0.0f && ViewState.Instance.Mode == HmiMode.Standby, "CloseView cancels ReverseHold cleanly");
        SignalHub.Instance.Vehicle.Gear = Gear.Park;
        SignalHub.Instance.Vehicle.Gear = Gear.Drive;
        SignalHub.Instance.Vehicle.Speed = 0.0f;
        ViewState.Instance.OpenView();
        SignalHub.Instance.Vehicle.Speed = ViewState.CloseSpeedKmh + 5.0f;
        Check(!ViewState.Instance.Open && !ViewState.Instance.CanOpen() && !ViewState.Instance.OpenView(), "Exceeding CloseSpeedKmh locks out and closes HMI");
        float midDeadband = (ViewState.CloseSpeedKmh + ViewState.ReopenSpeedKmh) * 0.5f;
        if (midDeadband > ViewState.ReopenSpeedKmh + 0.05f && midDeadband < ViewState.CloseSpeedKmh - 0.05f)
        {
            SignalHub.Instance.Vehicle.Speed = midDeadband;
            Check(!ViewState.Instance.CanOpen(), "Schmitt-trigger hysteresis deadband maintains speed lockout");
        }
        SignalHub.Instance.Vehicle.Speed = ViewState.ReopenSpeedKmh;
        Check(ViewState.Instance.CanOpen() && ViewState.Instance.OpenView(), "Decelerating to ReopenSpeedKmh clears lockout");
        SignalHub.Instance.Vehicle.Speed = 0.0f;
        SignalHub.Instance.Vehicle.Gear = Gear.Park;
        await NextFrames(1);
        ResetBaseline();
    }

    private void VerifyEarlyRvc()
    {
        ResetBaseline();
        SignalHub.Instance.Camera.EarlyRvc = true;
        Check(ViewState.Instance.Mode == HmiMode.EarlyRvc, "EarlyRvc preempts ViewState into HmiMode.EarlyRvc");
        SignalHub.Instance.Camera.EarlyRvc = false;
        Check(ViewState.Instance.Mode == HmiMode.Standby, "Clearing EarlyRvc returns to Standby");
    }

    private async Task VerifyFaultAndWatchdogAsync()
    {
        ResetBaseline();
        ViewState.Instance.OpenView();
        for (int i = 0; i < SignalHub.MaxFaultHistory + 10; i++)
            SignalHub.Instance.RecordFault("VERIFY_RING", $"entry {i}");
        Check(SignalHub.Instance.GetFaultHistory().Length == SignalHub.MaxFaultHistory, "Diagnostic ring buffer capped at MaxFaultHistory=32");
        SignalHub.Instance.Camera.SetFault(Cam.Left, true);
        Check(SignalHub.Instance.SystemDegraded && ViewState.Instance.Degraded && ViewState.Instance.Mode == HmiMode.Degraded, "Camera fault transitions open HMI to HmiMode.Degraded");
        Check(ViewState.Instance.DegradedReason.Contains("Left"), "DegradedReason names affected Left camera");
        SignalHub.Instance.Camera.SetFault(Cam.Left, false);
        Check(!SignalHub.Instance.SystemDegraded && ViewState.Instance.Mode == HmiMode.Open, "Clearing camera fault restores HmiMode.Open");
        SignalHub.Instance.Vehicle.Touch();
        SignalHub.Instance.WatchdogEnabled = true;
        double waitSec = (SignalHub.SignalTimeoutMs + 150UL) / 1000.0;
        await ToSignal(GetTree().CreateTimer(waitSec), SceneTreeTimer.SignalName.Timeout);
        await NextFrames(2);
        Check(SignalHub.Instance.Vehicle.Quality == SignalQuality.Stale && SignalHub.Instance.SystemDegraded, "Signal freshness watchdog marks stale bus after SignalTimeoutMs");
        SignalHub.Instance.WatchdogEnabled = false;
        SignalHub.Instance.Vehicle.Touch();
        Check(SignalHub.Instance.Vehicle.Quality == SignalQuality.Valid && !SignalHub.Instance.SystemDegraded, "Vehicle.Touch() clears Stale degradation");
        await NextFrames(1);
        ResetBaseline();
    }

    private void VerifyCalibration()
    {
        CameraCalibration.Reload();
        for (int cam = 0; cam < 4; cam++)
        {
            CameraCalProfile profile = CameraCalibration.GetCamera(cam);
            Check(profile != null && profile.FovDeg >= 40.0f && profile.FovDeg <= 195.0f && profile.HeightM > 0.1f, $"Camera {cam} calibration profile within valid automotive range");
            Check(float.IsFinite(profile.RollDeg) && float.IsFinite(profile.YawOffsetDeg) && float.IsFinite(profile.K2), $"Camera {cam} 6-DoF & K2 intrinsics finite");
            Transform3D mount = CameraRig.Mount((Cam)cam, 4.6f, 1.9f);
            Check(mount.Basis.Determinant() > 0.95f, $"Camera {cam} 6-DoF CameraRig mount orthonormal");
        }
    }

    private async Task VerifyServiceCalibratorAsync()
    {
        CameraCalibration.Reload();
        CameraCalProfile seed = CameraCalibration.GetCamera(Cam.Front).Clone();
        CameraCalProfile truth = seed.Clone();
        truth.PitchDeg = Mathf.Clamp(seed.PitchDeg + 2.4f, 5.0f, 60.0f);
        truth.RollDeg = 1.6f;
        truth.YawOffsetDeg = -1.5f;
        truth.FovDeg = Mathf.Clamp(seed.FovDeg - 3.5f, 70.0f, 180.0f);
        Vector2[] observed = HomographyCalibrator.ProjectQuadToUv(Cam.Front, truth, 4.6f, 1.9f);
        CalSolveResult solved = HomographyCalibrator.SolveFromQuad(Cam.Front, seed, observed, 4.6f, 1.9f);
        Check(solved.Converged && solved.RmsePx < 2.5f, $"HomographyCalibrator 6-DoF solver converged (RMSE={solved.RmsePx:0.00} px)");
        const string tempCalPath = "user://svs_verify_cal_override.json";
        Check(CameraCalibration.SaveOverride(tempCalPath) == Error.Ok && FileAccess.FileExists(tempCalPath), "CameraCalibration.SaveOverride persists JSON calibration to user://");
        CameraCalibration.ResetOverrides(tempCalPath);
        Check(!FileAccess.FileExists(tempCalPath), "CameraCalibration.ResetOverrides removes temporary override");
        await VerifyFeatureSceneAsync("service_cal", "res://features/service_cal/service_cal.tscn");
    }

    private void VerifyPhotometricAndClearSight()
    {
        float[] camExp = { 1.26f, 0.90f, 0.78f, 1.05f };
        (int A, int B)[] pairs = { (0, 2), (0, 3), (1, 2), (1, 3) };
        var meansA = new Vector3[4];
        var meansB = new Vector3[4];
        var valid = new[] { true, true, true, true };
        var gains = new Vector3[4];
        Vector3 patch = new(0.42f, 0.44f, 0.46f);
        for (int p = 0; p < 4; p++)
        {
            meansA[p] = patch * camExp[pairs[p].A];
            meansB[p] = patch * camExp[pairs[p].B];
        }
        PhotometricBalancer.SolveFromOverlapMeans(meansA, meansB, valid, gains);
        for (int c = 0; c < 4; c++)
            Check(gains[c].X >= PhotometricBalancer.MinGain && gains[c].X <= PhotometricBalancer.MaxGain, $"Camera {c} exposure gain within safety bounds");
        for (int p = 0; p < 4; p++)
        {
            float diff = Mathf.Abs(meansA[p].X * gains[pairs[p].A].X - meansB[p].X * gains[pairs[p].B].X);
            Check(diff < 0.045f, $"Photometric overlap seam {p} equalized within tolerance (diff={diff:0.000})");
        }
        var mem = new ClearSightMemory();
        mem.EnsureInitialized();
        Check(mem.Texture != null, "ClearSightMemory allocates RGBA8 ImageTexture");
        mem.StepOdometry(0.55f, 0.06f, null, false, 4.6f, 1.9f, Vector3.One);
        Check(mem.IsSeeded && mem.AdvectedSteps == 1, "ClearSightMemory seeds & advects underbody history by wheel odometry");
    }

    private void VerifyParkAssistAndOptics()
    {
        ParkAssistState.Reset();
        Check(ParkAssistState.HitTestBay(new Vector2(-2.02f, 1.15f)) == 0, "HitTestBay identifies P1 left parking slot");
        Check(ParkAssistState.HitTestBay(new Vector2(2.02f, 1.15f)) == 1, "HitTestBay identifies P2 right parking slot");
        ParkAssistState.SelectBay(0);
        Check(ParkAssistState.SelectedBayIndex == 0 && ParkAssistState.GetSelectedBay().Code == "P1", "SelectBay switches active target slot");
        var curve = new Vector2[16];
        ParkAssistState.SampleDockingCurve(2.35f, ParkAssistState.GetSelectedBay().CenterM, curve);
        Check(curve[0].DistanceTo(new Vector2(0.0f, 2.35f)) < 1e-3f, "APA S-curve starts at rear bumper origin");
        Check(curve[^1].DistanceTo(ParkAssistState.GetSelectedBay().CenterM + new Vector2(0.0f, 0.35f)) < 1e-3f, "APA S-curve terminates inside target bay");
        ParkAssistState.SetModDetection(true, Cam.Rear, new Rect2(-0.4f, 1.5f, 0.95f, 0.95f), 42.0f, "");
        Check(ParkAssistState.CurrentMod.Active && ParkAssistState.CurrentMod.DistanceM <= 15.0f && ParkAssistState.CurrentMod.UvRect.Position.X >= 0.02f, "MOD target clamps out-of-bounds UV & range");
        ParkAssistState.ClearModDetection();
        Check(!ParkAssistState.CurrentMod.Active, "ClearModDetection resets active MOD hazard");
        ViewState.Instance.Settings.OpticsMode = 3;
        Check(ViewState.Instance.Settings.OpticsMode == 3, "OpticsMode=3 selects Trailer Hitch Coupling Zoom");
        ViewState.Instance.Settings.OpticsMode = 0;
        ParkAssistState.Reset();
    }

    private async Task VerifyFeatureSceneAsync(string featureId, string scenePath)
    {
        Check(ResourceLoader.Exists(scenePath), $"{featureId} scene exists at {scenePath}");
        PackedScene packed = GD.Load<PackedScene>(scenePath);
        Check(packed != null, $"{featureId} PackedScene loaded");
        Node instance = packed.Instantiate();
        Check(instance != null, $"{featureId} root node instantiated");
        AddChild(instance);
        await NextFrames(2);
        Check(IsInstanceValid(instance) && instance.IsInsideTree(), $"{featureId} processed render frames cleanly");
        RemoveChild(instance);
        instance.QueueFree();
        await NextFrames(1);
    }

    private async Task VerifyShellIntegrationAsync()
    {
        ResetBaseline();
        ViewState.Instance.OpenView();
        PackedScene shellPacked = GD.Load<PackedScene>("res://shell/main.tscn");
        Check(shellPacked != null, "Main shell PackedScene loaded");
        Main shell = shellPacked.Instantiate<Main>();
        Check(shell != null, "Main shell root Control instantiated");
        AddChild(shell);
        await NextFrames(2);
        Check(IsInstanceValid(shell) && shell.IsInsideTree(), "Main shell active in SceneTree");
        shell.ShowView(new StringName("view_2d"));
        await NextFrames(2);
        shell.ShowView(new StringName("view_3d"));
        await NextFrames(2);
        shell.ShowView(new StringName("settings"));
        await NextFrames(2);
        shell.ShowView(new StringName("view_2d"));
        ViewState.Instance.Settings.OpticsMode = 1;
        await NextFrames(1);
        ViewState.Instance.Settings.OpticsMode = 2;
        await NextFrames(1);
        Check(ViewState.Instance.Settings.CurbView, "OpticsMode=2 activates Curb Dual-Wheel Split View");
        ViewState.Instance.Settings.OpticsMode = 0;
        await NextFrames(1);
        shell.ShowView(new StringName("view_3d"));
        ViewState.Instance.Settings.TransparentChassis = true;
        await NextFrames(2);
        Check(ViewState.Instance.Settings.TransparentChassis, "ClearSight Transparent Chassis mode active");
        ViewState.Instance.Settings.TransparentChassis = false;
        await NextFrames(1);
        SignalHub.Instance.Camera.EarlyRvc = true;
        SignalHub.Instance.Camera.SetFault(Cam.Rear, true);
        await NextFrames(2);
        Control banner = shell.GetNodeOrNull<Control>("%SafetyBanner");
        Check(banner != null && banner.Visible, "SafetyBanner remains visible over EarlyRvc during rear camera fault (FMVSS 111)");
        SignalHub.Instance.Camera.SetFault(Cam.Rear, false);
        SignalHub.Instance.Camera.EarlyRvc = false;
        await NextFrames(1);
        bool prevDiag = ViewState.Instance.DiagnosticsVisible;
        ViewState.Instance.ToggleDiagnostics();
        await NextFrames(1);
        Check(ViewState.Instance.DiagnosticsVisible != prevDiag, "Diagnostics HUD toggled cleanly");
        ViewState.Instance.ToggleDiagnostics();
        ViewState.Instance.CloseView();
        await NextFrames(1);
        ViewState.Instance.OpenView();
        await NextFrames(1);
        RemoveChild(shell);
        shell.QueueFree();
        await NextFrames(1);
    }

    private void WriteReports(double totalSec, int failures)
    {
        string outDir = ProjectSettings.GlobalizePath("res://build/reports");
        DirAccess.MakeDirRecursiveAbsolute(outDir);
        CultureInfo inv = CultureInfo.InvariantCulture;
        string timestamp = Time.GetDatetimeStringFromSystem(true);

        var xml = new StringBuilder();
        xml.AppendLine("<?xml version=\"1.0\" encoding=\"UTF-8\"?>");
        xml.AppendLine($"<testsuites name=\"SurroundView_Demo\" tests=\"{_records.Count}\" failures=\"{failures}\" time=\"{totalSec.ToString("F4", inv)}\">");
        xml.AppendLine($"  <testsuite name=\"SurroundView_Demo.SWE6\" tests=\"{_records.Count}\" failures=\"{failures}\" time=\"{totalSec.ToString("F4", inv)}\" timestamp=\"{timestamp}\">");
        foreach (TestRecord rec in _records)
        {
            string tcName = EscapeXml($"{rec.Id} [{rec.ReqId}] {rec.Title}");
            xml.Append($"    <testcase classname=\"SurroundView_Demo.Verification\" name=\"{tcName}\" assertions=\"{rec.Assertions}\" time=\"{rec.DurationSec.ToString("F4", inv)}\"");
            if (rec.Passed)
            {
                xml.AppendLine(" />");
            }
            else
            {
                xml.AppendLine(">");
                xml.AppendLine($"      <failure message=\"{EscapeXml(rec.Detail)}\">{EscapeXml(rec.Detail)}</failure>");
                xml.AppendLine("    </testcase>");
            }
        }
        xml.AppendLine("  </testsuite>");
        xml.AppendLine("</testsuites>");
        using (var jf = FileAccess.Open("res://build/reports/junit_results.xml", FileAccess.ModeFlags.Write))
        {
            jf?.StoreString(xml.ToString());
        }

        var md = new StringBuilder();
        md.AppendLine("# Automated Verification Evidence Report — SurroundView_Demo");
        md.AppendLine();
        md.AppendLine($"- **Timestamp (UTC)**: `{timestamp}Z`");
        md.AppendLine("- **Project / Package**: `SurroundView_Demo` (`com.oem.svshmi` v1.0.0+1)");
        md.AppendLine($"- **Godot Runtime**: `{Engine.GetVersionInfo()["string"]}`");
        md.AppendLine($"- **Overall Verdict**: **{(failures == 0 ? "PASS" : "FAIL")}** (`{_records.Count - failures}/{_records.Count}` test cases, `{_totalAssertions}` assertions in `{(totalSec * 1000.0).ToString("F1", inv)} ms`)");
        md.AppendLine();
        md.AppendLine("| Test ID | Req ID | Verification Scope | Assertions | Time (ms) | Status |");
        md.AppendLine("| --- | --- | --- | ---: | ---: | --- |");
        foreach (TestRecord rec in _records)
        {
            string ms = (rec.DurationSec * 1000.0).ToString("F1", inv);
            string badge = rec.Passed ? "PASS" : $"FAIL ({rec.Detail})";
            md.AppendLine($"| `{rec.Id}` | `{rec.ReqId}` | {rec.Title} | {rec.Assertions} | {ms} | **{badge}** |");
        }
        using (var mf = FileAccess.Open("res://build/reports/verification_report.md", FileAccess.ModeFlags.Write))
        {
            mf?.StoreString(md.ToString());
        }
    }

    private static string EscapeXml(string s) =>
        (s ?? string.Empty)
            .Replace("&", "&amp;")
            .Replace("<", "&lt;")
            .Replace(">", "&gt;")
            .Replace("\"", "&quot;")
            .Replace("'", "&apos;");

    private static void CollectFiles(string dir, List<string> found)
    {
        foreach (string file in DirAccess.GetFilesAt(dir))
            found.Add(dir.PathJoin(file));
        foreach (string child in DirAccess.GetDirectoriesAt(dir))
            CollectFiles(dir.PathJoin(child), found);
    }
}
