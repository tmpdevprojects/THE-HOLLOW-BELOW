using UnityEngine;
using UnityEngine.AI;

[RequireComponent(typeof(NavMeshAgent))]
public class HorrorEnemy : MonoBehaviour
{
    [Header("Enemy Stats")]
    public float moveSpeed = 3.0f;
    public float chaseSpeed = 7.5f;
    public float detectionRadius = 15f;
    public float hearingRadius = 25f;
    public float lineOfSightAngle = 120f;

    [Header("Audio")]
    public AudioClip footstepClips[3];
    public AudioClip chaseMusic;
    public AudioClip growlClip;
    public AudioClip attackClip;
    public AudioClip painClip;
    public float footstepVolume = 0.3f;
    public float chaseVolume = 0.8f;

    [Header("Behavior Settings")]
    public bool canPatrol = true;
    public bool canChase = true;
    public float patrolWaitTime = 4f;
    public float resetChaseTime = 20f;
    public float fieldOfViewHeight = 1.7f;

    private NavMeshAgent navAgent;
    private Transform playerTransform;
    private AudioSource enemyAudioSource;
    private AudioManager audioManager;
    private bool isChasing = false;
    private bool hasSeenPlayer = false;
    private float lastSeenPlayerTime;
    private float chaseStartTime;
    private Vector3 lastKnownPlayerPosition;
    private bool isPatrolling = true;
    private int currentPatrolIndex = 0;
    private Transform[] patrolPoints;
    private float patrolTimer = 0f;

    private void Awake()
    {
        navAgent = GetComponent<NavMeshAgent>();
        navAgent.speed = moveSpeed;
        navAgent.autoBraking = false;

        enemyAudioSource = GetComponent<AudioSource>();
        if (enemyAudioSource == null)
            enemyAudioSource = gameObject.AddComponent<AudioSource>();

        // Find audio manager
        if (AudioManager.Instance != null)
            audioManager = AudioManager.Instance;
        else
            audioManager = FindObjectOfType<AudioManager>();

        // Set up patrol points if they exist as children under "PatrolPoints"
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

    private void Start()
    {
        if (patrolPoints != null && patrolPoints.Length > 0)
        {
            // Start at first patrol point
            if (patrolPoints[currentPatrolIndex] != null)
            {
                navAgent.SetDestination(patrolPoints[currentPatrolIndex].position);
            }
        }
    }

    private void Update()
    {
        if (playerTransform == null)
            playerTransform = Camera.main?.transform;

        if (playerTransform != null)
        {
            CheckDetection();
        }

        // Patrol behavior when not chasing
        if (!isChasing && canPatrol && patrolPoints != null && patrolPoints.Length > 0)
        {
            Patrol();
        }
        else if (isChasing && playerTransform != null)
        {
            ChasePlayer();
        }
    }

    private void CheckDetection()
    {
        if (playerTransform == null) return;

        float distanceToPlayer = Vector3.Distance(transform.position, playerTransform.position);

        // Check line of sight
        Vector3 directionToPlayer = (playerTransform.position - transform.position).normalized;

        if (directionToPlayer != Vector3.zero)
        {
            // Check angle relative to enemy forward
            float angle = Vector3.Angle(transform.forward, directionToPlayer);

            // If player is within detection angle
            if (angle < lineOfSightAngle / 2)
            {
                // Check if player is within detection radius
                if (distanceToPlayer < detectionRadius)
                {
                    // Linecast check for line of sight
                    Vector3 startPoint = transform.position + Vector3.up * fieldOfViewHeight;
                    Vector3 endPoint = playerTransform.position + Vector3.up * fieldOfViewHeight;

                    if (Physics.Linecast(startPoint, endPoint, out RaycastHit hit))
                    {
                        // If linecast hits player, we have direct line of sight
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
                        // If linecast hits something else, player is obscured but still detected
                        else if (hit.collider != null && !hit.collider.CompareTag("Player"))
                        {
                            // Player is behind obstacle - still detect but don't chase immediately
                            hasSeenPlayer = true;
                            lastSeenPlayerTime = Time.time;
                        }
                    }
                    else
                    {
                        // No obstruction - direct line of sight to player
                        // (Linecast from above player height to above enemy height)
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

    private void StartChase()
    {
        if (!isChasing)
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
            if (growlClip != null && enemyAudioSource != null)
            {
                enemyAudioSource.PlayOneShot(growlClip, 0.7f);
            }
        }
    }

    private void ChasePlayer()
    {
        if (playerTransform == null) return;

        lastKnownPlayerPosition = playerTransform.position;
        navAgent.SetDestination(playerTransform.position);

        // Footstep sounds during chase (reduced frequency)
        if (footstepClips.Length > 0 && enemyAudioSource != null)
        {
            // Don't spam during chase - just occasional audio cues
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

        // Check if we've reached the current patrol point
        if (!navAgent.hasPath || navAgent.remainingDistance < 0.5f)
        {
            // Wait at patrol point
            if (patrolPoints[currentPatrolIndex] != null)
            {
                patrolTimer += Time.deltaTime;

                // Play occasional footstep/ambient audio
                if (footstepClips.Length > 0 && enemyAudioSource != null && UnityEngine.Random.value < 0.1f)
                {
                    enemyAudioSource.PlayOneShot(footstepClips[UnityEngine.Random.Range(0, footstepClips.Length)], footstepVolume);
                }

                if (patrolTimer >= patrolWaitTime)
                {
                    // Move to next patrol point
                    currentPatrolIndex = (currentPatrolIndex + 1) % patrolPoints.Length;
                    navAgent.SetDestination(patrolPoints[currentPatrolIndex].position);
                    patrolTimer = 0f;
                }
            }
        }
        else
        {
            // Moving toward patrol point - occasional audio
            if (footstepClips.Length > 0 && enemyAudioSource != null && UnityEngine.Random.value < 0.05f)
            {
                enemyAudioSource.PlayOneShot(footstepClips[UnityEngine.Random.Range(0, footstepClips.Length)], footstepVolume * 0.8f);
            }
        }
    }

    private void OnDrawGizmosSelected()
    {
        // Draw detection radius
        Gizmos.color = new Color(1, 0, 0, 0.1f);
        Gizmos.DrawWireSphere(transform.position, detectionRadius);

        // Draw line of sight angle indicator
        Gizmos.color = new Color(1, 0.5f, 0, 0.2f);
        Vector3 forward = transform.TransformDirection(Vector3.forward) * detectionRadius;
        Gizmos.DrawRay(transform.position + Vector3.up * fieldOfViewHeight, forward);
    }
}