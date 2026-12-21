using UnityEngine;

public class PlayerController : MonoBehaviour
{
    [Header("Movement Settings")]
    public float moveSpeed = 5f;
    public float sprintSpeed = 8f;
    public float jumpForce = 8f;
    public float gravity = -9.81f;

    [Header("Audio Settings")]
    public AudioClip footstepSound;
    public AudioClip heartbeatSound;
    public float heartbeatVolume = 0.3f;

    [Header("Footstep Settings")]
    public float footstepInterval = 0.4f;
    public LayerMask walkableMask;

    private CharacterController characterController;
    private Camera playerCamera;
    private float verticalVelocity;
    private float nextFootstepTime;
    private AudioSource audioSource;
    private bool isSprinting;
    private float heartbeatTimer;

    private void Awake()
    {
        characterController = GetComponent<CharacterController>();
        playerCamera = Camera.main;
        audioSource = GetComponent<AudioSource>();
        if (audioSource == null)
            audioSource = gameObject.AddComponent<AudioSource>();

        Cursor.lockState = CursorLockMode.Locked;
        Cursor.visible = false;

        // Initialize heartbeat
        heartbeatTimer = 0f;
    }

    private void Update()
    {
        HandleMovement();
        HandleSprint();
        HandleJump();
        HandleAudioEffects();
    }

    private void HandleMovement()
    {
        float h = Input.GetAxis("Horizontal");
        float v = Input.GetAxis("Vertical");

        Vector3 move = new Vector3(h, 0, v).normalized * moveSpeed * Time.deltaTime;

        // Apply gravity
        if (!characterController.isGrounded)
        {
            verticalVelocity += gravity * Time.deltaTime;
            move.y = verticalVelocity * Time.deltaTime;
        }
        else
        {
            verticalVelocity = 0f;
        }

        characterController.Move(move);
    }

    private void HandleSprint()
    {
        if (Input.GetKey(KeyCode.LeftShift) && isSprinting == false)
        {
            moveSpeed = sprintSpeed;
            isSprinting = true;
        }
        else if (Input.GetKeyUp(KeyCode.LeftShift))
        {
            moveSpeed = 5f;
            isSprinting = false;
        }
    }

    private void HandleJump()
    {
        if (Input.GetKeyDown(KeyCode.Space) && characterController.isGrounded)
        {
            verticalVelocity = jumpForce;
        }
    }

    private void HandleAudioEffects()
    {
        // Heartbeat pulsing
        heartbeatTimer -= Time.deltaTime;
        if (heartbeatTimer <= 0f && heartbeatSound != null)
        {
            audioSource.volume = heartbeatVolume;
            audioSource.PlayOneShot(heartbeatSound);
            heartbeatTimer = 0.8f; // Reset timer for next beat
        }

        // Footsteps
        if (footstepSound != null && characterController.isGrounded)
        {
            float h = Input.GetAxis("Horizontal");
            float v = Input.GetAxis("Vertical");
            if (Mathf.Abs(h) > 0.1f || Mathf.Abs(v) > 0.1f)
            {
                nextFootstepTime -= Time.deltaTime;
                if (nextFootstepTime <= 0f)
                {
                    audioSource.PlayOneShot(footstepSound, 0.5f);
                    nextFootstepTime = footstepInterval;
                }
            }
        }
    }
}