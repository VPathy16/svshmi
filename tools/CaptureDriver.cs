using System;
using System.Reflection;
using System.Threading.Tasks;
using Godot;

/// <summary>
/// Test-only driver: opens the shell, sets known signal values via reflection so it works
/// across every preset, and saves PNG screenshots to /tmp/shots/.
/// </summary>
public partial class CaptureDriver : Node
{
    private Control _main;

    public override async void _Ready()
    {
        try
        {
            _main = GD.Load<PackedScene>("res://shell/main.tscn").Instantiate<Control>();
            AddChild(_main);
            await Frames(8);

            Node mock = GetNodeOrNull<Node>("/root/MockPlayer");
            TrySet(mock, "Enabled", false);

            Node hub = GetNode("/root/SignalHub");
            Node state = GetNode("/root/ViewState");
            object vehicle = GetProp(hub, "Vehicle");
            object camera = GetProp(hub, "Camera");
            object sensor = GetProp(hub, "Sensor");
            object body = GetProp(hub, "Body");
            object panel = GetProp(state, "Panel");
            object settings = GetProp(state, "Settings");

            TrySet(hub, "WatchdogEnabled", false);
            TryCall(vehicle, "Touch");
            TrySet(camera, "EarlyRvc", false);
            TrySet(vehicle, "SteeringAngle", 210.0f);
            TrySet(vehicle, "Speed", 12.0f);
            TrySetEnum(vehicle, "Gear", 3);
            TrySetEnum(vehicle, "TurnIndicator", 0);
            TryCall(hub, "EvaluateHealth");
            TryCall(state, "OpenView");

            if (sensor != null)
            {
                for (int i = 0; i < 12; i++)
                    TryCall(sensor, "SetUltrasonicDistance", i, 0.3f + 0.12f * i);
                float[] cross = { 99.0f, 5.0f, 12.0f, 2.0f };
                for (int side = 0; side < 4; side++)
                    TryCall(sensor, "SetCrossTrafficDistance", side, cross[side]);
            }
            if (body != null)
                TryCallEnum(body, "SetDoorOpen", 0, true);

            TryCall(_main, "ShowView", new StringName("view_2d"));
            TrySet(panel, "Camera", 0);
            await Shot("1_2d_front");
            if (_main.FindChild("FeedCard", true, false) is Control card)
                GD.Print($"RECT camera view {card.GetGlobalRect()} window {GetViewport().GetVisibleRect().Size}");

            if (HasProp(settings, "OpticsMode"))
            {
                TrySet(settings, "OpticsMode", 1);
                await Shot("1b_2d_pano_180");
                TrySet(settings, "OpticsMode", 2);
                await Shot("1d_2d_curb_split");
                TrySet(settings, "OpticsMode", 0);
            }

            TrySet(panel, "Camera", 2);
            await Shot("1c_2d_left");
            TrySet(panel, "Camera", 0);

            TrySet(vehicle, "SteeringAngle", -260.0f);
            TrySetEnum(vehicle, "Gear", 1);
            TrySetEnum(vehicle, "TurnIndicator", 1);
            await Shot("2_2d_reverse_mirrors");
            TrySetEnum(vehicle, "Gear", 0);
            TrySetEnum(vehicle, "TurnIndicator", 0);

            TryCall(_main, "ShowView", new StringName("view_3d"));
            await Shot("3_3d");
            TryCall(panel, "PickAngle", 1);
            await ToSignal(GetTree().CreateTimer(0.7), SceneTreeTimer.SignalName.Timeout);
            await Shot("3b_3d_front_right");

            if (HasProp(settings, "TransparentChassis"))
            {
                TrySet(settings, "TransparentChassis", true);
                await Frames(12);
                await Shot("3d_transparent_chassis");
                TrySet(settings, "TransparentChassis", false);
                await Frames(8);
            }

            if (camera != null)
            {
                TryCallEnum(camera, "SetFault", 2, true);
                await Shot("3c_3d_left_fault");
                TryCall(_main, "ShowView", new StringName("view_2d"));
                await Shot("4_2d_left_fault");
                TryCallEnum(camera, "SetFault", 2, false);
            }

            TryCall(_main, "ShowView", new StringName("settings"));
            await Shot("5_settings");
            TrySetEnum(vehicle, "Gear", 3);
            TrySet(vehicle, "Speed", 22.0f);
            await Shot("6_closed");
            GD.Print($"RECT open after 22 km/h: {GetProp(state, "Open")} can_open: {TryCall(state, "CanOpen")}");
            TrySet(vehicle, "Speed", 4.0f);
            TrySetEnum(vehicle, "Gear", 1);
            await Shot("7_reverse_reopens");
            GD.Print($"RECT open after reverse: {GetProp(state, "Open")} panel camera: {GetProp(panel, "Camera")}");

            if (HasProp(camera, "EarlyRvc"))
            {
                TrySet(camera, "EarlyRvc", true);
                await Shot("8_early_rvc");
                TrySet(camera, "EarlyRvc", false);
                await Shot("9_after_early");
            }
            _ = settings;
        }
        catch (Exception ex)
        {
            GD.PrintErr($"CaptureDriver Exception: {ex}");
            GetTree().Quit(1);
            return;
        }
        GetTree().Quit(0);
    }

    private static bool HasProp(object obj, string name) => obj?.GetType().GetProperty(name, BindingFlags.Public | BindingFlags.Instance) != null;

    private static object GetProp(object obj, string name) => obj?.GetType().GetProperty(name, BindingFlags.Public | BindingFlags.Instance)?.GetValue(obj);

    private static void TrySet(object obj, string name, object value)
    {
        PropertyInfo prop = obj?.GetType().GetProperty(name, BindingFlags.Public | BindingFlags.Instance);
        if (prop != null && prop.CanWrite) prop.SetValue(obj, value);
    }

    private static void TrySetEnum(object obj, string name, int intValue)
    {
        PropertyInfo prop = obj?.GetType().GetProperty(name, BindingFlags.Public | BindingFlags.Instance);
        if (prop != null && prop.CanWrite && prop.PropertyType.IsEnum)
            prop.SetValue(obj, Enum.ToObject(prop.PropertyType, intValue));
    }

    private static object TryCall(object obj, string name, params object[] args)
    {
        MethodInfo method = obj?.GetType().GetMethod(name, BindingFlags.Public | BindingFlags.Instance);
        return method?.Invoke(obj, args);
    }

    private static void TryCallEnum(object obj, string name, int enumArg, object secondArg)
    {
        MethodInfo method = obj?.GetType().GetMethod(name, BindingFlags.Public | BindingFlags.Instance);
        if (method == null) return;
        ParameterInfo[] pars = method.GetParameters();
        if (pars.Length != 2) return;
        object first = pars[0].ParameterType.IsEnum ? Enum.ToObject(pars[0].ParameterType, enumArg) : enumArg;
        method.Invoke(obj, new[] { first, secondArg });
    }

    private async Task Frames(int count)
    {
        for (int i = 0; i < count; i++)
            await ToSignal(GetTree(), SceneTree.SignalName.ProcessFrame);
    }

    private async Task Shot(string name)
    {
        await Frames(5);
        await ToSignal(RenderingServer.Singleton, RenderingServer.SignalName.FramePostDraw);
        Image image = GetViewport().GetTexture().GetImage();
        string prefix = OS.GetEnvironment("SHOT_PREFIX");
        image.SavePng($"/tmp/shots/{prefix}_{name}.png");
    }
}
