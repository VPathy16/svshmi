import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, execSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const GB = require('../builder/generator.js');

test('default spec enables 2D + 3D + C++17 HardwareBuffer project with clean video viewport and zero issues', () => {
  const spec = GB.defaultSpec();
  assert.equal(spec.layout.features.view_3d, true, 'view_3d must be enabled by default in left dock');
  assert.equal(spec.view2d.quickSettings, false, 'quickSettings overlay must be disabled by default');
  assert.equal(spec.hwbuffer.enabled, true, 'hwbuffer must be enabled by default');

  const { files, resolved, issues } = GB.generate(spec);

  assert.equal(GB.VERSION, '5.0.0');
  assert.equal(issues.filter((i) => i.level === 'error').length, 0);
  assert.equal(issues.length, 0, `Expected 0 issues on default spec, got: ${JSON.stringify(issues)}`);
  assert.ok(files.length >= 75, `Expected >= 75 generated files, got ${files.length}`);

  const paths = new Set(files.map((f) => f.path));
  assert.ok(paths.has('features/view_3d/view_3d.tscn'), 'Default spec must emit 3D view scene');
  assert.ok(paths.has('common/car/car_suv.glb'), 'Default spec must emit 3D SUV GLB model');
  assert.ok(paths.has('common/env/studio_ibl.jpg'), 'Default spec must emit studio softbox IBL');
  assert.ok(paths.has('common/car/car_top_suv.png'), 'Default spec must emit photorealistic SUV top-view PNG');
  assert.ok(paths.has('common/mock/feeds/bev_top.jpg'), 'Default spec must emit stitched 2D top-view ground feed');

  const view2dTscn = files.find((f) => f.path === 'features/view_2d/view_2d.tscn').content;
  assert.ok(!view2dTscn.includes('name="Selector"'), '2D camera view must not overlay a camera dropdown');
  assert.ok(!view2dTscn.includes('name="Tune"'), '2D camera view must not overlay a settings/tune icon');

  for (const required of [
    'project.godot',
    'export_presets.cfg',
    'deploy/deployment_manifest.json',
    'deploy/traceability_matrix.json',
    'deploy/traceability_matrix.md',
    '.github/workflows/svs_delivery.yml',
    'tools/deliver.sh',
    'tools/build_and_export.sh',
    'tools/verification_suite.tscn',
    'tools/RunVerificationSuite.cs',
    'tools/CheckDependencies.cs',
    'tools/ExportFeaturePacks.cs',
    'common/signals/SignalQuality.cs',
    'common/signals/SignalHub.cs',
    'common/signals/PlatformBridge.cs',
    'common/state/HmiMode.cs',
    'common/state/ViewState.cs',
    'common/state/PanelState.cs',
    'common/settings/ViewSettings.cs',
    'common/mock/MockPlayer.cs',
    'common/theme/ThemeFonts.cs',
    'common/camera/calibration.json',
    'common/camera/CameraCalibration.cs',
    'common/camera/HomographyCalibrator.cs',
    'common/camera/PhotometricBalancer.cs',
    'common/camera/ClearSightMemory.cs',
    'common/assist/ParkAssistModel.cs',
    'common/camera/CameraPipeline.cs',
    'common/camera/CameraView.cs',
    'common/camera/CameraRig.cs',
    'common/camera/camera_dewarp.gdshader',
    'common/camera/AndroidCameraSource.cs',
    'common/car/CarTopView.cs',
    'common/car/bev_stitch.gdshader',
    'common/car/VehiclePanel.cs',
    'common/car/CarMeshBuilder.cs',
    'common/bowl/BowlMeshBuilder.cs',
    'common/guidelines/GuidelineOverlay.cs',
    'common/diagnostics/DiagnosticsHud.cs',
    'common/diagnostics/diagnostics_hud.tscn',
    'features/view_2d/View2D.cs',
    'features/view_3d/View3D.cs',
    'features/around_mirror/AroundMirror.cs',
    'features/blind_mirror/BlindMirror.cs',
    'features/early_rvc/EarlyRvc.cs',
    'features/settings/SettingsView.cs',
    'features/service_cal/ServiceCalView.cs',
    'features/service_cal/service_cal.tscn',
    'shell/Main.cs',
    'native/hwbuffer_camera/include/svs_camera_buffer_api.h',
    'native/hwbuffer_camera/include/svs_vehicle_bus_api.h',
    'native/hwbuffer_camera/include/svs_v4l2_capture.h',
    'native/hwbuffer_camera/include/svs_socketcan_bridge.h',
    'native/hwbuffer_camera/include/svs_aaos_evs_adapter.h',
    'native/hwbuffer_camera/src/camera_buffer_hub.cpp',
    'native/hwbuffer_camera/src/v4l2_dmabuf_capture.cpp',
    'native/hwbuffer_camera/src/socketcan_bridge.cpp',
    'native/hwbuffer_camera/src/aaos_evs_adapter.cpp',
    'native/hwbuffer_camera/src/hwbuffer_camera_server.h',
    'native/hwbuffer_camera/src/hwbuffer_camera_server.cpp',
    'native/hwbuffer_camera/src/register_types.cpp',
    'native/hwbuffer_camera/examples/sample_cpp_caller.cpp',
    'native/hwbuffer_camera/examples/svs_target_bringup_daemon.cpp',
    'native/hwbuffer_camera/tests/test_camera_buffer_hub.cpp',
    'native/hwbuffer_camera/CMakeLists.txt',
    'native/hwbuffer_camera/svs_hwbuffer.gdextension',
    'native/hwbuffer_camera/.gdignore',
  ]) {
    assert.ok(paths.has(required), `Missing required production file: ${required}`);
  }
  const gdFiles = files.filter((f) => f.path.endsWith('.gd')).map((f) => f.path);
  assert.deepEqual(gdFiles, [], `Expected zero .gd files in default spec, found: ${gdFiles.join(', ')}`);

  const apiHeader = files.find((f) => f.path === 'native/hwbuffer_camera/include/svs_camera_buffer_api.h').content;
  assert.ok(apiHeader.includes('class SVS_API CameraBufferHub'));
  assert.ok(apiHeader.includes('push_hardware_buffer'));
  assert.ok(apiHeader.includes('push_dmabuf'));
  assert.ok(apiHeader.includes('push_cpu_frame'));
  assert.ok(apiHeader.includes('svs_push_ahardware_buffer'));
  assert.ok(apiHeader.includes('convert_nv12_to_rgba8'));
  assert.ok(apiHeader.includes('set_freeze_threshold'));

  assert.equal(resolved.behavior.reopenSpeed, 12);
  assert.equal(resolved.behavior.reverseHoldSec, 4);

  // Verify JSON files parse cleanly
  const cal = JSON.parse(files.find((f) => f.path === 'common/camera/calibration.json').content);
  assert.equal(cal.schema, 'svs.calibration.v1');
  assert.equal(cal.cameras.front.fov_deg, 138);
  assert.equal(typeof cal.cameras.front.roll_deg, 'number');
  assert.equal(typeof cal.cameras.front.yaw_offset_deg, 'number');
  assert.equal(typeof cal.cameras.front.k2, 'number');

  const manifest = JSON.parse(files.find((f) => f.path === 'deploy/deployment_manifest.json').content);
  assert.equal(manifest.schema, 'svs.deployment.v1');
  assert.equal(manifest.hwbuffer.enabled, true);
  assert.equal(manifest.verification.deliveryGate, 'tools/deliver.sh');
  assert.equal(manifest.verification.junitReport, 'build/reports/junit_results.xml');
  assert.ok(manifest.targets.includes('android_automotive'));
  assert.ok(manifest.targets.includes('linux_ivi'));

  const trace = JSON.parse(files.find((f) => f.path === 'deploy/traceability_matrix.json').content);
  assert.equal(trace.schema, 'svs.traceability.v1');
  assert.equal(trace.summary.coveragePercent, 100);
  assert.ok(trace.summary.requirementCount >= 17);
});

