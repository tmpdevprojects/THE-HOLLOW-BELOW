using UnityEngine;
using UnityEngine.InputSystem;

[RequireComponent(typeof(CharacterController))]
public class PlayerController : MonoBehaviour
{
    [Header("Movement")]
    public float walkSpeed = 4.0f;
    public float sprintSpeed = 8.5f;
    public float crouchSpeed = 2.0f;
    public float jumpHeight = 2.2f;
    public float jumpCooldown = 0.3f;
    public float gravity = -15.0f;

    [Header("Look Settings")]
    public float mouseSensitivity = 2.0f;
    public float minXLook = -90f;
    public float maxXLook = 90f;

    [Header("Footstep Settings")]
    public float footstepInterval = 0.45f;
    public AudioClip[] footstepClipsGravel;
    public AudioClip[] footstepClipsConcrete;
    public AudioClip[] footstepClipsWood;
    public AudioClip[] footstepClipsMetal;
    public AudioClip[] footstepClipsLeaves;
    public AudioClip[] footstepClipsIce;

    [Header("Player State")]
    public float stamina = 100f;
    public float maxStamina = 100f;
    public float sprintCost = 2.5f;
    public float staminaRegeneration = 1.0f;
    public bool canSprint = true;

    [Header("Ground Check")]
    public Transform groundCheck;
    public float groundDistance = 0.4f;
    public LayerMask groundMask;

    [Header("Jump Settings")]
    public AnimationCurve jumpCurve = AnimationCurve.EaseInOut(0, 0, 1, 1);
    public LayerMask jumpableLayer;

    private CharacterController characterController;
    private float verticalVelocity;
    private float nextFootstepTime;
    private float nextSprintTime;
    private float lastJumpTime;
    private Camera playerCamera;
    private Vector2 moveInput;
    private Vector2 lookInput;
    private bool isSprinting;
    private bool isCrouching;
    private AudioSource audioSource;
    private int lastSurfaceType = -1;
    private bool canJump = true;

    private void Awake()
    {
        characterController = GetComponent<CharacterController>();
        audioSource = GetComponent<AudioSource>();
        if (audioSource == null)
            audioSource = gameObject.AddComponent<AudioSource>();

        playerCamera = Camera.main;
        Cursor.lockState = CursorLockMode.Locked;
        Cursor.visible = false;

        // Initialize footstep timer
        nextFootstepTime = footstepInterval;
    }

    private void Update()
    {
        HandleLook();
        HandleMovement();
        HandleJump();
        HandleSprint();
        HandleCrouch();
        HandleFootsteps();
    }

    private void HandleLook()
    {
        // Get mouse input
        float mouseX = Input.GetAxis("Mouse X") * mouseSensitivity * Time.deltaTime;
        float mouseY = Input.GetAxis("Mouse Y") * mouseSensitivity * Time.deltaTime;

        // Rotate player around Y axis
        transform.Rotate(Vector3.up * mouseX);

        // Rotate camera around X axis
        float newXRotation = playerCamera.transform.localEulerAngles.x - mouseY;
        newXRotation = Mathf.Clamp(newXRotation, minXLook, maxXLook);
        playerCamera.transform.localEulerAngles = new Vector3(newXRotation, transform.eulerAngles.y, 0);
    }

    private void HandleMovement()
    {
        // Get WASD input
        float h = Input.GetAxis("Horizontal");
        float v = Input.GetAxis("Vertical");

        // Calculate move direction in world space
        Vector3 forward = playerCamera.transform.forward;
        Vector3 right = playerCamera.transform.right;

        forward.y = 0;
        right.y = 0;
        forward = forward.normalized;
        right = right.normalized;

        moveInput = new Vector3(h, 0, v).normalized;

        // Determine speed
        float currentSpeed = walkSpeed;
        if (canSprint && isSprinting && stamina > 15f)
        {
            currentSpeed = sprintSpeed;
            stamina -= sprintCost * Time.deltaTime;
        }
        else
        {
            stamina = Mathf.Min(maxStamina, stamina + staminaRegeneration * Time.deltaTime);
        }

        // Move the character
        Vector3 move = moveInput * currentSpeed * Time.deltaTime;
        characterController.Move(move * Time.deltaTime);

        // Apply gravity when not grounded
        if (!characterController.isGrounded)
        {
            verticalVelocity += gravity * Time.deltaTime;
            characterController.Move(Vector3.up * verticalVelocity * Time.deltaTime);
        }
        else
        {
            verticalVelocity = -0.5f; // Small push to keep grounded
            // Surface type detection for footstep audio
            DetectSurfaceType();
        }
    }

