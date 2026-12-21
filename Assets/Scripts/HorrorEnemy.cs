using UnityEngine;
using UnityEngine.AI;

[RequireComponent(typeof(NavMeshAgent))]
public class HorrorEnemy : MonoBehaviour
{
    [Header("Enemy Stats")]
    public float moveSpeed = 3.5f;
    public float chaseSpeed = 7.0f;
    public float detectionRadius = 12f;
    public float hearingRadius = 20f;
    public float lineOfSightAngle = 110f;

    [Header("Audio")]
    public AudioClip footstepClips[4];
    public AudioClip chaseMusic;
    public AudioClip growlClip;
    public AudioClip attackClip;
    public AudioClip painClip;
    public float footstepVolume = 0.35f;
    public float chaseVolume = 0.7f;

    [Header("Behavior")]
    public bool canPatrol = true;
    public bool canChase = true;
    public float patrolWaitTime = 3f;
    public float resetChaseTime = 15f;

    private NavMeshAgent navAgent;
    private Transform playerTransform;
    private AudioSource audioSource;
    private bool isChasing = false;
    private bool hasSeenPlayer = false;
    private float lastSeenPlayerTime;
    private float chaseStartTime;
    private Vector3 lastKnownPlayerPosition;
    private Quaternion originalRotation;
    private float patrolTimer;
    private int patrolIndex = 0;
    private Transform[] patrolPoints;
    private AudioManager audioManager;

    private void Awake()
    {
        navAgent = GetComponent<NavMeshAgent>();
        navAgent.speed = moveSpeed;
        navAgent.autoBraking = false;

        audioSource = GetComponent<AudioSource>();
        if (audioSource == null)
            audioSource = gameObject.AddComponent<AudioSource>();

        // Find audio manager
        if (AudioManager.Instance != null)
            audioManager = AudioManager.Instance;
        else
            audioManager = FindObjectOfType<AudioManager>();

        originalRotation = transform.rotation;
    }

    private void Start()
    {
        // Setup patrol points if they exist as children
        Transform patrolParent = transform.Find("PatrolPoints");
        if (patrolParent != null)
        {
            patrolPoints = new Transform[patrolParent.childCount];
            for (int i = 0; i < patrolParent.childCount; i++)
            {
                patrolPoints[i] = patrolParent.GetChild(i);
            }
        }

        lastKnownPlayerPosition = transform.position;
    }

    private void Update()
    {
        if (playerTransform == null)
            playerTransform = Camera.main?.transform;

        if (playerTransform != null)
        {
            CheckDetection();
            CheckHearing();

            if (isChasing)
            {
                ChasePlayer();
                CheckChaseReset();
            }
        }

        // Patrol behavior
        if (!isChasing && canPatrol && patrolPoints != null && patrolPoints.Length > 0)
        {
            Patrol();
        }
    }

    private void CheckDetection()
    {
        float distanceToPlayer = Vector3.Distance(transform.position, playerTransform.position);

        // Check line of sight
        Vector3 directionToPlayer = (playerTransform.position - transform.position).normalized;

        if (directionToPlayer != Vector3.zero)
        {
            float angle = Vector3.Angle(transform.forward, directionToPlayer);

            // If player is within detection angle
            if (angle < lineOfSightAngle / 2)
            {
                // Check if player is within detection radius
                if (distanceToPlayer < detectionRadius)
                {
                    // Simple linecast check for LoS
                    RaycastHit hit;
                    if (Physics.Linecast(transform.position + Vector3.up * 1.5f, playerTransform.position + Vector3.up * 1.5f, out hit))
                    {
                        if (hit.collider != null && hit.collider.CompareTag("Player"))
                        {
                            hasSeenPlayer = true;
                            lastSeenPlayerTime = Time.time;
                            lastKnownPlayerPosition = playerTransform.position;

                            if (!isChasing && canChase)
                            {
                                StartChase();
                            }
                        }
                    }
                }
            }
        }
    }

    private void CheckHearing()
    {
        // Could add logic here for hearing player noises
    }

    private void StartChase()
    {
        isChasing = true;
        chaseStartTime = Time.time;

        navAgent.speed = chaseSpeed;
        navAgent.SetDestination(lastKnownPlayerPosition);

        // Play chase music
        if (chaseMusic != null && audioManager != null)
        {
            audioManager.PlayOneShot(chaseMusic.name, chaseVolume, true);
        }

        // Play growl
        if (growlClip != null && audioSource != null)
        {
            audioSource.PlayOneShot(growlClip, 0.6f);
        }
    }

    private void ChasePlayer()
    {
        if (playerTransform == null) return;

        lastKnownPlayerPosition = playerTransform.position;
        navAgent.SetDestination(playerTransform.position);

        // Play footsteps if not already
        if (footstepClips.Length > 0 && audioSource != null)
        {
            float volume = footstepVolume * chaseVolume;
            // Don't spam footstep sounds during chase
        }
    }

    private void CheckChaseReset()
    {
        // Reset chase if player is gone for too long
        if (Time.time - lastSeenPlayerTime > resetChaseTime)
        {
            isChasing = false;
            navAgent.speed = moveSpeed;

            // Fade out chase music
            if (chaseMusic != null && audioManager != null)
            {
                // Could implement music fade here
            }
        }
    }

    private void Patrol()
    {
        if (patrolPoints == null || patrolPoints.Length == 0) return;

        if (!navAgent.hasPath || navAgent.remainingDistance < 0.5f)
        {
            // reached patrol point
            if (patrolPoints[patrolIndex] != null)
            {
                transform.LookAt(patrolPoints[patrolIndex]);
                patrolTimer = 0f;

                // Wait at patrol point
                patrolTimer += Time.deltaTime;
                if (patrolTimer >= patrolWaitTime)
                {
                    patrolIndex = (patrolIndex + 1) % patrolPoints.Length;
                }
            }
        }

        // Move to next patrol point
        if (patrolPoints[patrolIndex] != null)
        {
            navAgent.SetDestination(patrolPoints[patrolIndex].position);

            // Play footstep sounds
            if (footstepClips.Length > 0 && audioSource != null)
            {
                float dist = Vector3.Distance(transform.position, patrolPoints[patrolIndex].position);
                if (dist > 0.1f)
                {
                    audioSource.PlayOneShot(footstepClips[UnityEngine.Random.Range(0, footstepClips.Length)], footstepVolume);
                }
            }
        }
    }

    private void OnDrawGizmosSelected()
    {
        // Draw detection radius
        Gizmos.color = new Color(1, 0, 0, 0.1f);
        Gizmos.DrawWireSphere(transform.position, detectionRadius);

        // Draw line of sight angle
        Gizmos.color = new Color(1, 0, 0, 0.2f);
        Vector3 forward = transform.TransformDirection(Vector3.forward) * detectionRadius;
        Gizpts.DrawRay(transform.position, forward);
    }
}