test('generated C++17 HardwareBuffer library compiles cleanly (-Wall -Wextra -Werror) and passes CTest + demo', () => {
  const spec = GB.defaultSpec();
  const { files } = GB.generate(spec);
  const nativeFiles = files.filter((f) => f.path.startsWith('native/'));
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'svs-hwbuf-test-'));

  try {
    for (const f of nativeFiles) {
      const full = path.join(tmpRoot, f.path);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, f.content ?? '', 'utf8');
    }
    const srcDir = path.join(tmpRoot, 'native/hwbuffer_camera');
    const buildDir = path.join(srcDir, 'build');
    execSync(`cmake -S "${srcDir}" -B "${buildDir}" -DCMAKE_BUILD_TYPE=Release`, { stdio: 'pipe' });
    execSync(`cmake --build "${buildDir}" --parallel`, { stdio: 'pipe' });
    const stdout = execFileSync(path.join(buildDir, 'svs_cpp_caller_demo'), { encoding: 'utf8' });
    assert.match(stdout, /Rear consumed=1 size=1280x800/);
    assert.match(stdout, /Front consumed=1 bytes=1024/);

    const testOut = execFileSync('ctest', ['--test-dir', buildDir, '--output-on-failure', '-V'], { encoding: 'utf8' });
    assert.match(testOut, /SVS_HWBUFFER_TESTS: PASS suites=6/);
    assert.match(testOut, /100% tests passed, 0 tests failed/);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('all built-in vehicle presets generate cleanly with zero errors and zero .gd files', () => {
  assert.ok(GB.PRESETS.length >= 4);
  for (const preset of GB.PRESETS) {
    const spec = preset.build();
    if (preset.id === 'safety_rvc') {
      assert.equal(spec.layout.features.view_3d, false, 'safety_rvc preset should keep 3D disabled');
    } else {
      assert.equal(spec.layout.features.view_3d, true, `Preset ${preset.id} should enable 3D dock view`);
    }
    const { files, issues } = GB.generate(spec);
    const errors = issues.filter((i) => i.level === 'error');
    assert.equal(errors.length, 0, `Preset ${preset.id} had errors: ${JSON.stringify(errors)}`);
    assert.ok(files.length > 40, `Preset ${preset.id} generated too few files`);
    const gdFiles = files.filter((f) => f.path.endsWith('.gd')).map((f) => f.path);
    assert.deepEqual(gdFiles, [], `Preset ${preset.id} emitted .gd files: ${gdFiles.join(', ')}`);
  }
});

