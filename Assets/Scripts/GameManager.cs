using UnityEngine;
using UnityEngine.SceneManagement;
using UnityEngine.InputSystem;

public class GameManager : MonoBehaviour
{
    public enum GameState { Menu, Exploring, CabinInterior, GameOver }
    public GameState CurrentState { get; private set; }

    [Header("Scene Management")]
    public string entryGateScene = "EntryGate";
    public string rangerHubScene = "RangerHub";
    public string[] availableScenes;

    [Header("Player State")]
    public float startHealth = 100f;
    public float maxHealth = 100f;
    public float stamina = 100f;
    public float maxStamina = 100f;
    public bool isAlive = true;

    [Header("UI References (set in editor)")]
    public GameObject uiCanvas;
    public GameObject pauseMenu;
    public GameObject gameOverMenu;
    public GameObject inventoryPanel;

    [Header("Audio Manager Reference")]
    public AudioManager audioManager;

    [Header("Player Controller Reference")]
    public GameObject playerControllerObject;

    private InputActionMap playerActions;
    private Camera playerCamera;
    private float currentHealth;
    private float currentStamina;
    private bool cursorLocked = true;

    private void Awake()
    {
        // Singleton-like setup
        if (FindObjectsOfType<GameManager>().Length > 1)
        {
            Destroy(gameObject);
            return;
        }
        DontDestroyOnLoad(gameObject);

        currentHealth = startHealth;
        currentStamina = maxStamina;
        Cursor.lockState = CursorLockMode.Locked;
        Cursor.visible = false;

        // Setup scene references
        availableScenes = new string[] { entryGateScene, rangerHubScene };
    }

    private void OnEnable()
    {
        // Subscribe to scene management
        SceneManager.sceneLoaded += OnSceneLoaded;

        // Set up input actions
        SetupInputActions();
    }

    private void OnDisable()
    {
        SceneManager.sceneLoaded -= OnSceneLoaded;
    }

    private void Start()
    {
        // Start at entry gate
        if (CurrentState == GameState.Menu)
        {
            CurrentState = GameState.Exploring;
            SwitchScene(entryGateScene);
        }
    }

    private void SetupInputActions()
    {
        if (playerActions != null) return;

        playerActions = new InputActionMap();

        // Movement
        playerActions.AddBinding("<Keyboard>/w");
        playerActions.AddBinding("<Keyboard>/a");
        playerActions.AddBinding("<Keyboard>/s");
        playerActions.AddBinding("<Keyboard>/d");
        playerActions.AddBinding("<Mouse>/delta");

        // Sprint
        playerActions.AddBinding("<Keyboard>/leftShift");

        // Jump
        playerActions.AddBinding("<Keyboard>/space");

        // Interact
        playerActions.AddBinding("<Keyboard>/e");

        // Crouch
        playerActions.AddBinding("<Keyboard>/leftCtrl");

        // Pause
        playerActions.AddBinding("<Keyboard>/escape");

        playerActions.Enable();
    }

    private void OnSceneLoaded(Scene scene, LoadSceneMode mode)
    {
        // Find player camera
        playerCamera = Camera.main;

        // Update state based on scene
        switch (scene.name)
        {
            case "EntryGate":
                CurrentState = GameState.Exploring;
                Cursor.lockState = CursorLockMode.Locked;
                Cursor.visible = false;
                break;
            case "RangerHub":
                CurrentState = GameState.CabinInterior;
                Cursor.lockState = CursorLockMode.None;
                Cursor.visible = true;
                break;
        }

        // Play ambient audio based on scene
        UpdateAmbientForScene(scene.name);
    }

    private void UpdateAmbientForScene(string sceneName)
    {
        if (audioManager == null) return;

        switch (sceneName)
        {
            case "EntryGate":
                // Wind + distant wildlife at entry gate
                audioManager.PlayOneShot("windLoop", 0.4f, true);
                audioManager.PlayCategory("Environmental", 0); // starts ambient loop
                break;
            case "RangerHub":
                // Faint interior sounds, wind diminished
                audioManager.PlayOneShot("settlingHouse", 0.3f, true);
                break;
        }
    }

    private void Update()
    {
        if (!isAlive) return;

        HandleInput();
        HandleHealth();
        HandleStamina();
        HandleCursor();
    }

