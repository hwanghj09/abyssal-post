package main

import (
	_ "embed"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	webview "github.com/jchv/go-webview2"
	"github.com/jchv/go-webview2/webviewloader"
	"golang.org/x/sys/windows"
)

const title = "심해 우편국 • ABYSSAL POST"

//go:embed game.html
var game []byte

//go:embed NOTICES.txt
var notices []byte

func main() {
	if err := launch(); err != nil {
		windows.MessageBox(0, windows.StringToUTF16Ptr(err.Error()), windows.StringToUTF16Ptr(title), windows.MB_ICONERROR)
		os.Exit(1)
	}
}

func launch() error {
	local, err := windows.KnownFolderPath(windows.FOLDERID_LocalAppData, 0)
	if err != nil {
		return err
	}
	if !filepath.IsAbs(local) || strings.HasPrefix(local, `\\`) {
		return errors.New("로컬 사용자 폴더를 찾을 수 없습니다.")
	}
	dir := filepath.Join(local, "AbyssalPost")
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	// File navigation supports large documents and preserves the save origin.
	page := filepath.Join(dir, "game.html")
	dll := filepath.Join(dir, "WebView2Loader.dll")
	if err := install(page, game); err != nil {
		return err
	}
	if err := install(filepath.Join(dir, "NOTICES.txt"), notices); err != nil {
		return err
	}
	if err := install(dll, webviewloader.WebView2Loader); err != nil {
		return err
	}
	// Preload the SDK loader by its absolute path. Never search the user's
	// working directory (e.g. Downloads) for DLLs named WebView2Loader.
	if err := windows.SetDefaultDllDirectories(windows.LOAD_LIBRARY_SEARCH_SYSTEM32); err != nil {
		return err
	}
	if _, err := windows.LoadLibraryEx(dll, 0, windows.LOAD_LIBRARY_SEARCH_SYSTEM32); err != nil {
		return err
	}
	version, err := webviewloader.GetInstalledVersion()
	if err != nil {
		return fmt.Errorf("Microsoft Edge WebView2 확인 실패\n%w", err)
	}
	if version == "" {
		return errors.New("Microsoft Edge WebView2 Runtime이 필요합니다.\nMicrosoft 공식 설치 프로그램으로 설치한 뒤 다시 실행해 주세요.")
	}
	// This app needs only its packaged document. No server, updater or CDN.
	if err := os.Setenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", "--disable-background-networking"); err != nil {
		return err
	}
	user32.NewProc("SetProcessDPIAware").Call()
	metrics := user32.NewProc("GetSystemMetrics")
	width, _, _ := metrics.Call(0)
	height, _, _ := metrics.Call(1)
	unit := min(80, int(width)*9/160, int(height)*9/100)
	w := webview.NewWithOptions(webview.WebViewOptions{
		DataPath:  filepath.Join(dir, "Profile"),
		AutoFocus: true,
		WindowOptions: webview.WindowOptions{
			Title: title, Center: true,
			Width: uint(unit*16 + 16), Height: uint(unit*9 + 40),
		},
	})
	if w == nil {
		return errors.New("게임 창을 열지 못했습니다. Microsoft Edge WebView2 Runtime을 확인해 주세요.")
	}
	defer w.Destroy()
	w.SetSize(16*unit, 9*unit, webview.HintNone)
	if err := bindFullscreen(w); err != nil {
		return err
	}
	w.Navigate(fileURL(page))
	w.Run()
	return nil
}