test('legacy v4.0.0 partial spec normalizes cleanly into v5.0.0 with zero .gd files', () => {
  const legacyV4 = {
    generator: '4.0.0',
    project: { name: 'Legacy_HMI', width: 1920, height: 720 },
    vehicle: { length: 4.5, width: 1.85, wheelbase: 2.8 },
    layout: { iconBar: 'right', appearance: 'day', features: { view_2d: true, view_3d: false, around_mirror: true, blind_mirror: false, settings: true } },
  };
  const { files, resolved, issues } = GB.generate(legacyV4);
  assert.equal(resolved.name, 'Legacy_HMI');
  assert.equal(issues.filter((i) => i.level === 'error').length, 0);
  assert.ok(files.some((f) => f.path === 'export_presets.cfg'));
  assert.ok(files.some((f) => f.path === 'common/signals/PlatformBridge.cs'));
  assert.ok(files.some((f) => f.path === 'native/hwbuffer_camera/include/svs_camera_buffer_api.h'));
  const gdFiles = files.filter((f) => f.path.endsWith('.gd')).map((f) => f.path);
  assert.deepEqual(gdFiles, [], `legacyV4 emitted .gd files: ${gdFiles.join(', ')}`);
});

test('default, safety_rvc, all_signals, and settings_only compile with dotnet build (0 warnings, 0 errors)', () => {
  const allSignals = GB.defaultSpec();
  allSignals.signals['body.door_open'] = true;

  const settingsOnly = GB.defaultSpec();
  settingsOnly.layout.features = { view_2d: false, view_3d: false, around_mirror: false, blind_mirror: false, settings: true };
  settingsOnly.view2d.topViewGuidelines = false;
  settingsOnly.behavior.openOnReverse = false;
  settingsOnly.behavior.closeAboveSpeed = false;
  settingsOnly.behavior.earlyRvc = false;
  for (const k of Object.keys(settingsOnly.signals)) settingsOnly.signals[k] = false;

  const cases = [
    ['default', GB.defaultSpec()],
    ['safety_rvc', GB.PRESETS.find((p) => p.id === 'safety_rvc').build()],
    ['all_signals', allSignals],
    ['settings_only', settingsOnly],
  ];
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'svs-dotnet-test-'));
  try {
    for (const [label, spec] of cases) {
      const { files, resolved } = GB.generate(spec);
      const dir = path.join(tmpRoot, label);
      for (const f of files) {
        if (f.asset || f.attachment) continue;
        const full = path.join(dir, f.path);
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, f.content ?? '', 'utf8');
      }
      const stdout = execFileSync(
        'dotnet',
        ['build', path.join(dir, `${resolved.assembly}.csproj`), '-nologo', '-p:TreatWarningsAsErrors=true', '-v', 'minimal'],
        { encoding: 'utf8' }
      );
      assert.match(stdout, /0 Warning\(s\)/, `${label} had compiler warnings:\n${stdout}`);
      assert.match(stdout, /0 Error\(s\)/, `${label} had compiler errors:\n${stdout}`);
    }
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('validation detects invalid Android package ID, empty name, and disabled watchdogs', () => {
  const spec = GB.defaultSpec();
  spec.project.name = '   ';
  spec.project.packageId = 'invalid_pkg';
  spec.safety.signalWatchdog = false;
  const { issues } = GB.generate(spec);
  assert.ok(issues.some((i) => i.level === 'error' && /name/i.test(i.text)));
  assert.ok(issues.some((i) => i.level === 'error' && /package ID/i.test(i.text)));
  assert.ok(issues.some((i) => i.level === 'warn' && /watchdog/i.test(i.text)));
});

