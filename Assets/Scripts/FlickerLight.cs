using UnityEngine;

public class FlickerLight : MonoBehaviour
{
    public enum FlickerMode { Subtle, Erratic, Sudden }

    [Header("Flicker Settings")]
    public FlickerMode flickerMode = FlickerMode.Subtle;
    public float minIntensity = 0.4f;
    public float maxIntensity = 1f;
    public float changeInterval = 0.2f;

    private Light lightComponent;
    private float timer;

    private void Awake()
    {
        lightComponent = GetComponent<Light>();
        timer = Random.Range(0f, changeInterval);
    }

    private void Update()
    {
        timer -= Time.deltaTime;
        if (timer <= 0)
        {
            timer = changeInterval + Random.Range(-0.05f, 0.05f);
            float intensity = Random.Range(minIntensity, maxIntensity);
            lightComponent.intensity = intensity;
        }
    }
}