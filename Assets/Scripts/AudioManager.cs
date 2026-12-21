using UnityEngine;

public class AudioManager : MonoBehaviour
{
    public static AudioManager Instance { get; private set; }

    [Header("Audio Clips")]
    public AudioClip footstepGravel;
    public AudioClip footstepConcrete;
    public AudioClip footstepWood;
    public AudioClip doorOpen;
    public AudioClip doorClose;
    public AudioClip doorLocked;
    public AudioClip carTrunkOpen;
    public AudioClip carTrunkClose;
    public AudioClip pickupItem;
    public AudioClip heartbeat;
    public AudioClip ambientWind;
    public AudioClip rainSound;
    public AudioClip jumpScare;
    public AudioClip presenceAudio;
    public AudioClip menuClick;
    public AudioClip puzzleSolve;

    [Header("Volume Settings")]
    [Range(0f, 1f)] public float masterVolume = 1f;
    [Range(0f, 1f)] public float sfxVolume = 0.7f;
    [Range(0f, 1f)] public float ambientVolume = 0.5f;

    private AudioSource sfxSource;
    private AudioSource ambientSource;

    private void Awake()
    {
        if (Instance != null && Instance != this)
        {
            Destroy(gameObject);
            return;
        }
        Instance = this;
        DontDestroyOnLoad(gameObject);

        sfxSource = gameObject.AddComponent<AudioSource>();
        sfxSource.playOnAwake = false;
        sfxSource.loop = false;

        ambientSource = gameObject.AddComponent<AudioSource>();
        ambientSource.playOnAwake = false;
        ambientSource.loop = true;
        ambientSource.volume = ambientVolume * masterVolume;
    }

    private void Start()
    {
        PlayAmbientSound();
    }

    public void PlayOneShot(AudioClip clip, float volume = 1f)
    {
        if (clip != null && sfxSource != null)
        {
            sfxSource.PlayOneShot(clip, volume * masterVolume * sfxVolume);
        }
    }

    public void PlayAmbientSound()
    {
        if (ambientSource != null && ambientVolume > 0f)
        {
            if (rainSound != null)
            {
                ambientSource.clip = rainSound;
                ambientSource.Play();
            }
            else if (ambientWind != null)
            {
                ambientSource.clip = ambientWind;
                ambientSource.Play();
            }
        }
    }

    public void StopAmbientSound()
    {
        if (ambientSource != null)
        {
            ambientSource.Stop();
        }
    }

    public void SetMasterVolume(float volume)
    {
        masterVolume = Mathf.Clamp01(volume);
        if (ambientSource != null)
            ambientSource.volume = ambientVolume * masterVolume;
    }

    public void SetSfxVolume(float volume)
    {
        sfxVolume = Mathf.Clamp01(volume);
    }

    public void SetAmbientVolume(float volume)
    {
        ambientVolume = Mathf.Clamp01(volume);
        if (ambientSource != null)
            ambientSource.volume = ambientVolume * masterVolume;
    }

    public void PlayFootstep(SurfaceType surface)
    {
        AudioClip clip = null;
        switch (surface)
        {
            case SurfaceType.Gravel: clip = footstepGravel; break;
            case SurfaceType.Concrete: clip = footstepConcrete; break;
            case SurfaceType.Wood: clip = footstepWood; break;
        }

        if (clip != null)
        {
            sfxSource.PlayOneShot(clip, 0.4f * masterVolume * sfxVolume);
        }
    }
}

public enum SurfaceType { Gravel, Concrete, Wood, Grass, Metal }