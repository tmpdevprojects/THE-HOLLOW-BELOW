using UnityEngine;
using System.Collections.Generic;
using System.Linq;

[RequireComponent(typeof(AudioSource))]
public class AudioManager : MonoBehaviour
{
    public static AudioManager Instance { get; private set; }

    // ===== CATEGORY MANAGEMENT =====
    [System.Serializable]
    public class AudioCategory
    {
        public string categoryName;
        public bool loopByDefault = false;
        public float volume = 1f;
        public float spatialBlend = 0.5f;
        public float pitchRange = 0.1f;
        public List<AudioClip> clips = new List<AudioClip>();
        [HideInInspector] public AudioSource source;
    }

    public List<AudioCategory> categories = new List<AudioCategory>();

    // ===== ENVIRONMENTAL AUDIO =====
    [Header("Environmental Sounds")]
    [Range(0f, 1f)] public float ambientVolume = 0.4f;
    [Range(0f, 1f)] public float ambientPitchRange = 0.1f;

    // Wind system
    public AudioClip windLoop;
    public float windMinVolume = 0.2f;
    public float windMaxVolume = 0.6f;
    public float windChangeInterval = 3f;

    // Rain system
    public AudioClip rainLight;
    public AudioClip rainModerate;
    public AudioClip rainHeavy;
    public AudioClip rainOnRoof;
    public float rainChangeInterval = 5f;

    // Wildlife
    public AudioClip owlHoots;
    public AudioClip cricketChirp;
    public AudioClip frogCroak;
    public AudioClip distantWolfHowl;
    public float wildlifeMinInterval = 8f;
    public float wildlifeMaxInterval = 22f;

    // Water system
    public AudioClip drippingWater;
    public AudioClip flowingStream;
    public AudioClip rainPuddlePlop;
    public float dripInterval = 3f;

    // Wind through objects
    public AudioClip windThroughWalls;
    public AudioClip creakingFloorboards;
    public AudioClip settlingHouse;

    // ===== PLAYER AUDIO =====
    [Header("Player Sounds")]
    public AudioClip footstepSurfaces[6]; // gravel, concrete, wood, metal, leaves, ice
    public AudioClip playerBreath;
    public AudioClip playerHeartbeat;
    public AudioClip painGrunts[3];
    public AudioClip cough;
    public AudioClip sneeze;
    public float footstepVolume = 0.35f;
    public float heartbeatVolume = 0.25f;
    public float breathInterval = 4f;

    // Footstep surface tracking
    [HideInInspector] public int lastSurfaceType = -1;

    // ===== WORLD INTERACTION AUDIO =====
    [Header("World Interaction")]
    public AudioClip doorCreak;
    public AudioClip doorSlam;
    public AudioClip glassBreak;
    public AudioClip windowBreak;
    public AudioClip woodScreech;
    public AudioClip metalGroan;
    public AudioClip brickCrumble;
    public AudioClip dustFall;

    // Object interactions
    public AudioClip trunkOpen;
    public AudioClip trunkClose;
    public AudioClip keyTurn;
    public AudioClip lockClick;
    public AudioClip itemPickup;
    public AudioClip journalOpen;
    public AudioClip journalClose;

    // ===== COMBAT / THREAT AUDIO =====
    [Header("Threat & Combat")]
    public AudioClip growlLow;
    public AudioClip growlMedium;
    public AudioClip growlHigh;
    public AudioClip enemyFootsteps[3];
    public AudioClip chaseMusicLoop;
    public AudioClip threatPulse;
    public AudioClip alertRing;
    public AudioClip stealthStep;

    // ===== UI / MENU AUDIO =====
    [Header("UI Sounds")]
    public AudioClip buttonClick;
    public AudioClip buttonHover;
    public AudioClip menuOpen;
    public AudioClip menuClose;
    public AudioClip checkmark;
    public AudioClip errorBeep;
    public AudioClip successChime;