    private void HandleInput()
    {
        if (playerActions == null) return;

        // Sprint
        if (playerActions["leftShift"].pressed && stamina > 15f)
        {
            // Sprint handled in player controller
        }

        // Jump - handled by PlayerController component
        if (playerActions["space"].pressed)
        {
            // PlayerController handles the actual jump logic
            // Just verify player is grounded for jump input
            if (IsGrounded())
            {
                // Request jump from player controller via message or direct reference
            }
        }

        // Interact / Open Trunk
        if (playerActions["e"].pressed)
        {
            HandleInteract();
        }

        // Crouch
        if (playerActions["leftCtrl"].pressed)
        {
            // Crouch - reduces enemy detection
        }

        // Pause
        if (playerActions["escape"].pressed)
        {
            TogglePause();
        }
    }

    private void HandleInteract()
    {
        // Raycast to detect interactable objects
        if (playerCamera == null) return;

        Ray ray = playerCamera.ViewportPointToRay(new Vector3(0.5f, 0.5f, 0f));
        RaycastHit hit;

        if (Physics.Raycast(ray, out hit, 4f))
        {
            // Check for trunk interaction
            var trunk = hit.collider.GetComponentInParent<CarTrunkController>();
            if (trunk != null)
            {
                trunk.ToggleTrunk();
                if (audioManager != null)
                    audioManager.PlayInteraction(0); // trunk open/close
                return;
            }

            // Check for cabin door
            var cabinDoor = hit.collider.GetComponentInParent<CabinDoor>();
            if (cabinDoor != null)
            {
                cabinDoor.OpenClose();
                if (audioManager != null)
                    audioManager.PlayDoor(0); // creak
                return;
            }

            // Check for journal/pickup
            var interactable = hit.collider.GetComponentInParent<Interactable>();
            if (interactable != null)
            {
                interactable.Interact();
                if (audioManager != null)
                    audioManager.PlayInteraction(5); // journal open
                return;
            }
        }
    }

    private bool IsGrounded()
    {
        // Check the player controller's CharacterController for grounding state
        if (playerControllerObject != null)
        {
            var cc = playerControllerObject.GetComponent<CharacterController>();
            if (cc != null)
                return cc.isGrounded;
        }
        return true; // simplified
    }

    private void HandleHealth()
    {
        // Regenerate health when standing still in safe zone
        if (CurrentState == GameState.CabinInterior && currentHealth < maxHealth)
        {
            currentHealth = Mathf.MoveTowards(currentHealth, maxHealth, 0.5f * Time.deltaTime);
        }
    }

    private void HandleStamina()
    {
        // Stamina regen when not sprinting
        if (!Input.GetKey(KeyCode.LeftShift) && stamina < maxStamina)
        {
            stamina = Mathf.MoveTowards(stamina, maxStamina, 1.0f * Time.deltaTime);
        }
    }

    private void HandleCursor()
    {
        // Toggle cursor on state change
        if (CurrentState == GameState.CabinInterior)
        {
            Cursor.lockState = CursorLockMode.None;
            Cursor.visible = true;
        }
        else
        {
            Cursor.lockState = CursorLockMode.Locked;
            Cursor.visible = false;
        }
    }

    public void TakeDamage(float amount)
    {
        if (!isAlive) return;

        currentHealth = Mathf.Max(0, currentHealth - amount);
        if (audioManager != null && currentHealth > 0)
            audioManager.PlayPain(UnityEngine.Random.Range(0, 3));

        if (currentHealth <= 0)
        {
            isAlive = false;
            CurrentState = GameState.GameOver;
            Cursor.lockState = CursorLockMode.None;
            Cursor.visible = true;
            if (gameOverMenu != null)
                gameOverMenu.SetActive(true);
            if (audioManager != null)
                audioManager.PlayOneShot("gameOver", 1f, true);
        }
    }

    public void Heal(float amount)
    {
        currentHealth = Mathf.Min(maxHealth, currentHealth + amount);
    }

    public void AddStamina(float amount)
    {
        stamina = Mathf.Min(maxStamina, stamina + amount);
    }

    public void TogglePause()
    {
        if (pauseMenu != null)
        {
            pauseMenu.SetActive(!pauseMenu.activeSelf);
            Cursor.lockState = pauseMenu.activeSelf ? CursorLockMode.None : CursorLockMode.Locked;
            Cursor.visible = pauseMenu.activeSelf;
            if (pauseMenu.activeSelf)
                Time.timeScale = 0f;
            else
                Time.timeScale = 1f;
        }
    }

    public void ReturnToHub()
    {
        SwitchScene(rangerHubScene);
    }

    public void SwitchScene(string sceneName)
    {
        CurrentState = GameState.Menu; // Reset during transition
        SceneManager.LoadScene(sceneName);
    }
}