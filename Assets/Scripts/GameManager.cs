using UnityEngine;

public class GameManager : MonoBehaviour
{
    public enum GameState { Menu, Playing, Paused, GameOver }
    public GameState CurrentState { get; private set; }

    private void Start()
    {
        CurrentState = GameState.Menu;
        Debug.Log("Game started in Menu state.");
    }

    public void StartGame()
    {
        if (CurrentState == GameState.Menu)
        {
            CurrentState = GameState.Playing;
            Debug.Log("Game started.");
        }
    }

    public void PauseGame()
    {
        if (CurrentState == GameState.Playing)
        {
            CurrentState = GameState.Paused;
            Debug.Log("Game paused.");
        }
    }

    public void ResumeGame()
    {
        if (CurrentState == GameState.Paused)
        {
            CurrentState = GameState.Playing;
            Debug.Log("Game resumed.");
        }
    }

    public void GameOver()
    {
        CurrentState = GameState.GameOver;
        Debug.Log("Game Over.");
    }
}