    // ===== AMBIENT MANAGEMENT =====
    private float lastAmbientChange;
    private float lastRainChange;
    private lastWildlifeChange;
    private float lastDripTime;
    private float lastWindChange;

    private void Awake()
    {
        if (Instance != null && Instance != this)
        {
            Destroy(gameObject);
            return;
        }
        Instance = this;
        DontDestroyOnLoad(gameObject);

        GetComponent<AudioSource>().playOnAwake = false;
        GetComponent<AudioSource>().bypassEffects = false;

        // Initialize categories
        InitializeCategories();

        // Start ambient systems
        InvokeRepeating("UpdateAmbientSounds", 0f, 0.1f);
    }

    private void InitializeCategories()
    {
        // Create main audio source
        mainSource = gameObject.AddComponent<AudioSource>();
        mainSource.playOnAwake = false;
        mainSource.loop = true;
        mainSource.spatialBlend = ambientVolume > 0 ? 0.8f : 0f;
        mainSource.volume = ambientVolume;

        // Category: Environmental Ambient
        var envCat = new AudioCategory
        {
            categoryName = "Environmental",
            volume = ambientVolume,
            spatialBlend = 0.8f
        };
        categories.Add(envCat);

        // Category: Player
        var playerCat = new AudioCategory
        {
            categoryName = "Player",
            volume = 0.8f,
            spatialBlend = 0.5f
        };
        categories.Add(playerCat);

        // Category: World Interactions
        var worldCat = new AudioCategory
        {
            categoryName = "World",
            volume = 1f,
            spatialBlend = 0.7f
        };
        categories.Add(worldCat);

        // Category: Threat
        var threatCat = new AudioCategory
        {
            categoryName = "Threat",
            volume = 1f,
            spatialBlend = 1.0f
        };
        categories.Add(threatCat);

        // Category: UI
        var uiCat = new AudioCategory
        {
            categoryName = "UI",
            volume = 1f,
            spatialBlend = 0f
        };
        categories.Add(uiCat);
    }

    private AudioSource mainSource;

    private void Start()
    {
        // Pre-load all clips into dictionary for fast lookup
        clipDictionary = new Dictionary<string, AudioClip>();
        foreach (var cat in categories)
        {
            foreach (var clip in cat.clips)
            {
                if (clip != null && !clipDictionary.ContainsKey(clip.name))
                    clipDictionary[clip.name] = clip;
            }
        }

        // Initialize random ambient states
        lastAmbientChange = Time.time;
        lastRainChange = Time.time;
        lastWildlifeChange = Time.time;
        lastDripTime = Time.time;
        lastWindChange = Time.time;

        // Start all ambient systems
        InvokeRepeating("UpdateWind", 0f, windChangeInterval);
        InvokeRepeating("UpdateRain", 0f, rainChangeInterval);
        InvokeRepeating("UpdateWildlife", 0f, UnityEngine.Random.Range(wildlifeMinInterval, wildlifeMaxInterval));
        InvokeRepeating("UpdateDripping", 0f, dripInterval);
    }

    private Dictionary<string, AudioClip> clipDictionary;

    private void Update()
    {
        // Continuous breathing loop
        UpdateBreathing();

        // Update main ambient source properties
        if (mainSource != null)
        {
            mainSource.volume = ambientVolume;
            // Simple low-pass filter based on ambient pitch
            if (mainSource.pitch != 1f + UnityEngine.Random.Range(-ambientPitchRange, ambientPitchRange))
                mainSource.pitch = 1f + UnityEngine.Random.Range(-ambientPitchRange * 0.5f, ambientPitchRange * 0.5f);
        }
    }