test('feature isolation invariant: no feature references another feature or shell', () => {
  const { files } = GB.generate(GB.defaultSpec());
  const featureFiles = files.filter((f) => f.path.startsWith('features/') && f.content);
  const featureNames = [...new Set(featureFiles.map((f) => f.path.split('/')[1]))];

  for (const f of featureFiles) {
    const owner = f.path.split('/')[1];
    assert.ok(!f.content.includes('res://shell/'), `${f.path} must not reference res://shell/`);
    for (const other of featureNames) {
      if (other !== owner) {
        assert.ok(
          !f.content.includes(`res://features/${other}/`),
          `${f.path} must not reference sibling feature ${other}`
        );
      }
    }
  }
});

test('PlatformBridge avoids GodotObject.IsConnected hiding warning and respects safety toggles', () => {
  const spec = GB.defaultSpec();
  spec.bridge.platform = 'linux_someip';
  const { files } = GB.generate(spec);
  const bridge = files.find((f) => f.path === 'common/signals/PlatformBridge.cs').content;
  assert.ok(bridge.includes('IsBridgeConnected'));
  assert.ok(!bridge.includes('bool IsConnected '));
  assert.ok(bridge.includes('TargetPlatform = "linux_someip"'));
  assert.ok(bridge.includes('hub.Post('));
});

test('ASPICE SWE.1-SWE.6 traceability matrix maps attached PRDs and 100% of active requirements to automated test IDs', () => {
  const spec = GB.defaultSpec();
  spec.attachments.view_2d = [{ name: 'customer_svs_prd_v2.md' }];
  spec.behavior.closeSpeed = 22;
  spec.behavior.closeHysteresis = 4;
  const { files } = GB.generate(spec);

  const traceJson = JSON.parse(files.find((f) => f.path === 'deploy/traceability_matrix.json').content);
  const traceMd = files.find((f) => f.path === 'deploy/traceability_matrix.md').content;
  const suiteCs = files.find((f) => f.path === 'tools/RunVerificationSuite.cs').content;

  assert.equal(traceJson.summary.coveragePercent, 100);
  const view2dReq = traceJson.requirements.find((r) => r.reqId === 'REQ-FEAT-VIEW_2D');
  assert.ok(view2dReq, 'Expected REQ-FEAT-VIEW_2D requirement');
  assert.ok(view2dReq.sourceDocs.includes('docs/view_2d/customer_svs_prd_v2.md'));
  assert.ok(traceMd.includes('docs/view_2d/customer_svs_prd_v2.md'));
  assert.ok(traceMd.includes('22 km/h'));

  for (const req of traceJson.requirements) {
    assert.ok(req.verification.length > 0, `${req.reqId} must link at least one automated test case`);
    for (const tc of req.verification) {
      if (!tc.startsWith('TC-CPP-')) {
        assert.ok(suiteCs.includes(`"${tc}"`), `RunVerificationSuite.cs must execute traced test ${tc}`);
      }
    }
  }
});

