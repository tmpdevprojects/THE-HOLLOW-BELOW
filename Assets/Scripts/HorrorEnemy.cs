using UnityEngine;

public class HorrorEnemy : MonoBehaviour
{
    [Header("Movement Settings")]
    public float patrolSpeed = 2f;
    public float chaseSpeed = 4f;
    public float patrolDistance = 10f;
    public float detectionRange = 8f;

    [Header("Audio")]
    public AudioClip footstepsSound;
    public AudioClip chaseSound;
    public AudioClip attackSound;

    private Transform playerTransform;
    private Vector3 startPosition;
    private Vector3 patrolPoint;
    private Vector3 direction;
    private bool isChasing = false;
    private bool canPatrol = false;

    private AudioSource audioSource;
    private float lastFootstepTime;
    private float footstepInterval = 0.5f;

    private void Awake()
    {
        startPosition = transform.position;
        patrolPoint = transform.position + Vector3.right * patrolDistance;
        direction = Vector3.right.normalized;
        audioSource = GetComponent<AudioSource>();
        if (audioSource == null)
            audioSource = gameObject.AddComponent<AudioSource>();

        playerTransform = Camera.main?.transform;
    }

    private void Start()
    {
        canPatrol = true;
    }

    private void Update()
    {
        if (!canPatrol) return;

        if (playerTransform != null)
        {
            float distanceToPlayer = Vector3.Distance(transform.position, playerTransform.position);

            if (distanceToPlayer < detectionRange)
            {
                StartChase();
            }
            else
            {
                StopChase();
            }
        }

        if (isChasing && playerTransform != null)
        {
            Vector3 dirToPlayer = (playerTransform.position - transform.position).normalized;
            transform.position += dirToPlayer * chaseSpeed * Time.deltaTime;
            transform.LookAt(playerTransform);
        }
        else if (!isChasing)
        {
            transform.Translate(direction * patrolSpeed * Time.deltaTime, Space.World);

            if (Vector3.Distance(transform.position, patrolPoint) < 0.1f)
            {
                direction = -direction;
            }

            PlayFootstepSound();
        }
    }

    private void StartChase()
    {
        if (!isChasing)
        {
            isChasing = true;
            if (audioSource != null && chaseSound != null)
            {
                audioSource.clip = chaseSound;
                audioSource.loop = true;
                audioSource.Play();
            }
        }
    }

    private void StopChase()
    {
        if (isChasing)
        {
            isChasing = false;
            if (audioSource != null)
            {
                audioSource.Stop();
                audioSource.loop = false;
            }
        }
    }

    private void PlayFootstepSound()
    {
        if (footstepsSound != null && audioSource != null)
        {
            lastFootstepTime -= Time.deltaTime;
            if (lastFootstepTime <= 0f)
            {
                audioSource.PlayOneShot(footstepsSound, 0.3f);
                lastFootstepTime = footstepInterval;
            }
        }
    }
}