    // ===== WIND SYSTEM =====
    private void UpdateWind()
    {
        if (windLoop != null && mainSource != null)
        {
            // Vary volume and pitch randomly
            float targetVolume = UnityEngine.Random.Range(windMinVolume, windMaxVolume);
            float targetPitch = 1f + UnityEngine.Random.Range(-ambientPitchRange, ambientPitchRange);

            // Smooth transition
            mainSource.volume = Mathf.Lerp(mainSource.volume, targetVolume, 0.1f);
            mainSource.pitch = Mathf.Lerp(mainSource.pitch, targetPitch, 0.1f);

            // Change which wind clip if we have multiple
            if (windLoop != null)
            {
                mainSource.clip = windLoop;
                if (!mainSource.isPlaying)
                    mainSource.Play();
            }
        }

        lastWindChange = Time.time;
    }

    // ===== RAIN SYSTEM =====
    private void UpdateRain()
    {
        if (Time.time - lastRainChange < 0.1f) return;

        // Cycle through rain intensities
        if (rainLight != null && rainModerate != null && rainHeavy != null && rainOnRoof != null)
        {
            // Simple cycling based on time
            if (Time.time % 15f < 5f)
            {
                // Light rain
                UpdateRainClip(rainLight, 0.3f);
            }
            else if (Time.time % 15f < 10f)
            {
                // Moderate rain
                UpdateRainClip(rainModerate, 0.5f);
            }
            else
            {
                // Heavy rain + roof sound
                UpdateRainClip(rainHeavy, 0.7f);
                UpdateRainClip(rainOnRoof, 0.4f, true); // spatial
            }
        }

        lastRainChange = Time.time;
    }

    private void UpdateRainClip(AudioClip clip, float volume, bool spatial = false)
    {
        if (clip != null && mainSource != null)
        {
            mainSource.clip = clip;
            mainSource.volume = ambientVolume * volume;
            mainSource.spatialBlend = spatial ? 0.9f : 0.3f;
            if (!mainSource.isPlaying)
                mainSource.Play();
        }
    }

    // ===== WILDLIFE SYSTEM =====
    private void UpdateWildlife()
    {
        if (Time.time - lastWildlifeChange < 0.1f) return;
        if (owlHoots != null && cricketChirp != null && frogCroak != null && distantWolfHowl != null)
        {
            // Random wildlife event
            float r = UnityEngine.Random.value;
            if (r < 0.4f && owlHoots != null) // 40% owl
            {
                PlayClipped(owlHoots, UnityEngine.Random.Range(0.8f, 1.2f), 0.7f, false);
            }
            else if (r < 0.7f && cricketChirp != null) // 30% crickets
            {
                PlayClipped(cricketChirp, UnityEngine.Random.Range(0.5f, 0.9f), 0.5f, false);
            }
            else if (r < 0.9f && frogCroak != null) // 20% frog
            {
                PlayClipped(frogCroak, UnityEngine.Random.Range(0.6f, 1.0f), 0.5f, false);
            }
            else if (distantWolfHowl != null) // 10% wolf howl
            {
                PlayClipped(distantWolfHowl, UnityEngine.Random.Range(0.5f, 0.8f), 0.3f, true);
            }
        }

        lastWildlifeChange = Time.time;
        // Schedule next random interval
        CancelInvoke("UpdateWildlife");
        Invoke("UpdateWildlife", UnityEngine.Random.Range(wildlifeMinInterval, wildlifeMaxInterval));
    }

    // ===== DRIPPING WATER =====
    private void UpdateDripping()
    {
        if (drippingWater != null && mainSource != null)
        {
            float targetVolume = ambientVolume * 0.2f;
            mainSource.volume = Mathf.Lerp(mainSource.volume, targetVolume, 0.05f);

            // Play drip at intervals
            lastDripTime += Time.deltaTime;
            if (lastDripTime >= dripInterval)
            {
                lastDripTime = 0f;
                PlayClipped(drippingWater, UnityEngine.Random.Range(0.4f, 0.7f), 0.5f, true);
            }
        }

        // Schedule next update
        Invoke("UpdateDripping", dripInterval + UnityEngine.Random.Range(-1f, 1f));
    }

