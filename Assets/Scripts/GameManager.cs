using UnityEngine;

public class GameManager : MonoBehaviour
{
    public enum GameState { Menu, Playing, Paused, GameOver }
    public GameState CurrentState { get; private set; }

    private void Start()
    {
        CurrentState = GameState.Menu;
    }

    public void StartGame()
    {
        if (CurrentState == GameState.Menu)
        {
            CurrentState = GameState.Playing;
            // Load the game scene
            SceneManager.LoadScene("Game");
        }
    }

    public void PauseGame()
    {
        if (CurrentState == GameState.Playing)
        {
            CurrentState = GameState.Paused;
            Time.timeScale = 0;
            Cursor.lockState = CursorLockMode.None;
            Cursor.visible = true;
        }
    }

    public void ResumeGame()
    {
        if (CurrentState == GameState.Paused)
        {
            CurrentState = GameState.Playing;
            Time.timeScale = 1;
            Cursor.lockState = CursorLockMode.Locked;
            Cursor.visible = false;
        }
    }

    public void GameOver()
    {
        CurrentState = GameState.GameOver;
        Time.timeScale = 1;
        Debug.Log("Game Over");
    }
}