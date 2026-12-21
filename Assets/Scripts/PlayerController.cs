using UnityEngine;

public class PlayerController : MonoBehaviour
{
    [Header("Movement")]
    public float moveSpeed = 5f;
    public float sprintSpeed = 8f;

    [Header("Horror Effects")]
    public float visionBlurIntensity = 0.3f;
    public float heartbeatPulseSpeed = 1.5f;

    private Camera playerCamera;
    private AudioSource heartbeatAudio;
    private float blinkTimer;
    private bool isBlinking;

    private void Awake()
    {
        playerCamera = GetComponentInChildren<Camera>();
        heartbeatAudio = GetComponent<AudioSource>();
        if (heartbeatAudio == null)
            heartbeatAudio = gameObject.AddComponent<AudioSource>();
    }

    private void Update()
    {
        HandleMovement();
        HandleHorrorEffects();
    }

    private void HandleMovement()
    {
        float h = Input.GetAxis("Horizontal");
        float v = Input.GetAxis("Vertical");
        Vector3 move = new Vector3(h, 0, v).normalized * (Input.GetKey(KeyCode.LeftShift) ? sprintSpeed : moveSpeed);
        transform.Translate(move * Time.deltaTime, Space.World);
    }

    private void HandleHorrorEffects()
    {
        // Subtle vision blur when sanity low / paranoid
        if (playerCamera != null)
        {
            blinkTimer -= Time.deltaTime;
            if (blinkTimer <= 0 && !isBlinking)
            {
                isBlinking = true;
                Invoke("ResetBlink", 0.3f);
                blinkTimer = 0.8f;
            }
        }

        // Faint heartbeat sound pulse
        if (heartbeatAudio != null)
        {
            float volume = 0.1f + 0.05f * Mathf.Sin(Time.time * heartbeatPulseSpeed);
            heartbeatAudio.volume = Mathf.Clamp01(volume);
        }
    }

    private void ResetBlink()
    {
        isBlinking = false;
    }
}