    // ===== BREATHING LOOP =====
    private void UpdateBreathing()
    {
        if (playerBreath != null && mainSource != null)
        {
            // Loop breathing at interval
            breathInterval = Mathf.Max(2f, 8f - (Time.time % 4f)); // varies 4-8s

            // Simple pulse - would be more complex with LFO in real project
            if (!mainSource.isPlaying)
            {
                mainSource.clip = playerBreath;
                mainSource.loop = true;
                mainSource.Play();
            }
        }
    }

    // ===== PUBLIC API METHODS =====

    /// <summary>
    /// Play a sound by clip name from the dictionary
    /// </summary>
    /// <param name="clipName">Name of the clip to play</param>
    /// <param name="volumeMultiplier">Volume multiplier (1f = full volume)</param>
    /// <param name="spatial">Is this a 3D sound?</param>
    /// <param name="loop">Should it loop?</param>
    public void PlayOneShot(string clipName, float volumeMultiplier = 1f, bool spatial = false, bool loop = false)
    {
        if (clipDictionary.TryGetValue(clipName, out AudioClip clip) && clip != null)
        {
            if (mainSource != null)
            {
                mainSource.PlayOneShot(clip, volumeMultiplier * mainSource.volume);
                if (loop)
                    mainSource.loop = true;
                else
                    mainSource.loop = false;
            }
        }
        else
        {
            Debug.LogWarning($"Audio clip not found: {clipName}. Available clips: {string.Join(", ", clipDictionary.Keys.Take(20))}");
        }
    }

    /// <summary>
    /// Play a sound from a specific category
    /// </summary>
    /// <param name="categoryName">Name of the category</param>
    /// <param name="clipIndex">Index of clip within category</param>
    /// <param name="volumeMultiplier">Volume multiplier</param>
    /// <param name="spatial">Is this a 3D sound?</param>
    public void PlayCategory(string categoryName, int clipIndex = 0, float volumeMultiplier = 1f, bool spatial = false)
    {
        var cat = categories.Find(c => c.categoryName == categoryName);
        if (cat == null || cat.clips.Count == 0) { Debug.LogWarning($"Category not found: {categoryName}"); return; }

        AudioClip selectedClip = clipIndex >= 0 && clipIndex < cat.clips.Count ? cat.clips[clipIndex] : cat.clips[UnityEngine.Random.Range(0, cat.clips.Count)];

        if (mainSource != null)
        {
            mainSource.PlayOneShot(selectedClip, volumeMultiplier * cat.volume);
            mainSource.spatialBlend = spatial ? 1f : 0.5f;
        }
    }

    /// <summary>
    /// Play a footstep sound based on surface type
    /// </summary>
    /// <param name="surfaceType">0=gravel, 1=concrete, 2=wood, 3=metal, 4=leaves, 5=ice</param>
    public void PlayFootstep(int surfaceType)
    {
        if (surfaceType >= 0 && surfaceType < footstepSurfaces.Length && footstepSurfaces[surfaceType] != null && mainSource != null)
        {
            // Vary volume based on stamina/situation
            float volume = footstepVolume * mainSource.volume;
            // Pick random clip if we have multiple
            AudioClip clip = footstepSurfaces[surfaceType];
            mainSource.PlayOneShot(clip, volume);
        }
    }

    /// <summary>
    /// Play a threat/growl sound
    /// </summary>
    /// <param name="threatLevel">0=low, 1=medium, 2=high</param>
    public void PlayThreat(int threatLevel)
    {
        if (threatLevel == 0 && growlLow != null || threatLevel == 1 && growlMedium != null || threatLevel == 2 && growlHigh != null)
        {
            AudioClip clip = threatLevel == 0 ? growlLow : (threatLevel == 1 ? growlMedium : growlHigh);
            if (mainSource != null)
                mainSource.PlayOneShot(clip, 0.8f);
        }
    }

