using UnityEngine;

public class HorrorEnemy : MonoBehaviour
{
    [Header("Movement")]
    public float moveSpeed = 2.5f;
    public float patrolDistance = 10f;

    [Header("Horror Effects")]
    public float flickerIntensity = 0.7f;
    public float flickerSpeed = 1.2f;

    private Vector3 patrolPoint;
    private Vector3 direction;
    private float timer;
    private Material flickerMaterial;
    private float blinkTimer;
    private bool isBlinking;

    private void Start()
    {
        patrolPoint = transform.position + Vector3.right * patrolDistance;
        direction = (patrolPoint - transform.position).normalized;
        timer = 0f;

        // Create material instance for flicker effect
        if (GetComponent<Renderer>() != null)
        {
            var renderer = GetComponent<Renderer>();
            flickerMaterial = renderer.material;
        }
    }

    private void Update()
    {
        HandleMovement();
        HandleFlicker();
    }

    private void HandleMovement()
    {
        // Patrol movement
        transform.Translate(direction * moveSpeed * Time.deltaTime, Space.World);

        // Turn around at patrol point
        if (Vector3.Distance(transform.position, patrolPoint) < 0.1f)
        {
            direction = -direction;
        }
    }

    private void HandleFlicker()
    {
        // Flicker effect
        blinkTimer -= Time.deltaTime;
        if (blinkTimer <= 0 && !isBlinking)
        {
            isBlinking = true;
            flickerMaterial.SetFloat("_Flicker", Random.Range(0.1f, 1f));
            Invoke("ResetBlink", 0.3f);
            blinkTimer = 0.5f;
        }
    }

    private void ResetBlink()
    {
        isBlinking = false;
        flickerMaterial.SetFloat("_Flicker", 0f);
    }
}