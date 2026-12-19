# Guided Builder for Godot

A guided builder that asks what to build, option by option, and writes a complete Godot project from the answers. The worked example is a dashboard surround view system: 2D view, 3D bowl view, mirror views, settings, guidelines, cross traffic arcs and camera faults.

Nothing runs on a server. The generator is one JavaScript file that turns a spec into a list of files. The builder page runs it in the browser and zips the result; the same file runs in Node for checks.

## What is in here

| Folder | Holds |
| --- | --- |
| `builder/` | The builder page: `index.html`, `style.css`, `app.js` (sections, inspector, file browser, zip download), `preview.js` (the live HMI preview), `generator.js` (spec in, project files out) and `assets.js` (mock camera frames and the typeface, as base64) |
| `assets/` | The same mock camera frames and typeface as files, for the Node tools |
| `tools/` | Node and shell scripts that generate variants and build and run them in Godot |
| `example/SurroundView_Demo/` | The project the default spec generates, as the page zips it |

## Use the builder

Open `builder/index.html` through any static web server, for example:

```sh
cd builder && python3 -m http.server 8000
```

Work through the sections on the left, try the mock values under the preview, then download the project zip. Open the unzipped folder in the .NET build of Godot 4.8 and press Play.

## What a generated project looks like

- Every feature is its own scene under `features/`, with no reference to any other feature. Each one runs alone and can ship in its own pack.
- Every incoming value (vehicle speed, gear, steering angle, camera fault, camera frame, sensor distances, early rear camera) is a property on a C# data class under `common/signals`, one class per group, owned by the `SignalHub` autoload.
- Scenes and their scripts are GDScript and read the C# classes through `SignalHub`.
- Reverse gear opens the view on the rear camera, and it closes above a set speed. While the early rear camera signal is up, the rear camera is all the display shows.
- A mock player drives all of it on a desk, with rendered camera frames.

The README inside the example project has the details.

## Check a change to the generator

The tools need Node, the .NET SDK that Godot 4.8 asks for, and the .NET build of Godot 4.8. Point `GODOT` at that binary.

```sh
export GODOT=/path/to/Godot_v4.8-stable_mono_linux.x86_64
node tools/gen_cli.js /tmp/gb_out          # nine hand-written spec variants
node tools/fuzz_cli.js /tmp/gb_fuzz 10     # ten random ones
bash tools/verify.sh /tmp/gb_out           # builds the C#, imports, runs the shell and every feature scene alone,
bash tools/verify.sh /tmp/gb_fuzz          #   runs the dependency check and the pack export, and lists any problem
node tools/zip_cli.js /tmp/gb_zip          # the default project exactly as the page zips it
```

`tools/shoot.sh <variant> <WxH>` renders screenshots of a built variant through `tools/capture.gd`. It needs `xvfb-run`.

## State of the checks

Generator 4.0.0: nineteen spec variants built with `dotnet build` and run headless in Godot 4.8 .NET with no error or warning, each through the whole mock trip, each feature scene alone, plus the dependency check and the pack export. Not checked: camera frames on Android, and any Godot version other than 4.8.

## Licence of bundled material

The Manrope typeface is under the SIL Open Font License (`assets/fonts/OFL.txt`). The mock camera frames were rendered for this project.