test('example/SurroundView_Demo stays 100% synchronized with defaultSpec() generator output', () => {
  const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const exampleDir = path.join(repoRoot, 'example', 'SurroundView_Demo');
  const { files } = GB.generate(GB.defaultSpec());

  for (const f of files) {
    if (f.attachment || f.path.startsWith('native/hwbuffer_camera/build/')) continue;
    const diskPath = path.join(exampleDir, f.path);
    assert.ok(fs.existsSync(diskPath), `Missing synced file in example/SurroundView_Demo: ${f.path}`);
    if (!f.asset) {
      const actual = fs.readFileSync(diskPath, 'utf8');
      assert.equal(actual, f.content, `Drift detected in example/SurroundView_Demo/${f.path} (run npm run sync:example)`);
    }
  }
});

test('end-to-end automated delivery gate (tools/deliver.sh) produces passing JUnit XML, verification report, and SHA-256 manifest', (t) => {
  const godotBin = process.env.GODOT || 'godot';
  try {
    execFileSync(godotBin, ['--version'], { stdio: 'pipe' });
  } catch {
    t.skip('Godot 4.8 .NET binary not on PATH; skipping live headless Godot delivery gate execution');
    return;
  }

  const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const assetsRoot = path.join(repoRoot, 'assets');
  const { files } = GB.generate(GB.defaultSpec());
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'svs-deliver-gate-'));

  try {
    for (const f of files) {
      if (f.attachment) continue;
      const full = path.join(tmpRoot, f.path);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      if (f.asset) {
        fs.copyFileSync(path.join(assetsRoot, f.asset), full);
      } else {
        fs.writeFileSync(full, f.content ?? '', 'utf8');
      }
      if (f.path.endsWith('.sh')) fs.chmodSync(full, 0o755);
    }

    const out = execFileSync('bash', ['tools/deliver.sh', '--skip-target-export'], {
      cwd: tmpRoot,
      env: { ...process.env, GODOT: godotBin },
      encoding: 'utf8',
      timeout: 180000,
    });
    assert.match(out, /SVS_VERIFICATION_SUITE: PASS/);
    assert.match(out, /DELIVERY_GATE_PASSED:/);

    const junitXml = fs.readFileSync(path.join(tmpRoot, 'build/reports/junit_results.xml'), 'utf8');
    assert.match(junitXml, /failures="0"/);
    assert.match(junitXml, /TC-ARCH-001/);
    assert.match(junitXml, /TC-THR-001/);
    assert.match(junitXml, /TC-SM-001/);
    assert.match(junitXml, /TC-WDG-001/);
    assert.match(junitXml, /TC-UI-SHELL/);

    const reportMd = fs.readFileSync(path.join(tmpRoot, 'build/reports/verification_report.md'), 'utf8');
    assert.match(reportMd, /\*\*Overall Verdict\*\*: \*\*PASS\*\*/);

    const summaryMd = fs.readFileSync(path.join(tmpRoot, 'build/reports/delivery_summary.md'), 'utf8');
    assert.match(summaryMd, /C\+\+17 HardwareBuffer HAL Gate\*\*: PASS/);
    assert.match(summaryMd, /Godot Headless Verification Suite\*\*: PASS/);

    const sums = fs.readFileSync(path.join(tmpRoot, 'build/reports/SHA256SUMS.txt'), 'utf8');
    assert.match(sums, /deploy\/traceability_matrix\.json/);
    assert.match(sums, /build\/reports\/junit_results\.xml/);
    assert.match(sums, /build\/packs\/view_2d\.pck/);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

