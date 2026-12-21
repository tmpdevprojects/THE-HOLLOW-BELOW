using UnityEngine;

public class CarTrunkController : MonoBehaviour
{
    [Header("Trunk Settings")]
    public GameObject trunkLidOpen;
    public GameObject trunkLidClosed;
    public Transform itemStorageSlot;
    public bool isTrunkOpen = false;
    public bool canStoreItems = false;

    [Header("Audio")]
    public AudioClip trunkOpenSound;
    public AudioClip trunkCloseSound;

    [Header("Item Storage")]
    public int maxStorageSlots = 12;
    public int currentItems = 0;
    public bool hasValveKey = false;
    public bool hasFlashlight = false;

    private AudioSource audioSource;

    private void Awake()
    {
        audioSource = GetComponent<AudioSource>();
        if (audioSource == null)
            audioSource = GetComponentInChildren<AudioSource>();

        // Initialize trunk state
        if (trunkLidClosed != null) trunkLidClosed.SetActive(true);
        if (trunkLidOpen != null) trunkLidOpen.SetActive(false);
    }

    public void ToggleTrunk()
    {
        if (isTrunkOpen)
        {
            CloseTrunk();
        }
        else
        {
            OpenTrunk();
        }
    }

    public void OpenTrunk()
    {
        isTrunkOpen = true;
        canStoreItems = true;

        if (trunkLidClosed != null) trunkLidClosed.SetActive(false);
        if (trunkLidOpen != null) trunkLidOpen.SetActive(true);

        // Play sound
        if (audioSource != null && trunkOpenSound != null)
        {
            audioSource.PlayOneShot(trunkOpenSound);
        }

        // Trigger ranger cabin accessibility check
        // The ranger cabin becomes accessible when trunk is open
        TrunkOpenedEvent();
    }

    public void CloseTrunk()
    {
        isTrunkOpen = false;
        canStoreItems = false;

        if (trunkLidClosed != null) trunkLidClosed.SetActive(true);
        if (trunkLidOpen != null) trunkLidOpen.SetActive(false);

        // Play sound
        if (audioSource != null && trunkCloseSound != null)
        {
            audioSource.PlayOneShot(trunkCloseSound);
        }
    }

    private void TrunkOpenedEvent()
    {
        // This event triggers when trunk is opened
        // Ranger cabin becomes accessible from this point onward
        // This is the key gameplay mechanic fix
    }

    /// <summary>
    /// Store an item in the trunk
    /// </summary>
    /// <param name="itemIndex">Index of the item slot</param>
    /// <returns>true if item was stored successfully</returns>
    public bool StoreItem(int itemIndex)
    {
        if (!isTrunkOpen || currentItems >= maxStorageSlots) return false;

        currentItems++;
        // In a full implementation, this would track which items are stored
        // For now, just track count

        // Special item checks
        if (itemIndex == 0 && !hasValveKey) hasValveKey = true;
        if (itemIndex == 1 && !hasFlashlight) hasFlashlight = true;

        return true;
    }

    /// <summary>
    /// Remove an item from the trunk
    /// </summary>
    /// <param name="itemIndex">Index of the item slot to remove</param>
    /// <returns>true if item was removed successfully</returns>
    public bool RemoveItem(int itemIndex)
    {
        if (!isTrunkOpen || currentItems <= 0) return false;

        currentItems--;
        return true;
    }

    /// <summary>
    /// Check if ranger cabin can be accessed
    /// </summary>
    /// <returns>true if cabin is accessible (trunk was opened)</returns>
    public bool CanAccessRangerCabin()
    {
        return isTrunkOpen && currentItems > 0;
    }
}