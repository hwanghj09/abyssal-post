package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestUpdate(t *testing.T) {
	dir := t.TempDir()
	game := filepath.Join(dir, "game.html")
	save := filepath.Join(dir, "profile")
	if err := os.WriteFile(save, []byte("chapter 3"), 0600); err != nil {
		t.Fatal(err)
	}
	for _, text := range []string{"first", "first", "update"} {
		if err := install(game, []byte(text)); err != nil {
			t.Fatal(err)
		}
		got, err := os.ReadFile(game)
		if err != nil || string(got) != text {
			t.Fatalf("read back %q, %v", got, err)
		}
	}
	got, err := os.ReadFile(save)
	if err != nil || string(got) != "chapter 3" {
		t.Fatalf("profile changed: %q, %v", got, err)
	}
}

func TestFileURL(t *testing.T) {
	got := fileURL(`C:\Users\가 #50%\game.html`)
	if got != "file:///C:/Users/%EA%B0%80%20%2350%25/game.html" {
		t.Fatal(got)
	}
}
