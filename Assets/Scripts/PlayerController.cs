using UnityEngine;
using UnityEngine.InputSystem;

[RequireComponent(typeof(CharacterController))]
public class PlayerController : MonoBehaviour
{
    [Header("Movement Settings")]
    public float walkSpeed = 4.0f;
    public float sprintSpeed = 8.5f;
    public float crouchSpeed = 2.0f;
    public float jumpHeight = 1.8f;
    public float gravity = -15.0f;

    [Header("Camera Settings")]
    public float mouseSensitivity = 2.0f;
    public float minX look = -90f;
    public float maxX look = 90f;

    [Header("Footstep Settings")]
    public float footstepInterval = 0.45f;
    public AudioClip footstepGravel;
    public AudioClip footstepConcrete;
    public AudioClip footstepWood;
    public AudioClip footstepMetal;
    public AudioClip breathSound;
    public float breathInterval = 5.0f;

    [Header("Player State")]
    public float stamina = 100f;
    public float maxStamina = 100f;
    public float sprintCost = 2.5f;
    public float staminaRegeneration = 1.0f;
    public bool canSprint = true;

    [Header("Look Constraints")]
    public bool lockCursor = true;
    public bool invertY = false;

    private CharacterController characterController;
    private InputAction lookAction;
    private InputAction moveAction;
    private InputAction sprintAction;
    private InputAction jumpAction;
    private Camera playerCamera;
    private Vector2 lookInput;
    private Vector3 moveInput;
    private float verticalVelocity;
    private float nextFootstepTime;
    private float nextBreathTime;
    private AudioSource audioSource;
    private Vector2 originalCursorState;

    private void Awake()
    {
        characterController = GetComponent<CharacterController>();
        playerCamera = Camera.main;

        // Setup input actions
        lookAction = new InputAction(type: InputActionType.Button);
        // Will be configured via Input System package

        audioSource = GetComponent<AudioSource>();
        if (audioSource == null)
            audioSource = gameObject.AddComponent<AudioSource>();

        // Initialize cursor state
        originalCursorState = Cursor.lockState;
    }

    private void OnEnable()
    {
        if (Mouse.current != null)
        {
            lookInput = new Vector2(
                Mouse.current.delta.x,
                Mouse.current.delta.y * (invertY ? -1 : 1)
            );
        }

        if (Keyboard.current != null)
        {
            sprintAction = new InputAction(MapType.Button, "<Keyboard>/leftShift");
            sprintAction.Enable();

            jumpAction = new InputAction(MapType.Button, "<Keyboard>/space");
            jumpAction.Enable();
        }

        Cursor.lockState = lockCursor ? CursorLockMode.Locked : CursorLockMode.None;
        Cursor.visible = !lockCursor;
    }

    private void OnDisable()
    {
        Cursor.lockState = originalCursorState;
        Cursor.visible = true;
    }

    private void Update()
    {
        HandleLook();
        HandleMovement();
        HandleJump();
        HandleSprint();
        HandleBreathing();
        HandleFootsteps();
    }

    private void HandleLook()
    {
        if (Mouse.current == null) return;

        float mouseX = Mouse.current.delta.x * mouseSensitivity * Time.deltaTime;
        float mouseY = Mouse.current.delta.y * mouseSensitivity * Time.deltaTime * (invertY ? -1 : 1);

        // Rotate player around Y axis
        transform.Rotate(Vector3.up * mouseX);

        // Rotate camera around X axis
        float newXRotation = playerCamera.transform.localEulerAngles.x - mouseY;
        newXRotation = Mathf.Clamp(newXRotation, minX look, maxX look);
        playerCamera.transform.localEulerAngles = new Vector3(newXRotation, transform.eulerAngles.y, 0);
    }

    private void HandleMovement()
    {
        // Get WASD input
        Vector2 input = new Vector2(
            Input.GetAxis("Horizontal"),
            Input.GetAxis("Vertical")
        );

        // Calculate move direction in world space
        Vector3 forward = playerCamera.transform.forward;
        Vector3 right = playerCamera.transform.right;

        forward.y = 0;
        right.y = 0;
        forward = forward.normalized;
        right = right.normalized;

        moveInput = (forward * input.y + right * input.x).normalized;

        // Determine speed based on state
        float currentSpeed = walkSpeed;
        if (canSprint && sprintAction.IsPressed() && stamina > 10f)
        {
            currentSpeed = sprintSpeed;
            stamina -= sprintCost * Time.deltaTime;
        }
        else
        {
            stamina = Mathf.Min(maxStamina, stamina + staminaRegeneration * Time.deltaTime);
        }

        // Apply movement
        Vector3 move = moveInput * currentSpeed * Time.deltaTime;
        characterController.Move(move);

        // Apply gravity
        if (!characterController.isGrounded)
        {
            verticalVelocity += gravity * Time.deltaTime;
            characterController.Move(Vector3.up * verticalVelocity * Time.deltaTime);
        }
        else
        {
            verticalVelocity = -0.5f; // Small push to keep character grounded
        }
    }

    private void HandleJump()
    {
        if (jumpAction.WasPressedThisFrame && characterController.isGrounded)
        {
            verticalVelocity = Mathf.Sqrt(jumpHeight * -2f * gravity);
        }
    }

    private void HandleSprint()
    {
        // Already handled in movement - stamina management there
    }

    private void HandleBreathing()
    {
        nextBreathTime -= Time.deltaTime;
        if (nextBreathTime <= 0f && breathSound != null)
        {
            if (audioSource != null)
            {
                audioSource.PlayOneShot(breathSound, 0.2f);
            }
            nextBreathTime = breathInterval;
        }
    }

    private void HandleFootsteps()
    {
        if (!characterController.isGrounded) return;

        float moveMagnitude = moveInput.magnitude;
        if (moveMagnitude < 0.1f) return;

        nextFootstepTime -= Time.deltaTime;
        if (nextFootstepTime <= 0f && audioSource != null)
        {
            // Determine surface type based on position or tag
            float volume = 0.3f + (stamina / maxStamina) * 0.2f;
            audioSource.PlayOneShot(footstepGravel, volume);
            nextFootstepTime = footstepInterval / moveMagnitude;
        }
    }
}