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
    'tools/build_and_export.sh',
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
    'common/camera/CameraPipeline.cs',
    'common/camera/CameraView.cs',
    'common/camera/CameraRig.cs',
    'common/camera/AndroidCameraSource.cs',
    'common/car/CarTopView.cs',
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
    'shell/Main.cs',
    'native/hwbuffer_camera/include/svs_camera_buffer_api.h',
    'native/hwbuffer_camera/src/camera_buffer_hub.cpp',
    'native/hwbuffer_camera/src/hwbuffer_camera_server.h',
    'native/hwbuffer_camera/src/hwbuffer_camera_server.cpp',
    'native/hwbuffer_camera/src/register_types.cpp',
    'native/hwbuffer_camera/examples/sample_cpp_caller.cpp',
    'native/hwbuffer_camera/CMakeLists.txt',
    'native/hwbuffer_camera/svs_hwbuffer.gdextension',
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

  assert.equal(resolved.behavior.reopenSpeed, 12);
  assert.equal(resolved.behavior.reverseHoldSec, 4);

  // Verify JSON files parse cleanly
  const cal = JSON.parse(files.find((f) => f.path === 'common/camera/calibration.json').content);
  assert.equal(cal.schema, 'svs.calibration.v1');
  assert.equal(cal.cameras.front.fov_deg, 138);

  const manifest = JSON.parse(files.find((f) => f.path === 'deploy/deployment_manifest.json').content);
  assert.equal(manifest.schema, 'svs.deployment.v1');
  assert.equal(manifest.hwbuffer.enabled, true);
  assert.ok(manifest.targets.includes('android_automotive'));
  assert.ok(manifest.targets.includes('linux_ivi'));
});

test('generated C++17 HardwareBuffer library compiles cleanly (-Wall -Wextra -Werror) and demo runs', () => {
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