    private void DetectSurfaceType()
    {
        // Simple ground normal-based surface detection
        // In a full project, this would use the ground hit normal
        // For now, use a basic raycast down to check terrain tag
        RaycastHit hit;
        if (Physics.Raycast(groundCheck.position, Vector3.down, out hit, groundDistance + 1f, groundMask))
        {
            // Try to determine surface from tag or material
            // This would be expanded with proper surface detection
            lastSurfaceType = CalculateSurfaceIndex(hit.collider);
        }
    }

    private int CalculateSurfaceIndex(Collider hit)
    {
        if (hit == null) return 0; // default gravel

        string tag = hit.tag;
        // Simple surface type mapping based on tags
        switch (tag.ToLower())
        {
            case "gravel":
                return 0;
            case "concrete":
                return 1;
            case "wood":
                return 2;
            case "metal":
                return 3;
            case "leaves":
                return 4;
            case "ice":
                return 5;
            default:
                // Check material name for common surfaces
                string material = hit.material != null ? hit.material.name.ToLower() : "";
                if (material.Contains("gravel") || material.Contains("stone")) return 0;
                if (material.Contains("wood") || material.Contains("plank")) return 2;
                if (material.Contains("metal") || material.Contains("steel")) return 3;
                if (material.Contains("leaf") || material.Contains("foliage")) return 4;
                if (material.Contains("ice") || material.Contains("snow")) return 5;
                return 0; // default gravel
        }
    }

    private void HandleJump()
    {
        // Check if can jump (grounded + cooldown met)
        bool isGrounded = characterController.isGrounded;
        bool canJumpNow = isGrounded && canJump && Time.time >= lastJumpTime + jumpCooldown;

        if (canJumpNow)
        {
            // Jump upward with curve-based height
            verticalVelocity = Mathf.Sqrt(jumpHeight * -2f * gravity);
            lastJumpTime = Time.time;
            canJump = false;

            // Reset jump readiness after short cooldown
            Invoke("AllowJump", jumpCooldown);

            // Play footstep-adjacent landing prep audio optionally
            if (audioSource != null)
            {
                // Could play a small jump sound here
            }
        }
    }

    private void AllowJump()
    {
        canJump = true;
    }

    private void HandleSprint()
    {
        if (Input.GetKey(KeyCode.LeftShift) && canSprint && stamina > 15f && !isCrouching)
        {
            isSprinting = true;
        }
        else
        {
            isSprinting = false;
        }
    }

    private void HandleCrouch()
    {
        if (Input.GetKey(KeyCode.LeftCtrl))
        {
            isCrouching = true;
            // Reduce footstep noise when crouching
        }
        else
        {
            isCrouching = false;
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
            // Determine surface type - simplified: check ground normal or tag
            int surfaceIndex = lastSurfaceType;
            if (surfaceIndex < 0 || surfaceIndex > 5) surfaceIndex = 0; // default to gravel

            AudioClip[] surfaceClips = GetSurfaceClips(surfaceIndex);
            if (surfaceClips != null && surfaceClips.Length > 0)
            {
                AudioClip clip = surfaceClips[UnityEngine.Random.Range(0, surfaceClips.Length)];
                float volume = footstepVolume * (isCrouching ? 0.6f : 1.0f);
                audioSource.PlayOneShot(clip, volume);
            }

            // Reset timer based on speed
            float baseInterval = footstepInterval;
            if (isSprinting) baseInterval *= 0.6f;
            nextFootstepTime = baseInterval;
        }
    }

    private AudioClip[] GetSurfaceClips(int surfaceIndex)
    {
        switch (surfaceIndex)
        {
            case 0: return footstepClipsGravel;
            case 1: return footstepClipsConcrete;
            case 2: return footstepClipsWood;
            case 3: return footstepClipsMetal;
            case 4: return footstepClipsLeaves;
            case 5: return footstepClipsIce;
            default: return footstepClipsGravel;
        }
    }

    /// <summary>
    /// Call this when walking on a specific surface type
    /// </summary>
    /// <param name="surfaceType">0=gravel, 1=concrete, 2=wood, 3=metal, 4=leaves, 5=ice</param>
    public void SetSurfaceType(int surfaceType)
    {
        lastSurfaceType = surfaceType;
    }
}