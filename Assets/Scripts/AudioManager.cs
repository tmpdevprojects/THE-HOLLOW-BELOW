using UnityEngine;
using System.Collections.Generic;

[RequireComponent(typeof(AudioSource))]
public class AudioManager : MonoBehaviour
{
    public static AudioManager Instance { get; private set; }

    [Header("Audio Categories")]
    [System.Serializable]
    public class AudioCategory
    {
        public string categoryName;
        public float volume = 1f;
        public float spatialBlend = 0.7f;
        public List<AudioClip> clips = new List<AudioClip>();
    }

    public List<AudioCategory> categories = new List<AudioCategory>();

    [Header("Environmental Audio")]
    public AudioClip ambientWind;
    public AudioClip ambientRain;
    public AudioClip distantHowl;
    public AudioClip owlHoots;
    public float ambientVolume = 0.35f;
    public float ambientPitchRange = 0.1f;

    [Header("Player Audio")]
    public AudioClip footstepClips[4];
    public AudioClip heartbeatClip;
    public AudioClip breathingClip;
    public AudioClip painClip;
    public AudioClip coughClip;
    public float footstepVolume = 0.4f;
    public float heartbeatVolume = 0.3f;

    [Header("World Audio")]
    public AudioClip doorCreak;
    public AudioClip floorboardCreak;
    public AudioClip glassBreak;
    public AudioClip waterDrip;
    public AudioClip windThroughWalls;

    private AudioSource mainAudioSource;
    private Dictionary<string, AudioClip> clipCache = new Dictionary<string, AudioClip>();
    private float lastAmbientTime;
    private float ambientTimer;

    private void Awake()
    {
        if (Instance != null && Instance != this)
        {
            Destroy(gameObject);
            return;
        }
        Instance = this;
        DontDestroyOnLoad(gameObject);

        mainAudioSource = GetComponent<AudioSource>();
        mainAudioSource.playOnAwake = false;
        mainAudioSource.spatialBlend = 0.8f;
        mainAudioSource.volume = ambientVolume;

        // Pre-load clips
        foreach (var category in categories)
        {
            foreach (var clip in category.clips)
            {
                if (clip != null && !clipCache.ContainsKey(clip.name))
                    clipCache[clip.name] = clip;
            }
        }

        // Setup environmental ambient
        lastAmbientTime = Time.time;
        ambientTimer = UnityEngine.Random.Range(1f, 3f);
    }

    private void Update()
    {
        // Loop ambient sounds
        if (Time.time - lastAmbientTime > ambientTimer)
        {
            PlayRandomAmbient();
            lastAmbientTime = Time.time;
            ambientTimer = UnityEngine.Random.Range(2f, 5f);
        }

        // Low breathing loop
        if (breathingClip != null)
        {
            mainAudioSource.volume = ambientVolume;
            mainAudioSource.clip = breathingClip;
            mainAudioSource.pitch = 1.0f + UnityEngine.Random.Range(-ambientPitchRange, ambientPitchRange);
            if (!mainAudioSource.isPlaying)
                mainAudioSource.Play();
        }
    }

    public void PlayOneShot(string clipName, float volumeMultiplier = 1f, bool spatial = true)
    {
        if (clipCache.TryGetValue(clipName, out AudioClip clip) && clip != null)
        {
            if (mainAudioSource != null)
            {
                mainAudioSource.PlayOneShot(clip, volumeMultiplier * mainAudioSource.volume);
            }
        }
        else
        {
            Debug.LogWarning($"Audio clip not found: {clipName}");
        }
    }

    public void PlayCategory(string categoryName, float volumeMultiplier = 1f)
    {
        var cat = categories.Find(c => c.categoryName == categoryName);
        if (cat == null) { Debug.LogWarning($"Category not found: {categoryName}"); return; }

        if (cat.clips.Count > 0)
        {
            AudioClip selectedClip = cat.clips[UnityEngine.Random.Range(0, cat.clips.Count)];
            if (mainAudioSource != null)
            {
                mainAudioSource.PlayOneShot(selectedClip, volumeMultiplier * cat.volume);
            }
        }
    }

    public void PlayFootstep(SurfaceType surface)
    {
        AudioClip clip = null;
        float volume = footstepVolume;

        switch (surface)
        {
            case SurfaceType.Gravel: clip = footstepClips.Length > 0 ? footstepClips[0] : null; break;
            case SurfaceType.Concrete: clip = footstepClips.Length > 1 ? footstepClips[1] : null; break;
            case SurfaceType.Wood: clip = footstepClips.Length > 2 ? footstepClips[2] : null; break;
            case SurfaceType.Metal: clip = footstepClips.Length > 3 ? footstepClips[3] : null; break;
            case SurfaceType.Leaves: clip = footstepClips[UnityEngine.Random.Range(0, footstepClips.Length)]; break;
        }

        if (clip != null && mainAudioSource != null)
        {
            mainAudioSource.PlayOneShot(clip, volume);
        }
    }

    public void PlayHeartbeat()
    {
        if (heartbeatClip != null && mainAudioSource != null)
        {
            mainAudioSource.PlayOneShot(heartbeatClip, heartbeatVolume);
        }
    }

    public void PlayWorldAudio(string clipName)
    {
        PlayOneShot(clipName, 0.8f, true);
    }

    public enum SurfaceType { Gravel, Concrete, Wood, Metal, Leaves, Grass, Carpet }
}