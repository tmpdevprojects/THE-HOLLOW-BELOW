using UnityEngine;
using UnityEngine.SceneManagement;

public class GameManager : MonoBehaviour
{
    public enum GameState { Menu, Exploring, Narrative, GameOver }
    public GameState CurrentState { get; private set; }

    [Header("Scene References")]
    public string startScene = "EntryGate";
    public string hubScene = "RangerHub";

    private void Awake()
    {
        DontDestroyOnLoad(gameObject);
        CurrentState = GameState.Menu;
        SceneManager.sceneLoaded += OnSceneLoaded;
    }

    private void OnSceneLoaded(Scene scene, LoadSceneMode mode)
    {
        switch (CurrentState)
        {
            case GameState.Menu:
                break;
            case GameState.Exploring:
                Cursor.lockState = CursorLockMode.Locked;
                Cursor.visible = false;
                break;
        }
    }

    public void StartGame()
    {
        if (CurrentState == GameState.Menu)
        {
            CurrentState = GameState.Exploring;
            SceneManager.LoadScene(startScene);
        }
    }

    public void EnterHub()
    {
        if (CurrentState == GameState.Exploring || CurrentState == GameState.Narrative)
        {
            CurrentState = GameState.Exploring;
            SceneManager.LoadScene(hubScene);
        }
    }

    public void GameOver()
    {
        CurrentState = GameState.GameOver;
        Time.timeScale = 0f;
        Cursor.lockState = CursorLockMode.None;
        Cursor.visible = true;
        Debug.Log("Game Over - Hollow has claimed another soul");
    }

    public void QuitGame()
    {
        Application.Quit();
#if UNITY_EDITOR
        UnityEditor.EditorApplication.isPlaying = false;
#endif
    }
}