using UnityEngine;

public class Hyperrealism : MonoBehaviour
{
    [Header("Post-Processing")]
    public bool enableMotionBlur = true;
    public bool enableBloom = true;
    public bool enableAmbientOcclusion = true;

    private void Awake()
    {
        // Motion blur in URP is toggled on the URP camera's MotionBlur component.
        // Bloom and Ambient Occlusion are enabled on URP's PostProcessVolume.
        var camera = Camera.main;
        if (camera != null)
        {
            var mb = camera.GetComponent<UnityEngine.Rendering.MotionBlur>();
            if (mb != null) mb.enabled = enableMotionBlur;
        }
    }
}
