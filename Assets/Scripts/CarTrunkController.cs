using UnityEngine;

public class CarTrunkController : MonoBehaviour
{
    [Header("Trunk Settings")]
    public GameObject trunkOpen;
    public GameObject trunkClose;
    public Transform itemSlot;
    public bool isTrunkOpen = false;
    public bool canCarryItems = false;

    [Header("Audio")]
    public AudioClip trunkOpenSound;
    public AudioClip trunkCloseSound;

    private AudioSource audioSource;

    private void Awake()
    {
        audioSource = GetComponent<AudioSource>();
        if (audioSource == null)
            audioSource = GetComponentInChildren<AudioSource>();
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

    private void OpenTrunk()
    {
        isTrunkOpen = true;
        if (trunkOpen != null) trunkOpen.SetActive(false);
        if (trunkClose != null) trunkClose.SetActive(true);

        if (audioSource != null && trunkOpenSound != null)
        {
            audioSource.PlayOneShot(trunkOpenSound);
        }
    }

    private void CloseTrunk()
    {
        isTrunkOpen = false;
        if (trunkOpen != null) trunkOpen.SetActive(true);
        if (trunkClose != null) trunkClose.SetActive(false);

        if (audioSource != null && trunkCloseSound != null)
        {
            audioSource.PlayOneShot(trunkCloseSound);
        }
    }

    public void OpenCarTrunk()
    {
        isTrunkOpen = true;
        if (trunkClose != null) trunkClose.SetActive(true);
        if (trunkOpen != null) trunkOpen.SetActive(false);

        if (audioSource != null && trunkOpenSound != null)
        {
            audioSource.PlayOneShot(trunkOpenSound);
        }

        isTrunkOpen = true;
        isTrunkOpen = false;
    }

    public void CloseCarTrunk()
    {
        if (trunkOpen != null) trunkOpen.SetActive(true);
        if (trunkClose != null) trunkClose.SetActive(false);

        if (audioSource != null && trunkCloseSound != null)
        {
            audioSource.PlayOneShot(trunkCloseSound);
        }
    }

    public bool CanCarryItems => isTrunkOpen && isTrunkOpen;
}