    /// <summary>
    /// Play UI sound
    /// </summary>
    /// <param name="soundType">0=click, 1=hover, 2=menu_open, 3=menu_close, 4=checkmark, 5=error, 6=success</param>
    public void PlayUI(int soundType)
    {
        if (mainSource != null)
        {
            switch (soundType)
            {
                case 0: // click
                    if (buttonClick != null)
                        mainSource.PlayOneShot(buttonClick, 1f);
                    break;
                case 1: // hover
                    if (buttonHover != null)
                        mainSource.PlayOneShot(buttonHover, 0.7f);
                    break;
                case 2: // menu open
                    if (menuOpen != null)
                        mainSource.PlayOneShot(menuOpen, 1f);
                    break;
                case 3: // menu close
                    if (menuClose != null)
                        mainSource.PlayOneShot(menuClose, 1f);
                    break;
                case 4: // checkmark
                    if (checkmark != null)
                        mainSource.PlayOneShot(checkmark, 1f);
                    break;
                case 5: // error beep
                    if (errorBeep != null)
                        mainSource.PlayOneShot(errorBeep, 0.8f);
                    break;
                case 6: // success
                    if (successChime != null)
                        mainSource.PlayOneShot(successChime, 1f);
                    break;
            }
        }
    }

    /// <summary>
    /// Play door sound
    /// </summary>
    /// <param name="doorType">0=creak, 1=slam</param>
    public void PlayDoor(int doorType)
    {
        if (mainSource != null)
        {
            switch (doorType)
            {
                case 0: // creak
                    if (doorCreak != null)
                        mainSource.PlayOneShot(doorCreak, 1f);
                    break;
                case 1: // slam
                    if (doorSlam != null)
                        mainSource.PlayOneShot(doorSlam, 1.2f);
                    break;
            }
        }
    }

    /// <summary>
    /// Play interaction sound (trunk, key, etc.)
    /// </summary>
    /// <param name="interactionType">0=trunk_open, 1=trunk_close, 2=key_turn, 3=lock_click, 4=item_pickup, 5=journal_open, 6=journal_close</param>
    public void PlayInteraction(int interactionType)
    {
        if (mainSource != null)
        {
            switch (interactionType)
            {
                case 0: // trunk open
                    if (trunkOpen != null)
                        mainSource.PlayOneShot(trunkOpen, 0.9f);
                    break;
                case 1: // trunk close
                    if (trunkClose != null)
                        mainSource.PlayOneShot(trunkClose, 0.9f);
                    break;
                case 2: // key turn
                    if (keyTurn != null)
                        mainSource.PlayOneShot(keyTurn, 1f);
                    break;
                case 3: // lock click
                    if (lockClick != null)
                        mainSource.PlayOneShot(lockClick, 1f);
                    break;
                case 4: // item pickup
                    if (itemPickup != null)
                        mainSource.PlayOneShot(itemPickup, 1f);
                    break;
                case 5: // journal open
                    if (journalOpen != null)
                        mainSource.PlayOneShot(journalOpen, 1f);
                    break;
                case 6: // journal close
                    if (journalClose != null)
                        mainSource.PlayOneShot(journalClose, 1f);
                    break;
            }
        }
    }

    /// <summary>
    /// Play pain/grunt sound
    /// </summary>
    /// <param name="gruntIndex">0, 1, or 2</param>
    public void PlayPain(int gruntIndex = 0)
    {
        if (gruntIndex >= 0 && gruntIndex < painGrunts.Length && painGrunts[gruntIndex] != null && mainSource != null)
        {
            mainSource.PlayOneShot(painGrunts[gruntIndex], 0.6f);
        }
    }

    /// <summary>
    /// Play cough sound
    /// </summary>
    public void PlayCough()
    {
        if (cough != null && mainSource != null)
            mainSource.PlayOneShot(cough, 0.5f);
    }

    /// <summary>
    /// Play sneeze sound
    /// </summary>
    public void PlaySneeze()
    {
        if (sneeze != null && mainSource != null)
            mainSource.PlayOneShot(sneeze, 0.6f);
    }
}